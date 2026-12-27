const router = require('express').Router();
const { pool, query, queryOne } = require('../db/client');
const { checkDish } = require('../services/guardrails');
const { calcEta, CITY_DEFAULTS } = require('../services/eta');

async function buildCartSummary(userId, userCity) {
  const cart = await queryOne(`SELECT id, restaurant_id FROM carts WHERE user_id=$1`, [userId]);
  if (!cart) return { cart_id: null, restaurant_id: null, restaurant_name: null, items: [], subtotal: 0, delivery_fee: 0, taxes: 0, total: 0, eta_minutes: null };

  const items = await query(
    `SELECT ci.id, ci.dish_id, d.name as dish_name, r.name as restaurant_name,
            ci.quantity, ci.unit_price, d.prep_minutes
     FROM cart_items ci
     JOIN dishes d ON d.id=ci.dish_id
     JOIN restaurants r ON r.id=d.restaurant_id
     WHERE ci.cart_id=$1`,
    [cart.id]
  );

  const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const delivery_fee = subtotal > 0 ? 30 : 0;
  const taxes = Math.round(subtotal * 0.05);
  const total = subtotal + delivery_fee + taxes;

  let eta_minutes = null;
  if (cart.restaurant_id) {
    const rest = await queryOne(`SELECT lat, lng FROM restaurants WHERE id=$1`, [cart.restaurant_id]);
    if (rest) {
      const uc = CITY_DEFAULTS[userCity] || { lat: 12.9716, lng: 77.5946 };
      const maxPrep = items.reduce((m, i) => Math.max(m, i.prep_minutes), 0);
      eta_minutes = calcEta(maxPrep, rest.lat, rest.lng, uc.lat, uc.lng);
    }
  }

  return { cart_id: cart.id, restaurant_id: cart.restaurant_id, restaurant_name: items[0]?.restaurant_name || null, items, subtotal, delivery_fee, taxes, total, eta_minutes };
}

router.get('/', async (req, res) => {
  try {
    res.json({ success: true, data: await buildCartSummary(req.user.id, req.user.city) });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.post('/items', async (req, res) => {
  try {
    const user = req.user;
    const { dish_id, quantity } = req.body;
    if (!dish_id || !quantity || quantity < 1)
      return res.status(400).json({ success: false, error: 'dish_id and quantity>=1 required' });

    const dish = await queryOne(`SELECT d.*, r.is_open, r.name as restaurant_name FROM dishes d JOIN restaurants r ON r.id=d.restaurant_id WHERE d.id=$1`, [dish_id]);
    if (!dish)          return res.status(404).json({ success: false, error: 'Dish not found' });
    if (!dish.available) return res.status(400).json({ success: false, error: 'Dish not available' });
    if (!dish.is_open)   return res.status(400).json({ success: false, error: `${dish.restaurant_name} is currently closed.` });

    const violations = checkDish(dish, user);
    if (violations.length) return res.status(400).json({ success: false, error: violations.map(v => v.message).join(' '), violations });

    let cart = await queryOne(`SELECT id, restaurant_id FROM carts WHERE user_id=$1`, [user.id]);
    if (!cart) {
      const r = await pool.query(`INSERT INTO carts (user_id,restaurant_id) VALUES ($1,$2) RETURNING id,restaurant_id`, [user.id, dish.restaurant_id]);
      cart = r.rows[0];
    }
    if (cart.restaurant_id && cart.restaurant_id !== dish.restaurant_id)
      return res.status(400).json({ success: false, error: 'Cart has items from a different restaurant. Clear your cart first.' });
    if (!cart.restaurant_id)
      await pool.query(`UPDATE carts SET restaurant_id=$1,updated_at=NOW() WHERE id=$2`, [dish.restaurant_id, cart.id]);

    await pool.query(
      `INSERT INTO cart_items (cart_id,dish_id,quantity,unit_price) VALUES ($1,$2,$3,$4)
       ON CONFLICT (cart_id,dish_id) DO UPDATE SET quantity=$3,unit_price=$4`,
      [cart.id, dish_id, quantity, dish.price]
    );
    await pool.query(`UPDATE carts SET updated_at=NOW() WHERE id=$1`, [cart.id]);

    res.json({ success: true, data: await buildCartSummary(user.id, user.city) });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.delete('/items/:dish_id', async (req, res) => {
  try {
    const cart = await queryOne(`SELECT id FROM carts WHERE user_id=$1`, [req.user.id]);
    if (!cart) return res.status(404).json({ success: false, error: 'No active cart' });
    await pool.query(`DELETE FROM cart_items WHERE cart_id=$1 AND dish_id=$2`, [cart.id, req.params.dish_id]);
    const rem = await queryOne(`SELECT COUNT(*) as count FROM cart_items WHERE cart_id=$1`, [cart.id]);
    if (parseInt(rem.count) === 0) await pool.query(`UPDATE carts SET restaurant_id=NULL,updated_at=NOW() WHERE id=$1`, [cart.id]);
    res.json({ success: true, data: await buildCartSummary(req.user.id, req.user.city) });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.delete('/', async (req, res) => {
  try {
    const cart = await queryOne(`SELECT id FROM carts WHERE user_id=$1`, [req.user.id]);
    if (cart) {
      await pool.query(`DELETE FROM cart_items WHERE cart_id=$1`, [cart.id]);
      await pool.query(`UPDATE carts SET restaurant_id=NULL,updated_at=NOW() WHERE id=$1`, [cart.id]);
    }
    res.json({ success: true, data: { message: 'Cart cleared' } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = { router, buildCartSummary };
