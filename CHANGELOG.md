# Changelog

## 0.1.0 (2026-12-10)

- First release: a forwarding client for the hosted com.fplcopilot/fpl-copilot MCP server (v1.0.1). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `rate_my_team`, `get_my_team`, `get_captain_picks`, `find_players`, `get_player`, `compare_players`, `get_fixture_ticker`, `get_price_changes`, `get_penalty_takers`, `get_best_chip_squad`, `get_mini_league`, `get_mini_league_odds`, `get_gameweek_review`, `get_deadline`, `get_predicted_lineups`, `search_guides`, `read_guide`, `get_player_breakdown`, `get_player_breakdowns`, `get_manager_squad` — the kept captured surface, 20 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `pitchpilot error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
