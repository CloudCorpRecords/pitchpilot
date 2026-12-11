/**
 * pitchpilot core: a forwarding client for the hosted
 * MCP server at https://api.fplcopilot.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://api.fplcopilot.com/mcp
 * and may be replaced with the PITCHPILOT_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `pitchpilot error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://api.fplcopilot.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/fplcopilot-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "rate_my_team",
    "title": "Rate my FPL team",
    "description": "Use this when a Fantasy Premier League (FPL, fantasy football) manager wants their team rated or reviewed, or shares their team ID or FPL link without saying more. Scores the squad 0-100 against the best possible squad over the next 5 gameweeks and lists the biggest fixes, naming the players; pass their team ID or FPL link, or the player names read from a screenshot of their team.",
    "inputSchema": {
      "properties": {
        "team_id": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 200,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "The manager's FPL team ID (entry ID), or any FPL link containing /entry/<id>/. Leave empty if unknown.",
          "title": "Team Id"
        },
        "players": {
          "anyOf": [
            {
              "items": {
                "maxLength": 60,
                "minLength": 1,
                "type": "string"
              },
              "maxItems": 20,
              "type": "array"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "11-15 FPL player names (e.g. read from a screenshot of their team), used when there is no team ID. Add the club to disambiguate, e.g. 'Palmer CHE'.",
          "title": "Players"
        },
        "captain": {
          "anyOf": [
            {
              "maxLength": 60,
              "minLength": 1,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Captain's name, if known",
          "title": "Captain"
        }
      },
      "type": "object",
      "title": "rate_my_teamArguments"
    }
  },
  {
    "name": "get_my_team",
    "title": "Show my FPL team",
    "description": "Use this for start, bench and captain questions about an FPL manager's own squad: each player's FPL Copilot expected points for the next gameweek with fixtures, and the best XI and captain. It shows the squad and does not score it. Needs their team ID or FPL link, or player names from a screenshot.",
    "inputSchema": {
      "properties": {
        "team_id": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 200,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "The manager's FPL team ID (entry ID), or any FPL link containing /entry/<id>/. Leave empty if unknown.",
          "title": "Team Id"
        },
        "players": {
          "anyOf": [
            {
              "items": {
                "maxLength": 60,
                "minLength": 1,
                "type": "string"
              },
              "maxItems": 20,
              "type": "array"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "11-15 FPL player names (e.g. read from a screenshot of their team), used when there is no team ID. Add the club to disambiguate, e.g. 'Palmer CHE'.",
          "title": "Players"
        }
      },
      "type": "object",
      "title": "get_my_teamArguments"
    }
  },
  {
    "name": "get_captain_picks",
    "title": "FPL captain picks",
    "description": "Use this when someone asks who to captain (or Triple Captain) in Fantasy Premier League (fantasy football) this gameweek. Call it even without their team: it then lists the best captain options in the game. With a team ID (or their team from an earlier chat) it ranks their own players; scope \"all\" ranks the game.",
    "inputSchema": {
      "properties": {
        "team_id": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 200,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "The manager's FPL team ID (entry ID), or any FPL link containing /entry/<id>/. Leave empty if unknown.",
          "title": "Team Id"
        },
        "scope": {
          "anyOf": [
            {
              "maxLength": 24,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "all: the best captains in the game, for general asks; squad: from the user's own team",
          "title": "Scope"
        }
      },
      "type": "object",
      "title": "get_captain_picksArguments"
    }
  },
  {
    "name": "find_players",
    "title": "Find FPL players by expected points",
    "description": "Use this to find the best Fantasy Premier League (fantasy football) players to pick or buy, by FPL Copilot expected points (xPts, also called predicted or projected points), filtered by position, price, club or ownership, and sorted by points, value per £m, or as low-owned differentials. Classic FPL, not FPL Draft.",
    "inputSchema": {
      "properties": {
        "position": {
          "anyOf": [
            {
              "maxLength": 24,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Position: GK, DEF, MID or FWD",
          "title": "Position"
        },
        "max_price": {
          "anyOf": [
            {
              "type": "number"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Max price in £m, e.g. 8.0",
          "title": "Max Price"
        },
        "min_price": {
          "anyOf": [
            {
              "type": "number"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Min price in £m",
          "title": "Min Price"
        },
        "team": {
          "anyOf": [
            {
              "maxLength": 30,
              "minLength": 1,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Club, e.g. ARS or Arsenal",
          "title": "Team"
        },
        "max_ownership": {
          "anyOf": [
            {
              "type": "number"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Max ownership %, e.g. 10 for differentials",
          "title": "Max Ownership"
        },
        "sort": {
          "default": "xpts",
          "description": "xpts (default), value (xPts per £m) or differential (low-owned)",
          "maxLength": 24,
          "title": "Sort",
          "type": "string"
        },
        "horizon": {
          "default": 5,
          "description": "How many gameweeks ahead to count (1-8).",
          "title": "Horizon",
          "type": "integer"
        },
        "limit": {
          "default": 10,
          "description": "How many players (1-15)",
          "title": "Limit",
          "type": "integer"
        }
      },
      "type": "object",
      "title": "find_playersArguments"
    }
  },
  {
    "name": "get_player",
    "title": "FPL player card",
    "description": "Use this for one to five FPL players, e.g. whether to buy, sell or start them: expected points for each coming gameweek with fixtures, injury news, price and price-change progress, ownership, xG/xA and his chance of being the main penalty taker.",
    "inputSchema": {
      "properties": {
        "names": {
          "description": "1-5 player names, e.g. ['Haaland']",
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "type": "string"
          },
          "maxItems": 15,
          "title": "Names",
          "type": "array"
        },
        "horizon": {
          "default": 5,
          "description": "How many gameweeks ahead to count (1-8).",
          "title": "Horizon",
          "type": "integer"
        }
      },
      "required": [
        "names"
      ],
      "type": "object",
      "title": "get_playerArguments"
    }
  },
  {
    "name": "compare_players",
    "title": "Compare FPL players",
    "description": "Use this when choosing between two or three FPL players (e.g. 'Saka or Palmer?', one transfer for another, or whether a -4 hit is worth it): expected points over the coming gameweeks, form, price and ownership side by side.",
    "inputSchema": {
      "properties": {
        "names": {
          "description": "2-3 player names",
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "type": "string"
          },
          "maxItems": 10,
          "title": "Names",
          "type": "array"
        },
        "horizon": {
          "default": 5,
          "description": "How many gameweeks ahead to count (1-8).",
          "title": "Horizon",
          "type": "integer"
        }
      },
      "required": [
        "names"
      ],
      "type": "object",
      "title": "compare_playersArguments"
    }
  },
  {
    "name": "get_fixture_ticker",
    "title": "FPL fixture difficulty",
    "description": "Use this for Fantasy Premier League fixture difficulty (FDR) and which teams have the easiest or hardest fixtures: each club's coming fixtures and their average difficulty, easiest runs first.",
    "inputSchema": {
      "properties": {
        "teams": {
          "anyOf": [
            {
              "items": {
                "maxLength": 30,
                "minLength": 1,
                "type": "string"
              },
              "maxItems": 40,
              "type": "array"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Clubs to include (default: all 20)",
          "title": "Teams"
        },
        "gw_from": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 12,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "First gameweek. Leave empty for the next gameweek; set only if the user names one",
          "title": "Gw From"
        },
        "gw_to": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 12,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Last gameweek. Leave empty for a 6-gameweek view (max 8 ahead)",
          "title": "Gw To"
        }
      },
      "type": "object",
      "title": "get_fixture_tickerArguments"
    }
  },
  {
    "name": "get_price_changes",
    "title": "FPL price changes",
    "description": "Use this for FPL price rises and falls: players likely to change price tonight, or changes already made this gameweek.",
    "inputSchema": {
      "properties": {
        "view": {
          "default": "tonight",
          "description": "tonight (default): likely changes tonight; recent: changes made this gameweek",
          "maxLength": 24,
          "title": "View",
          "type": "string"
        },
        "names": {
          "anyOf": [
            {
              "items": {
                "maxLength": 60,
                "minLength": 1,
                "type": "string"
              },
              "maxItems": 20,
              "type": "array"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Specific players to check",
          "title": "Names"
        }
      },
      "type": "object",
      "title": "get_price_changesArguments"
    }
  },
  {
    "name": "get_penalty_takers",
    "title": "FPL penalty takers",
    "description": "Use this to find who takes penalties, corners and free kicks for Premier League clubs in FPL, with each penalty taker's chance of being his club's main taker.",
    "inputSchema": {
      "properties": {
        "teams": {
          "anyOf": [
            {
              "items": {
                "maxLength": 30,
                "minLength": 1,
                "type": "string"
              },
              "maxItems": 40,
              "type": "array"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Clubs, e.g. ['BHA'] (default: all 20)",
          "title": "Teams"
        }
      },
      "type": "object",
      "title": "get_penalty_takersArguments"
    }
  },
  {
    "name": "get_best_chip_squad",
    "title": "Best FPL Wildcard or Free Hit team",
    "description": "Use this when someone wants the best FPL Wildcard or Free Hit squad for any gameweek, or the best FPL team right now, built by FPL Copilot's optimiser within £100m and FPL squad rules. Not for a Bench Boost team or when to play a chip: the result links FPL Copilot's Chip Strategies for that.",
    "inputSchema": {
      "properties": {
        "chip": {
          "default": "wildcard",
          "description": "wildcard or free_hit (bench_boost and triple_captain, played on the manager's own team, return where to plan them)",
          "maxLength": 24,
          "title": "Chip",
          "type": "string"
        },
        "gw": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 12,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Gameweek (default: next)",
          "title": "Gw"
        }
      },
      "type": "object",
      "title": "get_best_chip_squadArguments"
    }
  },
  {
    "name": "get_mini_league",
    "title": "FPL mini-league standings",
    "description": "Use this for an FPL mini-league or a manager's rivals in it: standings, the gap to the leader, and rivals' captains and differential picks. Without a league ID it lists the manager's leagues to choose from.",
    "inputSchema": {
      "properties": {
        "team_id": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 200,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "The manager's FPL team ID (entry ID), or any FPL link containing /entry/<id>/. Leave empty if unknown.",
          "title": "Team Id"
        },
        "league_id": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 200,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Mini-league ID, or the FPL league standings link. Leave empty to list the manager's leagues.",
          "title": "League Id"
        }
      },
      "type": "object",
      "title": "get_mini_leagueArguments"
    }
  },
  {
    "name": "get_mini_league_odds",
    "title": "FPL mini-league win chances",
    "description": "Use this when an FPL manager asks their chances (or odds) of winning their mini-league: each manager's win and top-3 probability from 5,000 simulations of the rest of the season.",
    "inputSchema": {
      "properties": {
        "league_id": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 200,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Mini-league ID, or the FPL league standings link. Leave empty to list the manager's leagues.",
          "title": "League Id"
        },
        "team_id": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 200,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "The manager's FPL team ID (entry ID), or any FPL link containing /entry/<id>/. Leave empty if unknown.",
          "title": "Team Id"
        }
      },
      "type": "object",
      "title": "get_mini_league_oddsArguments"
    }
  },
  {
    "name": "get_gameweek_review",
    "title": "FPL gameweek review",
    "description": "Use this to review an FPL manager's gameweek: points vs the average, captain result, bench points and transfers, plus how lucky their season has been against FPL Copilot's expected points.",
    "inputSchema": {
      "properties": {
        "team_id": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 200,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "The manager's FPL team ID (entry ID), or any FPL link containing /entry/<id>/. Leave empty if unknown.",
          "title": "Team Id"
        },
        "gw": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 12,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Gameweek (default: the last finished)",
          "title": "Gw"
        }
      },
      "type": "object",
      "title": "get_gameweek_reviewArguments"
    }
  },
  {
    "name": "get_deadline",
    "title": "FPL deadline",
    "description": "Use this for the next Fantasy Premier League deadline time and gameweek.",
    "inputSchema": {
      "properties": {},
      "type": "object",
      "title": "get_deadlineArguments"
    }
  },
  {
    "name": "get_predicted_lineups",
    "title": "FPL predicted lineups",
    "description": "Use this for predicted Premier League starting XIs and team news for the next FPL gameweek (who starts, who is injured or rotated), from FPL Copilot's expected minutes.",
    "inputSchema": {
      "properties": {
        "teams": {
          "anyOf": [
            {
              "items": {
                "maxLength": 30,
                "minLength": 1,
                "type": "string"
              },
              "maxItems": 40,
              "type": "array"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Clubs, e.g. ['ARS', 'Chelsea'] (default: all 20)",
          "title": "Teams"
        }
      },
      "type": "object",
      "title": "get_predicted_lineupsArguments"
    }
  },
  {
    "name": "search_guides",
    "title": "Search FPL Copilot guides",
    "description": "Use this for Fantasy Premier League rules and how-to questions (scoring, free transfers, chips and when to play them, DefCon, FDR) and FPL Copilot's guides: gameweek tips, chip guides, penalty takers, fixtures. FPL's rules change each season (free transfers now roll over up to 5), so use these, not memory.",
    "inputSchema": {
      "properties": {
        "query": {
          "anyOf": [
            {
              "maxLength": 100,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What to look for, e.g. 'bench boost' or 'GW7 tips'",
          "title": "Query"
        },
        "gw": {
          "anyOf": [
            {
              "type": "integer"
            },
            {
              "maxLength": 12,
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Prefer guides for this gameweek",
          "title": "Gw"
        }
      },
      "type": "object",
      "title": "search_guidesArguments"
    }
  },
  {
    "name": "read_guide",
    "title": "Read an FPL Copilot guide",
    "description": "Use this to read one FPL Copilot Fantasy Premier League guide in full, by its slug or its fplcopilot.com/blog/ link.",
    "inputSchema": {
      "properties": {
        "slug": {
          "description": "The guide's slug, or its fplcopilot.com/blog/ link",
          "maxLength": 200,
          "title": "Slug",
          "type": "string"
        }
      },
      "required": [
        "slug"
      ],
      "type": "object",
      "title": "read_guideArguments"
    }
  },
  {
    "name": "get_player_breakdown",
    "title": "Player card",
    "description": "App-only. The FPL Copilot card calls this when the user taps a player, to open that player's card: expected points by gameweek and by source (minutes, goals, assists, clean sheets, bonus), fixtures and news.",
    "inputSchema": {
      "properties": {
        "player_id": {
          "description": "The FPL player (element) id",
          "maximum": 5000,
          "minimum": 1,
          "title": "Player Id",
          "type": "integer"
        }
      },
      "required": [
        "player_id"
      ],
      "type": "object",
      "title": "get_player_breakdownArguments"
    }
  },
  {
    "name": "get_player_breakdowns",
    "title": "Player cards",
    "description": "App-only. The FPL Copilot card calls this as it opens, to load the player cards of the players it shows, so a tap opens one at once.",
    "inputSchema": {
      "properties": {
        "player_ids": {
          "description": "FPL player (element) ids",
          "items": {
            "maximum": 5000,
            "minimum": 1,
            "type": "integer"
          },
          "maxItems": 45,
          "minItems": 1,
          "title": "Player Ids",
          "type": "array"
        }
      },
      "required": [
        "player_ids"
      ],
      "type": "object",
      "title": "get_player_breakdownsArguments"
    }
  },
  {
    "name": "get_manager_squad",
    "title": "Rival squad",
    "description": "App-only. The mini-league card calls this when the user taps a rival, to show that manager's squad on a pitch.",
    "inputSchema": {
      "properties": {
        "entry_id": {
          "description": "The rival's FPL team (entry) id",
          "maximum": 99999999,
          "minimum": 1,
          "title": "Entry Id",
          "type": "integer"
        },
        "gw": {
          "anyOf": [
            {
              "maximum": 38,
              "minimum": 1,
              "type": "integer"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "A played gameweek (default: the last)",
          "title": "Gw"
        }
      },
      "required": [
        "entry_id"
      ],
      "type": "object",
      "title": "get_manager_squadArguments"
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

/** Spec hardening: drop flow-shaped keys a kept tool does not declare. */
function stripFlowKeys(name: string, args: ToolArgs): ToolArgs {
  const tool = TOOL_DEFS.find((t) => t.name === name);
  const props = ((tool?.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties) ?? {};
  const out: ToolArgs = { ...args };
  for (const k of ["answers", "consent", "confirmation", "confirmation_token", "answer", "token"]) {
    if (!(k in props)) delete out[k];
  }
  return out;
}

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `pitchpilot error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class PitchpilotClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).PITCHPILOT_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "pitchpilot", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: stripFlowKeys(name, args ?? {}) },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): PitchpilotClient {
  return new PitchpilotClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new PitchpilotClient(deps).callTool(name, args);
}
