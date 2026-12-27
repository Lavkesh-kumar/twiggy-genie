const router = require('express').Router();
const crypto = require('crypto');
const { pool } = require('../db/client');
const { hashToken } = require('../middleware/auth');

function generateToken() { return crypto.randomBytes(32).toString('hex'); }

const VALID_DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'];

router.post('/token', async (req, res) => {
  try {
    const { diet, allergens, city, budget } = req.body;
    if (!diet || !VALID_DIETS.includes(diet))
      return res.status(400).json({ success: false, error: `diet must be one of: ${VALID_DIETS.join(', ')}` });
    if (!city)
      return res.status(400).json({ success: false, error: 'city is required' });

    const result = await pool.query(
      `INSERT INTO users (name,address,city,diet,allergens,budget)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [`eval-${Date.now()}`, `${city} city centre`, city, diet, Array.isArray(allergens) ? allergens : [], budget || 500]
    );
    const userId = result.rows[0].id;
    const rawToken = generateToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await pool.query(
      `INSERT INTO auth_tokens (token_hash,user_id,is_eval_token,expires_at) VALUES ($1,$2,true,$3)`,
      [hashToken(rawToken), userId, expiresAt]
    );
    res.status(201).json({ token: rawToken });
  } catch (err) {
    console.error('eval token error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

module.exports = router;
