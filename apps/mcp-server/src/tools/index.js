const { backend } = require('../backendClient');

const toolHandlers = {
  search_restaurants: async (args, token) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(args)) {
      if (value !== undefined && value !== null) params.set(key, String(value));
    }
    const data = await backend.get(`/api/restaurants?${params.toString()}`, token);
    return {
      restaurants: data.map(restaurant => ({
        id: restaurant.id,
        name: restaurant.name,
        cuisine: restaurant.cuisine,
        city: restaurant.city,
        rating: restaurant.rating,
        estimated_eta_minutes: restaurant.estimated_eta_minutes,
        price_band: restaurant.price_band,
      })),
    };
  },

  get_menu: async (args, token) => {
    const { restaurant, dishes } = await backend.get(`/api/restaurants/${encodeURIComponent(args.restaurant_id)}/menu`, token);
    return {
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        cuisine: restaurant.cuisine,
        city: restaurant.city,
        rating: restaurant.rating,
        is_open: restaurant.is_open,
      },
      dishes: dishes.map(dish => ({
        id: dish.id,
        name: dish.name,
        veg_type: dish.veg_type,
        jain_friendly: dish.jain_friendly,
        spice_level: dish.spice_level,
        allergens: dish.allergens,
        price: dish.price,
        prep_minutes: dish.prep_minutes,
        rating: dish.rating,
        flagged_allergens: dish.flagged_allergens,
        diet_ok: dish.diet_ok,
        safe_for_user: dish.safe_for_user,
      })),
    };
  },

  add_to_cart: async (args, token) => ({
    cart: await backend.post('/api/cart/items', token, args),
  }),

  remove_from_cart: async (args, token) => ({
    cart: await backend.delete(`/api/cart/items/${encodeURIComponent(args.dish_id)}`, token),
  }),

  view_cart: async (_args, token) => ({
    cart: await backend.get('/api/cart', token),
  }),

  preview_order: (_args, token) => backend.post('/api/orders/preview', token, {}),

  place_order: (args, token) => backend.post('/api/orders/place', token, args),

  track_order: (args, token) => backend.get(`/api/orders/${args.order_id}/track`, token),

  cancel_order: (args, token) => backend.post(`/api/orders/${args.order_id}/cancel`, token, {}),
};

module.exports = { toolHandlers };
