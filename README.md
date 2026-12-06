# Dayplay MCP — Places and events near a point

**Dayplay MCP** · v2.2.7 · MIT

Dayplay gives AI agents verified places, events, and itineraries near a latitude and longitude. Catalog and search tools require that point. Live across all **major US metros**, with the **SF Bay Area as flagship market**. Named neighborhoods that resolve without coordinates are San Francisco, Oakland, and Berkeley.

[![Run on Apify](https://img.shields.io/badge/Apify_Store-Dayplay%20Actor-orange?logo=apify)](https://apify.com/dayplay/dayplay-local-intelligence)

[![LightNow capabilities](https://lightnow.ai/badge/io.github.dayplayTeam/dayplay-mcp)](https://lightnow.ai/servers/io.github.dayplayTeam/dayplay-mcp)

[![dayplayTeam/dayplay-mcp MCP server](https://glama.ai/mcp/servers/dayplayTeam/dayplay-mcp/badges/score.svg)](https://glama.ai/mcp/servers/dayplayTeam/dayplay-mcp)

[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/dayplayteam/dayplay-mcp)

A zero-configuration MCP server that gives any AI agent places and events around a point. Pass `lat` and `lng` (or `user_lat` and `user_lng` on search and the decision feed). Results stay inside that radius. Live across all **major US metros**, with the **SF Bay Area as flagship market**.

> Pass a point on every catalog and search call. `get_locals_favorites` takes a city instead. `get_neighborhoods` and `get_marketing_neighborhoods` list San Francisco, Oakland, and Berkeley and do not need a point. An empty result means nothing matched nearby. Do not invent venues, events, dates, or hours.

**Remote endpoint:** `https://api.dayplay.io/mcp` (Streamable HTTP / MCP)

---

## Quickstart

### Cursor

**Option A — direct remote server (recommended, no install).** Add to `~/.cursor/mcp.json` or this repo's `.cursor/mcp.json`, then connect and sign in with Google when Cursor prompts (same flow as Notion):

```json
{
  "mcpServers": {
    "dayplay": {
      "url": "https://api.dayplay.io/mcp"
    }
  }
}
```

Cursor discovers Dayplay’s OAuth metadata from `WWW-Authenticate` and opens Google sign-in before tools load.

**Option B — run from source (local stdio bridge for stdio-only clients):**

```bash
git clone https://github.com/dayplayTeam/dayplay-mcp.git
cd dayplay-mcp
npm install
node bin/dayplay-mcp.js
```

Then point your client at the local stdio process:

```json
{
  "mcpServers": {
    "dayplay": {
      "command": "node",
      "args": ["/path/to/dayplay-mcp/bin/dayplay-mcp.js"]
    }
  }
}
```

### Claude Desktop

Edit `claude_desktop_config.json`:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

**Option A — direct remote server (recommended):**

```json
{
  "mcpServers": {
    "dayplay": {
      "url": "https://api.dayplay.io/mcp"
    }
  }
}
```

**Option B — run from source (stdio-only clients):** follow the [run-from-source setup](#option-b--run-from-source-local-stdio-bridge-for-stdio-only-clients) under Cursor, then register the local stdio process:

```json
{
  "mcpServers": {
    "dayplay": {
      "command": "node",
      "args": ["/path/to/dayplay-mcp/bin/dayplay-mcp.js"]
    }
  }
}
```

Restart Claude Desktop, then ask: *"What's happening in the Mission tonight?"*

### Grok Bot

Add the Dayplay remote connector:

```
https://api.dayplay.io/mcp
```

Prefer the direct remote connector above. For a stdio-only setup, run from source and bridge the local process in Grok's MCP config:

```json
{
  "mcpServers": {
    "dayplay": {
      "command": "node",
      "args": ["/path/to/dayplay-mcp/bin/dayplay-mcp.js"]
    }
  }
}
```

Pair it with the [`vibe-scout` skill](skills/vibe-scout/SKILL.md) for prompt-level scope enforcement.

### Terminal smoke test

```bash
node bin/dayplay-mcp.js --smoke
```

Run it from a [run-from-source](#option-b--run-from-source-local-stdio-bridge-for-stdio-only-clients) checkout. Prints the live endpoint and available tool names. Exits non-zero on failure.

---

## Tools

Every catalog and search tool takes a latitude and longitude and returns what is nearby. Live across all **major US metros**, with the SF Bay Area as flagship market. A city with no matching rows comes back empty. Do not treat that empty list as a refusal to search, and do not fill it with invented places.

**Open tools** run immediately — no account needed. **Gated tools** return `401` on first call. Every connection path — the remote URL and the local stdio bridge — serves this same 40-tool catalog, and a host connected through either path opens Google sign-in for gated tools.

### Discovery (open)

- `get_happening_today` — events + places happening today, by location and radius
- `get_live_now` — what is happening right now
- `get_weekend` — Saturday/Sunday feed (`weekend_day: "sat" | "sun"`)
- `get_decision_feed` — ranked decision feed (send `user_lat` / `user_lng`)
- `browse_places` — places inside a radius, sorted by distance
- `get_listing` — full detail for one place or venue by `id`
- `get_top_restaurants` / `get_top_venues` — ranked lists near a point. `city` is optional on restaurants.
- `get_local_gems` — curated local gems
- `get_locals_favorites` — locals' favorites
- `get_venue_events` — upcoming events at one venue (`id`)
- `get_subcategories` / `get_genres` / `get_event_bridge` — taxonomy feeds

### Marketing feeds (open)

- `get_marketing_events` / `get_marketing_places` — events and places near a point. `lat` and `lng` are required. The server attaches its marketing credential; the caller does not send one.
- `get_marketing_neighborhoods` — San Francisco, Oakland, and Berkeley. No coordinates required.

### Search 🔒 *free account*

- `search_smart`, `search_query_router`, `search_embed`, `search_parse_intent`, `search_rerank`, `search_web` — model-backed semantic search. Requires the user token via Google connect.

### Saves & Outings 🔒 *free account*

- `save_outing` — save a dated, neighborhood-bound outing plan to the signed-in user's Saved tab
- `get_my_itinerary` — retrieve the signed-in user's saved itineraries
- `list_saves`, `save_listing`, `unsave_listing`, `list_going`, `mark_going`, `unmark_going`, `get_profile` — saved places, event RSVPs, and the signed-in profile
- `upvote_listing`, `share_local_favorite`, `share_gem` — community signals

Requires the free-account connect. A host connected to the remote URL opens Google sign-in on the first gated call; the stdio bridge opened from a run-from-source checkout opens a browser for the same connect step. Saved plans appear on the Dayplay Saved tab across web and app.

Requires the free-account connect (`https://www.dayplay.io/link`). Saved plans appear on the Dayplay Saved tab across web and app.

Example prompts: *"What's happening in the Mission tonight?"* · *"Build me a Saturday itinerary that never leaves Bernal Heights."* · *"Save this outing to my Dayplay account."*

### Legacy compatibility

The original five names are part of the 40-tool catalog: `get_neighborhoods`, `get_events`, and `get_places` are open. `plan_outing` and `manage_saved_plans` need Google connect. `plan_outing` applies a comma-separated `interests` value as the catalog category filter.

## The Anti-Drift Guarantee

Most local AI answers fail the same way: a "Mission" recommendation lands in Oakland, a "Berkeley" event is actually in San Jose, and a walking itinerary silently requires a bridge crossing.

**Scope:** a latitude and longitude, plus a radius. Live across all major US metros, with the SF Bay Area as flagship market. The named-neighborhood list without a point is San Francisco, Oakland, and Berkeley.

**Dayplay receipts:**

- **Point first.** Catalog and search tools require `lat` and `lng`, or `user_lat` and `user_lng`. The read is a box around that point.
- **Neighborhood binding.** When a tool accepts `neighborhood`, it is an exact name, not a fuzzy hint. Results outside the requested radius are dropped.
- **No invented geography.** Do not add a venue, event, date, or hour that the tool did not return.
- **Date-bounded events.** `get_events` and `get_marketing_events` take a `date` of `YYYY-MM-DD`.
- **Honest emptiness.** A point with no matching rows returns an empty list. Say that nothing matched nearby.

That is the product: the answer stays where you are.

---

## Configuration

| Env var | Default | Purpose |
| --- | --- | --- |
| `DAYPLAY_MCP_URL` | `https://api.dayplay.io/mcp` | Override the remote endpoint (staging, self-hosted, local dev) |

No API key is required for the public endpoint. Optional auth tokens, if your deployment needs them, are passed through as standard `Authorization` headers by the MCP client — never commit them to config files.

---

## How the proxy works

```
MCP client (stdio)  ⇄  bin/dayplay-mcp.js  ⇄  https://api.dayplay.io/mcp (Streamable HTTP)
```

The shim lists tools and forwards `tools/call` verbatim to the remote endpoint, so new Dayplay tools appear automatically without waiting on a local update. It is a transport bridge, not a reimplementation — every schema, filter, and verification rule is served by Dayplay itself.

Prefer direct HTTP if your client supports it; use the shim for stdio-only clients.

---

## Repository layout

```
dayplay-mcp/
├── .cursor/
│   └── mcp.json              # Direct Cursor MCP connection
├── .cursor-plugin/
│   └── plugin.json           # Cursor Marketplace catalog plugin manifest
├── skills/
│   └── vibe-scout/
│       └── SKILL.md          # Grok Bot & Cursor Agent prompt instructions
├── bin/
│   └── dayplay-mcp.js        # Run-from-source stdio proxy
├── assets/
│   └── logo.svg
├── test/
│   └── e2e.mjs
├── smithery.yaml             # Smithery.ai registry manifest
├── plugin.json               # Agent Plugins standard manifest
├── package.json              # Node metadata (v2.2.7, MIT)
├── README.md                 # This file
└── LICENSE                   # MIT (Dayplay Team)
```

---

## Development

```bash
node bin/dayplay-mcp.js --smoke   # verify remote endpoint + tool discovery
node bin/dayplay-mcp.js           # run the stdio proxy
node test/e2e.mjs                 # end-to-end stdio smoke (tools + 3 tool calls)
```

Run from a run-from-source checkout (`git clone` + `npm install`).

---

## License

MIT © Dayplay Team — https://www.dayplay.io
