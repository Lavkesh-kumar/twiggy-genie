const { Pool } = require('pg');
const dns = require('dns');
require('dotenv').config();

const originalLookup = dns.lookup;
const neonResolver = new dns.Resolver();
neonResolver.setServers(['8.8.8.8', '8.8.4.4']);

dns.lookup = function lookup(hostname, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  } else if (typeof options === 'number') {
    options = { family: options };
  }

  options = options || {};
  if (typeof hostname !== 'string' || !hostname.endsWith('.neon.tech')) {
    return originalLookup(hostname, options, callback);
  }

  const resolve = (family, done) => {
    const method = family === 6 ? 'resolve6' : 'resolve4';
    neonResolver[method](hostname, (error, addresses = []) => {
      done(error, addresses.map(address => ({ address, family })));
    });
  };

  const finish = (error, addresses) => {
    if (error || addresses.length === 0) {
      return originalLookup(hostname, options, callback);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  };

  if (options.family === 4 || options.family === 6) {
    return resolve(options.family, finish);
  }

  if (options.all) {
    let pending = 2;
    const addresses = [];
    let errors = 0;
    const collect = (error, resolved) => {
      if (error) errors += 1;
      addresses.push(...resolved);
      pending -= 1;
      if (pending === 0) finish(errors === 2 ? new Error('Neon DNS lookup failed') : null, addresses);
    };
    resolve(4, collect);
    resolve(6, collect);
    return;
  }

  resolve(4, (error, addresses) => {
    if (!error && addresses.length > 0) return finish(null, addresses);
    resolve(6, finish);
  });
};

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 30000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

pool.on('error', error => {
  console.error('Unexpected error from an idle Neon connection:', error.code || error.message);
});

async function query(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}

async function queryOne(text, params = []) {
  let rows;
  try {
    rows = await query(text, params);
  } catch (error) {
    if (!isRetryableConnectionError(error)) throw error;
    await new Promise(resolve => setTimeout(resolve, 250));
    rows = await query(text, params);
  }
  return rows[0] ?? null;
}

function isConnectionError(error) {
  const seen = new Set();
  let current = error;
  while (current && !seen.has(current)) {
    seen.add(current);
    if (['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT'].includes(current.code)
      || (typeof current.code === 'string' && current.code.startsWith('08'))
      || /connection terminated|connection timeout|socket hang up|connection reset|connection refused/i.test(current.message || '')) {
      return true;
    }
    current = current.cause;
  }
  return false;
}

function isPoolTimeoutError(error) {
  const seen = new Set();
  let current = error;
  while (current && !seen.has(current)) {
    seen.add(current);
    if (/timeout exceeded when trying to connect/i.test(current.message || '')) {
      return true;
    }
    current = current.cause;
  }
  return false;
}

function isRetryableConnectionError(error) {
  const seen = new Set();
  let current = error;
  while (current && !seen.has(current)) {
    seen.add(current);
    if (current.code === 'ECONNRESET'
      || /connection terminated unexpectedly|socket hang up|connection reset/i.test(current.message || '')) {
      return true;
    }
    current = current.cause;
  }
  return false;
}

module.exports = { pool, query, queryOne, isConnectionError, isPoolTimeoutError };
