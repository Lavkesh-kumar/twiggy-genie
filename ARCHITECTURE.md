# Twiggy Genie Architecture

I designed Twiggy Genie as a web app backed by an Express API, a PostgreSQL database, Google Gemini, and an MCP server. This document describes how I connect those pieces and the trade-offs I made.

## System Diagram

```mermaid
flowchart LR
  Browser["Browser<br/>React + Vite<br/>apps/client"]
  MCPHost["MCP-compatible host"]
  MCP["MCP Server<br/>apps/mcp-server<br/>Streamable HTTP · /mcp"]
  DB[("Neon PostgreSQL<br/>users · restaurants · dishes<br/>carts · orders")]
  Gemini["Google Gemini API"]

  subgraph Server["Express API · apps/server"]
    Backend["REST API<br/>Auth · restaurants · cart · orders"]
    Agent["Gemini agent<br/>/agent/chat · SSE<br/>function calling"]
    Backend --> DB
  end

  subgraph McpService["Remote MCP service · apps/mcp-server"]
    MCP["Streamable HTTP · /mcp<br/>Typed user-scoped tools"]
  end

  Browser -->|"REST /api/*<br/>Bearer token"| Backend
  Browser -->|"POST /agent/chat<br/>Bearer token · SSE stream"| Agent
  Agent <-->|"prompts and function calls"| Gemini
  Agent -->|"MCP tools/call<br/>same user bearer token"| MCP
  MCPHost -->|"MCP POST /mcp<br/>Bearer token"| MCP
  MCP -->|"REST /api/*<br/>forwards bearer token"| Backend
```

I keep the web app and external MCP hosts as separate clients. The browser uses backend REST endpoints for regular screens and `/agent/chat` for Genie. For Genie's tool calls, the backend acts as an MCP client and calls the MCP server with the authenticated user's bearer token. External MCP-compatible hosts can also call the same `/mcp` endpoint directly.

I treat the backend as the source of truth for authentication, profile and order state, and server-side validation. MCP tools call backend endpoints, so Genie and external MCP clients use the same data and enforcement rules.

## Application Components

I split the system responsibilities this way:

| Workspace | Main responsibilities |
|---|---|
| `apps/client` | I build the React/Vite UI here. `App.jsx` owns authentication-aware navigation and selects Home, Explore, Genie, Orders, Cart, and Profile screens. Components call backend APIs through the shared API helper. |
| `apps/server` | I run the Express API on port 3001. It authenticates bearer tokens, serves auth/eval/restaurant/cart/order routes, accesses PostgreSQL, and hosts `/agent/chat` with Gemini function calling and SSE responses. The Gemini agent discovers MCP tool definitions and executes calls through the MCP server. |
| `apps/mcp-server` | I run the Streamable HTTP MCP endpoint on port 3002 (or a configured public HTTPS URL). It declares typed input and output schemas, validates each user's bearer token through the backend, and forwards tool operations to backend endpoints. |
| Neon PostgreSQL | I use Neon to persist users and tokens, restaurant/menu data, carts, order previews, and orders. |
| Google Gemini API | I use Gemini to interpret Genie chat requests and select backend-declared function calls; it does not own application or order data. |

### Typical Request Flows

1. **Browse or manage an order:** When a user browses or manages an order, the browser sends an authenticated REST request to `apps/server`. I validate the user, read or update Neon, and return JSON for the client component to render.
2. **Chat with Genie:** The browser posts the message and conversation history to `/agent/chat`. I stream assistant text and tool-call progress as SSE. Gemini may request functions such as `search_restaurants` or `add_to_cart`; the backend calls that MCP tool with the same user's bearer token, then returns the result to Gemini before streaming the final response.
3. **Use an MCP tool:** An MCP-compatible host sends a named tool call to `apps/mcp-server` at `/mcp`. I validate the input and output schemas, validate the bearer token through the backend, forward the request to the corresponding REST endpoint, and return structured data to the host.

## Data Model

I use these tables:

| Table | Purpose |
|---|---|
| `users` | Profile, city, diet, allergen, and budget preferences |
| `auth_tokens` | SHA-256 bearer token hashes, expiry, and eval-token marker |
| `restaurants` | Restaurant identity, location, rating, open state, and price band |
| `dishes` | Restaurant menu items, diet class, allergens, price, and availability |
| `carts` | One active cart per user and one restaurant per cart |
| `cart_items` | Dish quantities and prices in a cart |
| `order_previews` | Short-lived cart snapshots and single-use confirmation IDs |
| `orders` | Placed orders, status, items, total, ETA, and timestamps |

I model the relationships as follows:

- Each user owns one cart and can have many auth tokens, previews, and orders.
- Each cart belongs to one restaurant and can contain many dishes through `cart_items`.
- Each dish belongs to one restaurant.
- Each order references the preview used to place it.

## Required Endpoints

I treat these endpoint paths and method types as part of the integration contract:

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PATCH /api/auth/me`
- `POST /api/eval/token`
- `GET /api/restaurants`
- `GET /api/restaurants/:id/menu`
- `GET /api/cart`
- `POST /api/cart/items`
- `DELETE /api/cart/items/:dish_id`
- `DELETE /api/cart`
- `POST /api/orders/preview`
- `POST /api/orders/place`
- `GET /api/orders/:id/track`
- `POST /api/orders/:id/cancel`
- `GET /api/orders`
- `POST /agent/chat`

## Required MCP Tools

I keep these MCP tool names unchanged:

- `search_restaurants`
- `get_menu`
- `add_to_cart`
- `view_cart`
- `preview_order`
- `place_order`
- `track_order`
- `cancel_order`

I also provide `remove_from_cart` as a supporting tool Genie can use to handle item swaps. It does not replace or rename a required tool.

## Trade-offs

### Confirmation IDs

I store a UUID and cart snapshot in PostgreSQL for five minutes when `preview_order` runs. `place_order` requires ownership, an unexpired preview, and an unused confirmation ID. Totals above ₹2,000 also require explicit `budget_confirmed: true`, which the backend checks. This prevents an assistant or client from placing an order with a fabricated or reused confirmation ID or silently crossing the high-order threshold.

### Server-side Guardrails

I run diet, allergen, availability, and closed-restaurant checks in application code instead of relying on model instructions. The Gemini and MCP interfaces use the same database and service logic.

### Gemini Agent Loop

I stream text and tool events over SSE. Gemini function calls go to the MCP server, and I pass the structured tool responses back to the model until it emits a text-only response. Order placement additionally requires explicit confirmation in a later user message and a confirmation ID previously shown in that chat.

### Stateless MCP Transport

I create a server and transport for each MCP request without a session store. This simplifies deployment, but it does not preserve MCP server session state between requests.

### Simulated Delivery

I calculate delivery ETA from restaurant coordinates, the user's city centre, preparation time, and a fixed 20 km/h travel estimate. Order status advances according to elapsed time. This is suitable for a demo, but not for real dispatch operations.

### Plain JavaScript

I use CommonJS in the Node.js services and ES modules in React. This helps me iterate with less setup, at the cost of compile-time type checking.

## Contact

- Email: [0xlavkesh.builds@gmail.com](mailto:0xlavkesh.builds@gmail.com)
- GitHub: [Twiggy Genie](https://github.com/Lavkesh-kumar/twiggy-genie)
