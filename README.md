# Twiggy Genie

I built Twiggy Genie as an AI-native food-ordering demo for six Indian cities: Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, and Pune.

## Features

| Feature | Status |
|---|---|
| Public landing page and authenticated dashboard navigation | Available |
| Account signup, login, and profile preferences | Available |
| Restaurant discovery and menu browsing | Available |
| Diet and allergen guardrails | Available |
| Cart with one-restaurant constraint | Available |
| Cart review and explicit order confirmation | Available |
| Order history, tracking, and cancellation | Available |
| Gemini streaming chat with MCP-backed tool calls, visible progress, and live cart updates | Available |
| Authenticated MCP Streamable HTTP server with typed tool inputs and outputs | Available |
| 25-distinct-intent end-to-end eval runner | Available |
| Production payments | Not implemented |
| Real-time restaurant dispatch | Not implemented |

## Prerequisites

- Node.js 18 or newer
- A Neon PostgreSQL project with network access
- A Gemini API key

## Setup

From the repository root, I install dependencies for each app:

```powershell
cd apps\server
npm install

cd ..\mcp-server
npm install

cd ..\client
npm install
```

For local development, I create a `.env` file in each app and set the variables listed below. These files are ignored by Git.

In the Neon dashboard, I open my project, select **Connect**, choose the pooled connection option, and copy its connection string. I put that value in `DATABASE_URL` in `apps\server\.env` and use `sslmode=verify-full`. I do not use `localhost` or commit the connection string. I add my Gemini key as `GEMINI_API_KEY` and set `MCP_SERVER_URL=http://localhost:3002/mcp`. For a deployed remote MCP service, I set `MCP_SERVER_URL` to its public HTTPS `/mcp` URL.

When I deploy the MCP server separately, I set its `BACKEND_URL` to the public HTTPS backend URL and set the backend's `MCP_SERVER_URL` to the MCP server's public HTTPS URL.

I seed the schema and data with:

```powershell
cd ..\server
npm run seed
```

I start the backend, MCP server, and client in three terminals:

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

Then I open `http://localhost:5173`.

## Environment Variables

- `apps/server/.env`: `DATABASE_URL`, `GEMINI_API_KEY`, `MCP_SERVER_URL`, `PORT`, `NODE_ENV`, `CORS_ORIGIN`
- `apps/mcp-server/.env`: `PORT`, `BACKEND_URL`, `NODE_ENV`
- `apps/client/.env`: `VITE_BACKEND_URL`

I never commit `.env` files or live credentials.

## Development Test Login

When I run `npm run seed` in `apps\server`, it creates this development-only account:

- Email: `test@twiggy.local`
- Password: `TwiggyTest123!`
- City: `Bengaluru`
- Diet: `veg`
- Allergens: `peanut`
- Budget: `1000`

I use this account only for local development and eval setup.

## MCP Server and Test Token

I expose the MCP server over Streamable HTTP at `http://localhost:3002/mcp`. Genie uses this same service for its tool calls. External MCP clients connect to the MCP URL and send the user's Twiggy bearer token in the `Authorization` header. The backend validates each token for every MCP request.

To get a local test token, I start the backend, seed the database, and run this in PowerShell:

```powershell
$login = Invoke-RestMethod -Method Post -Uri "http://localhost:3001/api/auth/login" `
  -ContentType "application/json" `
  -Body (@{ email = "test@twiggy.local"; password = "TwiggyTest123!" } | ConvertTo-Json)
$token = $login.data.token
```

I use `$token` as the Bearer token in my MCP client. Logging in again issues a new token and invalidates the previous non-eval token for that account. I never paste real tokens into committed configuration files.

For MCP Inspector, I select **Streamable HTTP**, enter `http://localhost:3002/mcp`, and provide the header `Authorization: Bearer <token>`. For a remote deployment, I use the public HTTPS endpoint instead. When I connect Claude Desktop or Cursor, I configure it with the remote URL and an Authorization Bearer header; each token belongs to its Twiggy user.

For a remote MCP client configuration that accepts HTTP headers, I use this shape in that client's local, untracked configuration:

```json
{
  "mcpServers": {
    "twiggy": {
      "url": "https://your-mcp-host.example.com/mcp",
      "headers": {
        "Authorization": "Bearer <test-token>"
      }
    }
  }
}
```

I also provide `remove_from_cart` as a helper tool for Genie to handle follow-up requests such as swapping a dish. It does not replace the required tools listed below.

## Required Backend Endpoints

I keep these method and endpoint pairs as part of the backend contract:

| Method | Exact Endpoint |
|---|---|
| POST | `/api/auth/signup` |
| POST | `/api/auth/login` |
| GET | `/api/auth/me` |
| PATCH | `/api/auth/me` |
| POST | `/api/eval/token` |
| GET | `/api/restaurants` |
| GET | `/api/restaurants/:id/menu` |
| GET | `/api/cart` |
| POST | `/api/cart/items` |
| DELETE | `/api/cart/items/:dish_id` |
| DELETE | `/api/cart` |
| POST | `/api/orders/preview` |
| POST | `/api/orders/place` |
| GET | `/api/orders/:id/track` |
| POST | `/api/orders/:id/cancel` |
| GET | `/api/orders` |
| POST | `/agent/chat` |

## Required MCP Tool Names

I keep these MCP tool names unchanged on `POST /mcp`:

- `search_restaurants`
- `get_menu`
- `add_to_cart`
- `view_cart`
- `preview_order`
- `place_order`
- `track_order`
- `cancel_order`

## Evals

My eval runner tests at least 25 distinct sample intents end-to-end through `/agent/chat` and the MCP-backed tools. It reports task success, constraint violations, average tool calls, latency, token usage, and estimated Gemini cost based on API usage metadata.

I set the pricing tier explicitly before running the evals. Free-tier usage is reported as $0; for paid usage, I supply the current Gemini input and output prices per million tokens:

```powershell
$env:GEMINI_PRICING_TIER = "free"
node .\evals\run.js
```

```powershell
$env:GEMINI_PRICING_TIER = "paid"
$env:GEMINI_INPUT_COST_PER_MILLION_USD = "your-current-input-rate"
$env:GEMINI_OUTPUT_COST_PER_MILLION_USD = "your-current-output-rate"
node .\evals\run.js
```

I check current rates in the [Gemini API pricing documentation](https://ai.google.dev/gemini-api/docs/pricing).

Running the evals makes real Gemini requests and can consume quota or incur charges. The JSON report is written to `evals/eval-report.json` (ignored by Git). I record each verified run's summary here:

| Intents run | Task success | Constraint violations | Avg tool calls | Avg latency | Estimated cost |
|---:|---:|---:|---:|---:|---:|
| Not yet run after MCP integration | — | — | — | — | — |

## Architecture

I document the system diagram, data model, and design trade-offs in [ARCHITECTURE.md](ARCHITECTURE.md).

## Contact

- Email: [0xlavkesh.builds@gmail.com](mailto:0xlavkesh.builds@gmail.com)
- GitHub: [Twiggy Genie](https://github.com/Lavkesh-kumar/twiggy-genie)
