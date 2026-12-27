const router = require('express').Router();
const { pool, queryOne, query } = require('../db/client');
const { buildCartSummary } = require('./cart');
const { simulateStatus, CANCELLABLE_STATUSES } = require('../services/orderSimulator');

const BUDGET_THRESHOLD = 2000;

router.post('/preview', async (req, res) => {
  try {
    const user = req.user;
    const summary = await buildCartSummary(user.id, user.city);
    if (!summary.items.length) return res.status(400).json({ success: false, error: 'Cart is empty' });
    if (!summary.restaurant_id) return res.status(400).json({ success: false, error: 'No restaurant in cart' });

    const rest = await queryOne(`SELECT is_open FROM restaurants WHERE id=$1`, [summary.restaurant_id]);
    if (!rest?.is_open) return res.status(400).json({ success: false, error: 'Restaurant is now closed.' });

    await pool.query(`UPDATE order_previews SET used=true WHERE user_id=$1 AND used=false AND expires_at>NOW()`, [user.id]);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const result = await pool.query(
      `INSERT INTO order_previews (user_id,cart_snapshot,total_amount,expires_at) VALUES ($1,$2,$3,$4) RETURNING confirmation_id`,
      [user.id, JSON.stringify(summary), summary.total, expiresAt]
    );
    const confirmation_id = result.rows[0].confirmation_id;
    const needs_budget_confirmation = summary.total > BUDGET_THRESHOLD;

    res.json({ success: true, data: {
      confirmation_id,
      summary,
      expires_at: expiresAt.toISOString(),
      needs_budget_confirmation,
      message: needs_budget_confirmation
        ? `Order total ₹${summary.total} exceeds ₹${BUDGET_THRESHOLD}. Please explicitly confirm to proceed.`
        : `Order ready. Use confirmation_id to place.`
    }});
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.post('/place', async (req, res) => {
  let client;
  let transactionOpen = false;
  try {
    client = await pool.connect();
    const user = req.user;
    const { confirmation_id } = req.body;
    if (!confirmation_id) return res.status(400).json({ success: false, error: 'confirmation_id is required. Call preview_order first.' });

    await client.query('BEGIN');
    transactionOpen = true;
    const { rows: previews } = await client.query(
      `SELECT * FROM order_previews WHERE confirmation_id=$1 FOR UPDATE`,
      [confirmation_id]
    );
    const preview = previews[0];
    if (!preview) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return res.status(400).json({ success: false, error: 'Invalid confirmation_id.' });
    }
    if (preview.user_id !== user.id) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return res.status(403).json({ success: false, error: 'confirmation_id does not belong to this user.' });
    }
    if (preview.used) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return res.status(400).json({ success: false, error: 'confirmation_id already used.' });
    }
    if (new Date(preview.expires_at) < new Date()) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return res.status(400).json({ success: false, error: 'confirmation_id expired. Call preview_order again.' });
    }
    if (preview.total_amount > BUDGET_THRESHOLD && req.body.budget_confirmed !== true) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return res.status(400).json({ success: false, error: 'Explicit budget confirmation is required before placing this order.' });
    }

    const snap = typeof preview.cart_snapshot === 'string' ? JSON.parse(preview.cart_snapshot) : preview.cart_snapshot;
    const { rows: restaurants } = await client.query(`SELECT is_open FROM restaurants WHERE id=$1`, [snap.restaurant_id]);
    if (!restaurants[0]?.is_open) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return res.status(400).json({ success: false, error: 'Restaurant is now closed.' });
    }

    const { rows: claimedPreviews } = await client.query(
      `UPDATE order_previews
       SET used=true
       WHERE confirmation_id=$1 AND used=false AND expires_at>NOW()
       RETURNING confirmation_id`,
      [confirmation_id]
    );
    if (!claimedPreviews.length) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return res.status(400).json({ success: false, error: 'confirmation_id is expired or already used.' });
    }

    const ordResult = await client.query(
      `INSERT INTO orders (user_id,restaurant_id,confirmation_id,items,total_amount,eta_minutes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [user.id, snap.restaurant_id, confirmation_id, JSON.stringify(snap), preview.total_amount, snap.eta_minutes || 30]
    );
    const order_id = ordResult.rows[0].id;

    const { rows: carts } = await client.query(`SELECT id FROM carts WHERE user_id=$1`, [user.id]);
    const cart = carts[0];
    if (cart) {
      await client.query(`DELETE FROM cart_items WHERE cart_id=$1`, [cart.id]);
      await client.query(`UPDATE carts SET restaurant_id=NULL,updated_at=NOW() WHERE id=$1`, [cart.id]);
    }

    await client.query('COMMIT');
    transactionOpen = false;
    res.status(201).json({ success: true, data: { order_id, status: 'PLACED', total_amount: preview.total_amount, eta_minutes: snap.eta_minutes || 30 } });
  } catch (err) {
    if (client && transactionOpen) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('order placement rollback error:', rollbackError);
      }
    }
    res.status(500).json({ success: false, error: err.message });
  } finally {
    client?.release();
  }
});

router.get('/:id/track', async (req, res) => {
  try {
    const order = await queryOne(`SELECT * FROM orders WHERE id=$1`, [req.params.id]);
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    if (order.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Not your order' });

    const status = order.status === 'CANCELLED' ? 'CANCELLED' : simulateStatus(order.created_at, order.eta_minutes);
    if (status !== order.status) await pool.query(`UPDATE orders SET status=$1,updated_at=NOW() WHERE id=$2`, [status, order.id]);

    const elapsed = Math.round((Date.now() - new Date(order.created_at).getTime()) / 60_000);
    res.json({ success: true, data: { order_id: order.id, status, eta_minutes: order.eta_minutes, minutes_remaining: Math.max(0, order.eta_minutes - elapsed), total_amount: order.total_amount } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.post('/:id/cancel', async (req, res) => {
  try {
    const order = await queryOne(`SELECT * FROM orders WHERE id=$1`, [req.params.id]);
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    if (order.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Not your order' });

    const status = order.status === 'CANCELLED' ? 'CANCELLED' : simulateStatus(order.created_at, order.eta_minutes);
    if (!CANCELLABLE_STATUSES.includes(status))
      return res.status(400).json({ success: false, error: `Cannot cancel. Status: ${status}` });

    await pool.query(`UPDATE orders SET status='CANCELLED',updated_at=NOW() WHERE id=$1`, [order.id]);
    res.json({ success: true, data: { order_id: order.id, status: 'CANCELLED' } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.get('/', async (req, res) => {
  try {
    const orders = await query(
      `SELECT o.id,o.status,o.total_amount,o.created_at,r.name as restaurant_name
       FROM orders o JOIN restaurants r ON r.id=o.restaurant_id
       WHERE o.user_id=$1 ORDER BY o.created_at DESC LIMIT 20`,
      [req.user.id]
    );
    res.json({ success: true, data: orders });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
