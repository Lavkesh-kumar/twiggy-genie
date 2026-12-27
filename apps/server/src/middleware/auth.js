const crypto = require('crypto');
const { queryOne } = require('../db/client');

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Missing Authorization: Bearer <token>' });
  }

  const tokenHash = hashToken(header.slice(7));

  try {
    const user = await queryOne(
      `SELECT u.id, u.email, u.name, u.address, u.city, u.diet, u.allergens, u.budget,
              t.expires_at
       FROM auth_tokens t
       JOIN users u ON u.id = t.user_id
       WHERE t.token_hash = $1`,
      [tokenHash]
    );

    if (!user) return res.status(401).json({ success: false, error: 'Invalid token' });
    if (new Date(user.expires_at) < new Date()) return res.status(401).json({ success: false, error: 'Token expired' });

    delete user.expires_at;
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { authenticate, hashToken };
