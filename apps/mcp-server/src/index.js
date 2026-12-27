require('dotenv').config();
const express = require('express');
const cors = require('cors');

const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { z } = require('zod');

const { backend } = require('./backendClient');
const { toolHandlers } = require('./tools');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors({ origin: '*' }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'twiggy-mcp', timestamp: new Date().toISOString() }));

function extractToken(req) {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
}

function createMcpServer(token) {
  const server = new McpServer({ name: 'twiggy-genie', version: '1.0.0' });
  const cartSummary = z.object({
    cart_id: z.string().nullable(),
    restaurant_id: z.string().nullable(),
    restaurant_name: z.string().nullable(),
    items: z.array(z.object({
      id: z.string(),
      dish_id: z.string(),
      dish_name: z.string(),
      restaurant_name: z.string(),
      quantity: z.number().int(),
      unit_price: z.number().int(),
      prep_minutes: z.number().int(),
    })),
    subtotal: z.number(),
    delivery_fee: z.number(),
    taxes: z.number(),
    total: z.number(),
    eta_minutes: z.number().int().nullable(),
  });
  const orderStatus = z.enum(['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']);

  const handle = (handler) => async (input) => {
    try {
      const result = await handler(input ?? {}, token);
      return {
        structuredContent: result,
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (err) {
      return { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true };
    }
  };

  const registerTool = (name, description, inputSchema, outputSchema, handler) => {
    server.registerTool(name, { description, inputSchema, outputSchema }, handle(handler));
  };

  registerTool('search_restaurants',
    'Search open restaurants by city, cuisine, diet, price, rating, and delivery ETA.',
    {
      city: z.string().optional().describe('Filter by city; defaults to the authenticated user’s profile city.'),
      cuisine: z.string().optional().describe('Cuisine name or partial cuisine name.'),
      veg_only: z.boolean().optional().describe('Only return restaurants with an available vegetarian dish.'),
      jain_only: z.boolean().optional().describe('Only return restaurants with an available Jain-friendly dish.'),
      max_price: z.number().int().positive().optional().describe('Only return restaurants with an available dish at or below this price in INR.'),
      min_rating: z.number().min(0).max(5).optional().describe('Minimum restaurant rating from 0 to 5.'),
      max_eta_minutes: z.number().int().positive().optional().describe('Maximum estimated delivery time in minutes.'),
    },
    {
      restaurants: z.array(z.object({
        id: z.string(), name: z.string(), cuisine: z.string(), city: z.string(),
        rating: z.number(), estimated_eta_minutes: z.number().int(), price_band: z.number().int(),
      })),
    },
    toolHandlers.search_restaurants
  );

  const dietType = z.enum(['veg', 'egg', 'nonveg']);
  registerTool('get_menu',
    'Get the full menu for a restaurant with allergen and diet flags for the authenticated user.',
    { restaurant_id: z.string().min(1) },
    {
      restaurant: z.object({
        id: z.string(), name: z.string(), cuisine: z.string(), city: z.string(),
        rating: z.number(), is_open: z.boolean(),
      }),
      dishes: z.array(z.object({
        id: z.string(), name: z.string(), veg_type: dietType, jain_friendly: z.boolean(),
        spice_level: z.number().int(), allergens: z.array(z.string()), price: z.number().int(),
        prep_minutes: z.number().int(), rating: z.number(), flagged_allergens: z.array(z.string()),
        diet_ok: z.boolean(), safe_for_user: z.boolean(),
      })),
    },
    toolHandlers.get_menu
  );

  registerTool('add_to_cart',
    'Add a dish to the cart. Guardrails (allergen, diet, closed restaurant) are enforced server-side.',
    { dish_id: z.string().min(1), quantity: z.number().int().min(1).max(50) },
    { cart: cartSummary },
    toolHandlers.add_to_cart
  );

  registerTool('remove_from_cart',
    'Remove a dish from the authenticated user’s cart.',
    { dish_id: z.string().min(1) },
    { cart: cartSummary },
    toolHandlers.remove_from_cart
  );

  registerTool('view_cart',
    'View the current cart with items, subtotal, fees, total, and ETA.',
    {},
    { cart: cartSummary },
    toolHandlers.view_cart
  );

  registerTool('preview_order',
    'Validate the cart and generate a short-lived confirmation_id. ALWAYS call before place_order. Flags totals over ₹2,000.',
    {},
    {
      confirmation_id: z.string().uuid(),
      summary: cartSummary,
      expires_at: z.string().datetime(),
      needs_budget_confirmation: z.boolean(),
      message: z.string(),
    },
    toolHandlers.preview_order
  );

  registerTool('place_order',
    'Place the order using a valid, unexpired confirmation_id from preview_order.',
    { confirmation_id: z.string().uuid(), budget_confirmed: z.boolean().optional() },
    {
      order_id: z.string().uuid(), status: z.literal('PLACED'),
      total_amount: z.number().int(), eta_minutes: z.number().int(),
    },
    toolHandlers.place_order
  );

  registerTool('track_order',
    'Get the current live status and estimated time remaining for an order.',
    { order_id: z.string().uuid() },
    {
      order_id: z.string().uuid(), status: orderStatus, eta_minutes: z.number().int(),
      minutes_remaining: z.number().int(), total_amount: z.number().int(),
    },
    toolHandlers.track_order
  );

  registerTool('cancel_order',
    'Cancel an order. Only possible while status is PLACED or ACCEPTED.',
    { order_id: z.string().uuid() },
    { order_id: z.string().uuid(), status: z.literal('CANCELLED') },
    toolHandlers.cancel_order
  );

  return server;
}

app.post('/mcp', async (req, res) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'Missing Authorization: Bearer <token>' });

  try {
    await backend.get('/api/auth/me', token);
  } catch (err) {
    const status = [401, 403].includes(err.statusCode) ? err.statusCode : 503;
    return res.status(status).json({ error: status === 503 ? 'Backend unavailable' : err.message });
  }

  const server = createMcpServer(token);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });

  res.on('close', () => { transport.close(); server.close(); });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('MCP request error:', err);
    if (!res.headersSent) res.status(500).json({ error: 'MCP request failed' });
  }
});

app.get('/mcp', (_req, res) => res.status(405).json({ error: 'Use POST /mcp for Streamable HTTP transport.' }));
app.delete('/mcp', (_req, res) => res.status(405).json({ error: 'Stateless mode — no sessions to delete.' }));

app.listen(PORT, () => console.log(`🔧 Twiggy MCP Server running on http://localhost:${PORT}/mcp`));
