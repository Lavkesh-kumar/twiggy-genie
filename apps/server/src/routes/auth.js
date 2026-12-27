const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { pool, queryOne, isConnectionError } = require('../db/client');
const { authenticate, hashToken } = require('../middleware/auth');

const VALID_CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'];
const VALID_DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'];

function generateToken() { return crypto.randomBytes(32).toString('hex'); }

router.post('/signup', async (req, res) => {
  try {
    const { email, password, name, address, city, diet, allergens, budget } = req.body;
    if (!email || !password || !name || !city || !diet)
      return res.status(400).json({ success: false, error: 'email, password, name, city, diet are required' });
    if (!VALID_CITIES.includes(city))
      return res.status(400).json({ success: false, error: `city must be one of: ${VALID_CITIES.join(', ')}` });
    if (!VALID_DIETS.includes(diet))
      return res.status(400).json({ success: false, error: `diet must be one of: ${VALID_DIETS.join(', ')}` });
    if (address != null && (typeof address !== 'string' || address.length > 500))
      return res.status(400).json({ success: false, error: 'address must be a string of at most 500 characters' });
    if (allergens != null && (!Array.isArray(allergens) || allergens.some(item => typeof item !== 'string')))
      return res.status(400).json({ success: false, error: 'allergens must be an array of strings' });
    const userBudget = budget == null ? 500 : budget;
    if (!Number.isSafeInteger(userBudget) || userBudget < 0 || userBudget > 2147483647)
      return res.status(400).json({ success: false, error: 'budget must be a non-negative integer' });

    if (await queryOne(`SELECT id FROM users WHERE email=$1`, [email]))
      return res.status(409).json({ success: false, error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (email,password_hash,name,address,city,diet,allergens,budget)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [email, passwordHash, name, address || '', city, diet, allergens || [], userBudget]
    );
    const userId = result.rows[0].id;
    const rawToken = generateToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await pool.query(
      `INSERT INTO auth_tokens (token_hash,user_id,is_eval_token,expires_at) VALUES ($1,$2,false,$3)`,
      [hashToken(rawToken), userId, expiresAt]
    );
    res.status(201).json({ success: true, data: { token: rawToken } });
  } catch (err) {
    console.error('signup error:', err);
    if (isConnectionError(err)) {
      return res.status(503).json({ success: false, error: 'Database unavailable. Check your Neon DATABASE_URL and confirm the Neon project is active.' });
    }
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, error: 'email and password are required' });

    const user = await queryOne(`SELECT id,password_hash FROM users WHERE email=$1`, [email]);
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ success: false, error: 'Invalid credentials' });

    await pool.query(`DELETE FROM auth_tokens WHERE user_id=$1 AND is_eval_token=false`, [user.id]);

    const rawToken = generateToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await pool.query(
      `INSERT INTO auth_tokens (token_hash,user_id,is_eval_token,expires_at) VALUES ($1,$2,false,$3)`,
      [hashToken(rawToken), user.id, expiresAt]
    );
    res.json({ success: true, data: { token: rawToken } });
  } catch (err) {
    console.error('login error:', err);
    if (isConnectionError(err)) {
      return res.status(503).json({ success: false, error: 'Database unavailable. Check your Neon DATABASE_URL and confirm the Neon project is active.' });
    }
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

router.patch('/me', authenticate, async (req, res) => {
  const { name, city, diet, allergens, budget } = req.body;
  const address = req.body.address ?? req.user.address ?? '';
  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ success: false, error: 'name is required' });
  }
  if (typeof address !== 'string' || address.length > 500) {
    return res.status(400).json({ success: false, error: 'address must be a string of at most 500 characters' });
  }
  if (!VALID_CITIES.includes(city)) {
    return res.status(400).json({ success: false, error: `city must be one of: ${VALID_CITIES.join(', ')}` });
  }
  if (!VALID_DIETS.includes(diet)) {
    return res.status(400).json({ success: false, error: `diet must be one of: ${VALID_DIETS.join(', ')}` });
  }
  if (!Array.isArray(allergens) || allergens.some(item => typeof item !== 'string')) {
    return res.status(400).json({ success: false, error: 'allergens must be an array of strings' });
  }
  if (!Number.isSafeInteger(budget) || budget < 0 || budget > 2147483647) {
    return res.status(400).json({ success: false, error: 'budget must be a non-negative integer' });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET name=$1, address=$2, city=$3, diet=$4, allergens=$5, budget=$6
       WHERE id=$7
       RETURNING id, email, name, address, city, diet, allergens, budget`,
      [name.trim(), address.trim(), city, diet, [...new Set(allergens.map(item => item.trim().toLowerCase()).filter(Boolean))], budget, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('profile update error:', err);
    if (isConnectionError(err)) {
      return res.status(503).json({ success: false, error: 'Database unavailable. Check your Neon connection and try again.' });
    }
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

module.exports = router;
