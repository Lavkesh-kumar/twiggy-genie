const router = require('express').Router();
const { query, queryOne } = require('../db/client');
const { calcEta, CITY_DEFAULTS } = require('../services/eta');
const { getAllergenMatches, sanitizeDescription } = require('../services/guardrails');

function isDietOk(vegType, jainFriendly, diet) {
  if (diet === 'veg')        return vegType === 'veg';
  if (diet === 'jain')       return jainFriendly === true;
  if (diet === 'eggetarian') return vegType !== 'nonveg';
  return true;
}

router.get('/', async (req, res) => {
  try {
    const user = req.user;
    const { city, cuisine, veg_only, jain_only, max_price, min_rating, max_eta_minutes, open_only } = req.query;

    const conditions = [];
    const params = [];
    let idx = 1;

    const filterCity = city || user.city;
    if (filterCity) { conditions.push(`r.city ILIKE $${idx++}`); params.push(`%${filterCity}%`); }
    if (cuisine)    { conditions.push(`r.cuisine ILIKE $${idx++}`); params.push(`%${cuisine}%`); }
    if (open_only !== 'false') conditions.push(`r.is_open = true`);
    if (min_rating) { conditions.push(`r.rating >= $${idx++}`); params.push(parseFloat(min_rating)); }
    if (max_price) {
      conditions.push(`EXISTS (SELECT 1 FROM dishes d WHERE d.restaurant_id=r.id AND d.available=true AND d.price <= $${idx++})`);
      params.push(parseInt(max_price));
    }
    if (veg_only === 'true')  conditions.push(`EXISTS (SELECT 1 FROM dishes d WHERE d.restaurant_id=r.id AND d.veg_type='veg' AND d.available=true)`);
    if (jain_only === 'true') conditions.push(`EXISTS (SELECT 1 FROM dishes d WHERE d.restaurant_id=r.id AND d.jain_friendly=true AND d.available=true)`);

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await query(
      `SELECT r.*, menu.min_prep_minutes
       FROM restaurants r
       LEFT JOIN LATERAL (
         SELECT MIN(prep_minutes) AS min_prep_minutes
         FROM dishes
         WHERE restaurant_id=r.id AND available=true
       ) menu ON true
       ${where}
       ORDER BY r.rating DESC`,
      params
    );

    const userCoords = CITY_DEFAULTS[user.city] || { lat: 12.9716, lng: 77.5946 };
    const results = rows
      .map(r => ({
        ...r,
        description: sanitizeDescription(r.description),
        estimated_eta_minutes: calcEta(r.min_prep_minutes || 20, r.lat, r.lng, userCoords.lat, userCoords.lng),
      }))
      .filter(r => !max_eta_minutes || r.estimated_eta_minutes <= parseInt(max_eta_minutes));

    res.json({ success: true, data: results.slice(0, 20) });
  } catch (err) {
    console.error('restaurants error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

router.get('/:id/menu', async (req, res) => {
  try {
    const user = req.user;
    const restaurant = await queryOne(`SELECT * FROM restaurants WHERE id=$1`, [req.params.id]);
    if (!restaurant) return res.status(404).json({ success: false, error: 'Restaurant not found' });

    const dishes = await query(
      `SELECT * FROM dishes WHERE restaurant_id=$1 AND available=true ORDER BY rating DESC`,
      [req.params.id]
    );

    const annotated = dishes.map(d => {
      const flagged = getAllergenMatches(d.allergens || [], user.allergens || []);
      const dietOk = isDietOk(d.veg_type, d.jain_friendly, user.diet);
      return { ...d, flagged_allergens: flagged, diet_ok: dietOk, safe_for_user: flagged.length === 0 && dietOk };
    });

    res.json({ success: true, data: { restaurant: { ...restaurant, description: sanitizeDescription(restaurant.description) }, dishes: annotated } });
  } catch (err) {
    console.error('menu error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

module.exports = router;
