# Twiggy Genie Architecture

Twiggy Genie has three running apps. I keep the browser UI, application API, and MCP endpoint separate; the backend owns authentication and application data.

## Services and request flow

```mermaid
flowchart LR
  Browser["React client<br/>apps/client · :5173"]
  Backend["Express backend<br/>apps/server · :3001"]
  MCP["MCP server<br/>apps/mcp-server · :3002/mcp"]
  Groq["Groq API"]
  DB[("PostgreSQL")]

  Browser -->|"REST /api/*"| Backend
  Browser -->|"POST /agent/chat · SSE"| Backend
  Backend -->|"SQL"| DB
  Backend <-->|"tool definitions and chat completions"| Groq
  Backend -->|"MCP tools/call · user bearer token"| MCP
  MCP -->|"REST /api/* · user bearer token"| Backend
```

- **Client:** The React/Vite app calls backend routes using `VITE_BACKEND_URL`. During local development, Vite proxies `/api` and `/agent` to port 3001.
- **Backend:** The Express app authenticates users, serves API routes, reads and writes PostgreSQL, and runs the Groq chat/tool-call loop.
- **MCP server:** The Streamable HTTP endpoint validates each user's bearer token through the backend and forwards tool operations to backend routes.
- **Groq:** The backend sends chat messages and MCP-derived function definitions to Groq. It executes returned tool calls through the MCP server and sends tool results back to Groq.
- **PostgreSQL:** The database stores users, bearer-token hashes, restaurants, dishes, carts, order previews, and orders.

## Backend routes

The backend mounts routes as follows:

| Method | Path | Authentication | Description |
|---|---|---|---|
| GET | `/health` | No | Backend health check |
| POST | `/api/auth/signup` | No | Create an account and issue a bearer token |
| POST | `/api/auth/login` | No | Authenticate and issue a bearer token |
| GET | `/api/auth/me` | Yes | Return the authenticated user's profile |
| PATCH | `/api/auth/me` | Yes | Update the profile and preferences |
| POST | `/api/eval/token` | No | Create a temporary evaluation user and token |
| GET | `/api/restaurants` | Yes | Search restaurants using optional query filters |
| GET | `/api/restaurants/:id/menu` | Yes | Return an available menu with user-specific safety flags |
| GET | `/api/cart` | Yes | Return the authenticated user's cart |
| POST | `/api/cart/items` | Yes | Add or update a dish in the cart |
| DELETE | `/api/cart/items/:dish_id` | Yes | Remove a dish from the cart |
| DELETE | `/api/cart` | Yes | Clear the cart |
| POST | `/api/orders/preview` | Yes | Validate cart and create a short-lived confirmation |
| POST | `/api/orders/place` | Yes | Place an order using its confirmation ID |
| GET | `/api/orders` | Yes | List the authenticated user's recent orders |
| GET | `/api/orders/:id/track` | Yes | Return order status and ETA |
| POST | `/api/orders/:id/cancel` | Yes | Cancel an order when its status allows it |
| POST | `/agent/chat` | Yes | Accept a message/history and stream SSE events |

For authenticated routes, the client sends `Authorization: Bearer <token>`. The server hashes stored tokens and checks their expiry. Order placement additionally checks that the confirmation belongs to the user, has not expired or been used, and has any required budget confirmation.

Restaurant search accepts filters including `city`, `cuisine`, `veg_only`, `jain_only`, `max_price`, `min_rating`, `max_eta_minutes`, and `open_only`.

## MCP endpoint

The MCP server exposes `POST /mcp` using Streamable HTTP. Requests require the user's bearer token. The server first validates that token with `GET /api/auth/me`, then maps tool calls to backend routes.

| MCP tool | Backend operation |
|---|---|
| `search_restaurants` | `GET /api/restaurants` |
| `get_menu` | `GET /api/restaurants/:id/menu` |
| `add_to_cart` | `POST /api/cart/items` |
| `remove_from_cart` | `DELETE /api/cart/items/:dish_id` |
| `view_cart` | `GET /api/cart` |
| `preview_order` | `POST /api/orders/preview` |
| `place_order` | `POST /api/orders/place` |
| `track_order` | `GET /api/orders/:id/track` |
| `cancel_order` | `POST /api/orders/:id/cancel` |

The MCP server also exposes `GET /health`. `GET /mcp` and `DELETE /mcp` return `405`; the service is configured for stateless request handling.

## Data model

- `users` stores account details and food preferences.
- `auth_tokens` stores token hashes, expiry, and evaluation-token status.
- `restaurants` and `dishes` store restaurant and menu information.
- `carts` and `cart_items` store each user's active cart.
- `order_previews` stores expiring cart snapshots and confirmation IDs.
- `orders` stores placed-order details and status.

Dietary preferences, allergens, availability, restaurant opening status, and order confirmation rules are checked by backend code. The model does not directly access the database.
