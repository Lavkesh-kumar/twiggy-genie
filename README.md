# Twiggy Genie

Twiggy Genie is a food-ordering app with a React client, an Express backend, a Groq-powered chat agent, and an MCP server. The backend stores application data in PostgreSQL and provides the API used by both the client and MCP tools.

## Requirements

- Node.js 18 or newer
- A PostgreSQL database, such as Neon
- A Groq API key

## Configure environment files

Create a `.env` file in each app folder. Keep real keys and database credentials private; do not commit these files.

### `apps/server/.env`

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
MCP_SERVER_URL=http://localhost:3002/mcp
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

`GROQ_MODEL` is optional; the backend defaults to `openai/gpt-oss-20b`. Use a model available to your Groq account that supports tool calling.

### `apps/mcp-server/.env`

```env
PORT=3002
BACKEND_URL=http://localhost:3001
NODE_ENV=development
```

### `apps/client/.env`

```env
VITE_BACKEND_URL=
```

When `VITE_BACKEND_URL` is empty, Vite proxies `/api` and `/agent` requests to the local backend on port 3001. For a deployed client, set it to the backend's public base URL, without a trailing slash.

## Install, seed, and run

From the repository root, install dependencies:

```powershell
cd apps\server
npm install

cd ..\mcp-server
npm install

cd ..\client
npm install
```

With the database connection set in `apps\server\.env`, initialize the schema and seed the restaurant, menu, and development login data:

```powershell
cd ..\server
npm run seed
```

Start each app in its own terminal from the repository root:

```powershell
cd apps\server
npm start
```

```powershell
cd apps\mcp-server
npm start
```

```powershell
cd apps\client
npm run dev
```

Open `http://localhost:5173`. The backend listens on `http://localhost:3001`; the MCP endpoint is `http://localhost:3002/mcp`.

To run the backend tests:

```powershell
cd apps\server
npm test
```

## Backend routes

Authenticated routes require `Authorization: Bearer <token>`. Signup and login return a token.

| Method | Path | Purpose | Authentication |
|---|---|---|---|
| GET | `/health` | Check backend status | No |
| POST | `/api/auth/signup` | Create an account | No |
| POST | `/api/auth/login` | Sign in and receive a token | No |
| GET | `/api/auth/me` | Get the current user's profile | Yes |
| PATCH | `/api/auth/me` | Update profile and preferences | Yes |
| POST | `/api/eval/token` | Create an evaluation user token | No |
| GET | `/api/restaurants` | Find restaurants; supports city and cuisine filters | Yes |
| GET | `/api/restaurants/:id/menu` | Get a restaurant menu with user-specific diet/allergen flags | Yes |
| GET | `/api/cart` | View the current user's cart | Yes |
| POST | `/api/cart/items` | Add or update a cart item | Yes |
| DELETE | `/api/cart/items/:dish_id` | Remove an item from the cart | Yes |
| DELETE | `/api/cart` | Clear the cart | Yes |
| POST | `/api/orders/preview` | Validate the cart and create a confirmation preview | Yes |
| POST | `/api/orders/place` | Place an order from a valid preview | Yes |
| GET | `/api/orders` | List the current user's orders | Yes |
| GET | `/api/orders/:id/track` | Get order status and remaining ETA | Yes |
| POST | `/api/orders/:id/cancel` | Cancel an eligible order | Yes |
| POST | `/agent/chat` | Send a message and receive SSE chat/tool events | Yes |

## MCP endpoint and tools

The MCP server exposes Streamable HTTP at `POST /mcp`. It validates the user's bearer token through the backend and forwards tool operations to backend routes.

Available tools:

- `search_restaurants`
- `get_menu`
- `add_to_cart`
- `remove_from_cart`
- `view_cart`
- `preview_order`
- `place_order`
- `track_order`
- `cancel_order`

## Production environment variables

Set these in the relevant hosting service's environment settings:

| Service | Variables |
|---|---|
| Backend | `DATABASE_URL`, `GROQ_API_KEY`, optional `GROQ_MODEL`, `MCP_SERVER_URL`, `CORS_ORIGIN`, `NODE_ENV`, platform-provided `PORT` |
| MCP server | `BACKEND_URL`, `NODE_ENV`, platform-provided `PORT` |
| Client | `VITE_BACKEND_URL` |

Set `MCP_SERVER_URL` to the MCP service URL ending in `/mcp`, and `BACKEND_URL` / `VITE_BACKEND_URL` to the backend's public base URL.
