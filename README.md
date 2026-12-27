# Twiggy Genie

Twiggy Genie helps people find food and manage an order through a web app or a conversation with Genie, its AI food assistant. People can browse restaurants in Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, and Pune; view menus with diet and allergen information; manage a cart; preview and place an order; and track or cancel eligible orders. Genie uses Groq and MCP tools to search restaurants and work with the same cart and order APIs.

The project has a React client, an Express backend, an MCP server, and a PostgreSQL database.

🔗 **Live app:** [Twiggy Genie app](https://twiggy-genie-lime-pi.vercel.app/)

## Screenshots

### Landing page before sign-in
The landing page introduces Twiggy Genie and lets visitors start ordering or sign in.

![Twiggy Genie landing page before sign-in](assets/homepage_before_login.png)

### Home after sign-in
The home screen shows personalized food suggestions, navigation, and a cart summary.

![Twiggy Genie home screen after sign-in](assets/homepage_after_login.png)

### Restaurant discovery
The Explore screen lets users filter restaurants and browse menus with diet and allergen flags.

![Restaurant discovery and filters](assets/explorePage.png)

### Genie chat
The chat screen shows a conversation with Genie and the MCP tool activity for its response.

![Genie chat and tool activity](assets/geniePage.png)

### Cart review
The cart screen shows selected dishes, totals, and the order review action.

![Cart review screen](assets/cartPage.png)

### Order history
The Orders screen lists placed orders and provides order tracking.

![Order history and tracking](assets/ordersPage.png)

### Profile and preferences
The Profile screen contains the user's details and food preferences.

![Profile and food preferences](assets/profilePage.png)


## Requirements

- Node.js 18 or newer
- A PostgreSQL database, such as Neon
- A Groq API key

## Configure environment files

Create a `.env` file in each app folder and set the variables listed below. Keep real keys and database credentials private; do not commit these files.

### `apps/server/.env`

Set `DATABASE_URL`, `GROQ_API_KEY`, `MCP_SERVER_URL`, `PORT`, `NODE_ENV`, and `CORS_ORIGIN`.

### `apps/mcp-server/.env`

Set `PORT`, `BACKEND_URL`, and `NODE_ENV`.

### `apps/client/.env`

Set `VITE_BACKEND_URL` when the client should call a backend URL directly.

For local development, you can leave `VITE_BACKEND_URL` unset and let Vite proxy `/api` and `/agent` requests to the backend on port 3001. For a deployed client, set it to the backend's public base URL, without a trailing slash.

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
| Backend | `DATABASE_URL`, `GROQ_API_KEY`, `MCP_SERVER_URL`, `CORS_ORIGIN`, `NODE_ENV`, platform-provided `PORT` |
| MCP server | `BACKEND_URL`, `NODE_ENV`, platform-provided `PORT` |
| Client | `VITE_BACKEND_URL` |

Set `MCP_SERVER_URL` to the MCP service URL ending in `/mcp`, and `BACKEND_URL` / `VITE_BACKEND_URL` to the backend's public base URL.

## Author

- Email: [0xlavkesh.builds@gmail.com](mailto:0xlavkesh.builds@gmail.com)
- GitHub: [https://github.com/Lavkesh-kumar/twiggy-genie/](https://github.com/Lavkesh-kumar/twiggy-genie/)
