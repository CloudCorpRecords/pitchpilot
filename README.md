# pitchpilot

Fantasy football team ratings, player projections, guides and league reads, rebuilt. pitchpilot is a local forwarding client for the hosted MCP service at api.fplcopilot.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`rate_my_team`** — Use this when a Fantasy Premier League (FPL, fantasy football) manager wants their team rated or reviewed, or shares their team ID or FPL link without saying more.
- **`get_my_team`** — Use this for start, bench and captain questions about an FPL manager's own squad: each player's FPL Copilot expected points for the next gameweek with fixtures, and the best XI and captain.
- **`get_captain_picks`** — Use this when someone asks who to captain (or Triple Captain) in Fantasy Premier League (fantasy football) this gameweek.
- **`find_players`** — Use this to find the best Fantasy Premier League (fantasy football) players to pick or buy, by FPL Copilot expected points (xPts, also called predicted or projected points), filtered by position, price, club or ownership, and sorted by points, value per £m, or as low-owned differentials.
- **`get_player`** — Use this for one to five FPL players, e.g. Required: `names`.
- **`compare_players`** — Use this when choosing between two or three FPL players (e.g. Required: `names`.
- **`get_fixture_ticker`** — Use this for Fantasy Premier League fixture difficulty (FDR) and which teams have the easiest or hardest fixtures: each club's coming fixtures and their average difficulty, easiest runs first.
- **`get_price_changes`** — Use this for FPL price rises and falls: players likely to change price tonight, or changes already made this gameweek.
- **`get_penalty_takers`** — Use this to find who takes penalties, corners and free kicks for Premier League clubs in FPL, with each penalty taker's chance of being his club's main taker.
- **`get_best_chip_squad`** — Use this when someone wants the best FPL Wildcard or Free Hit squad for any gameweek, or the best FPL team right now, built by FPL Copilot's optimiser within £100m and FPL squad rules.
- **`get_mini_league`** — Use this for an FPL mini-league or a manager's rivals in it: standings, the gap to the leader, and rivals' captains and differential picks.
- **`get_mini_league_odds`** — Use this when an FPL manager asks their chances (or odds) of winning their mini-league: each manager's win and top-3 probability from 5,000 simulations of the rest of the season.
- **`get_gameweek_review`** — Use this to review an FPL manager's gameweek: points vs the average, captain result, bench points and transfers, plus how lucky their season has been against FPL Copilot's expected points.
- **`get_deadline`** — Use this for the next Fantasy Premier League deadline time and gameweek.
- **`get_predicted_lineups`** — Use this for predicted Premier League starting XIs and team news for the next FPL gameweek (who starts, who is injured or rotated), from FPL Copilot's expected minutes.
- **`search_guides`** — Use this for Fantasy Premier League rules and how-to questions (scoring, free transfers, chips and when to play them, DefCon, FDR) and FPL Copilot's guides: gameweek tips, chip guides, penalty takers, fixtures.
- **`read_guide`** — Use this to read one FPL Copilot Fantasy Premier League guide in full, by its slug or its fplcopilot.com/blog/ link. Required: `slug`.
- **`get_player_breakdown`** — App-only. Required: `player_id`.
- **`get_player_breakdowns`** — App-only. Required: `player_ids`.
- **`get_manager_squad`** — App-only. Required: `entry_id`.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/pitchpilot mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "pitchpilot": {
      "command": "npx",
      "args": ["-y", "@reneturcios/pitchpilot", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/pitchpilot
docker run --rm ghcr.io/cloudcorprecords/pitchpilot rate_my_team '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
pitchpilot rate_my_team '{}'
pitchpilot get_my_team '{}'
pitchpilot --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `PITCHPILOT_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://api.fplcopilot.com/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so pitchpilot sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `pitchpilot error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The kept captured surface is 20 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
