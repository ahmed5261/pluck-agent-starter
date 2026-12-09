# pluck-agent-starter

> Built as an open-source example for a Pluck Taskmarket bounty. This is a paid bounty: Pluck, the company this repo covers, pays the repository author if this entry wins.

A small, dependency-free Node script that calls [Pluck](https://plucklive.com)'s agent-facing interface: the free `/api/v1/*` preview mirrors, the free hook scorer, the MCP server, and the live x402 payment challenge. Agent docs: [plucklive.com/agents](https://plucklive.com/agents).

## Run it

Needs Node 18 or newer. No install step.

```
node pluck.mjs                                  # defaults to https://plucklive.com/for/skincare
node pluck.mjs https://example.com/some-page    # any public URL
```

The URL you pass is sent to plucklive.com.

The free `/api/v1` mirrors are capped at 5 calls per day (Pluck's own message). The script uses 3 per run, so a second run on the same day may fail. Failures are kept in the output with their status or error instead of crashing the script.

It prints one JSON document with:

| Key | Call | Cost |
| --- | --- | --- |
| `urlMarkdown` | `GET /api/v1/url-markdown?url=...` | free preview, 5 calls/day cap |
| `shopifyExtract` | `GET /api/v1/shopify-extract?url=...` | free preview, 5 calls/day cap |
| `seoMetaAudit` | `GET /api/v1/seo-meta-audit?url=...` | free preview, 5 calls/day cap |
| `scoreHook` | `POST /api/tools/score-hook` | free |
| `mcp` | MCP `initialize` + `tools/list` on `https://plucklive.com/api/mcp` | free |
| `x402Challenge` | `GET /api/x402/email-verify?email=dev%40example.com` | returns HTTP 402; the script reads the invoice and does not pay |

The 402 response from `email-verify` advertises USDC on Base (`eip155:8453`) under x402 v2. I did not check the other paid routes and did not send a payment, so settlement is untested.

## Use the MCP server in Claude Code

```
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

Its server card (`/.well-known/mcp/server-card.json`) names the server `com.plucklive/pluck`; stateless, no authentication. I did not test this install command. The script only lists the tools (16 at the time of writing) and does not call any.

## Sample output

`samples/sample-output.json` is the unedited output of one run of `node pluck.mjs` against plucklive.com; its own `ranAt` value is `2026-12-09T08:13:19.009Z`. Short excerpt (it omits `shopifyExtract`):

```json
{ "mcp": { "server": { "name": "pluck-mcp", "version": "1.2.0" }, "toolCount": 16 },
  "scoreHook": { "status": 200, "body": { "score": 1.87, "verdict": "strong" } },
  "x402Challenge": { "status": 402 } }
```

## Limitations

- The `/api/v1/*` mirrors are not listed in `openapi.json`; I found them by trying the path.
- I did not compare the free mirrors with the paid routes, because I did not pay for any call. Differences, if any, are unknown.
- `shopify-extract` was unstable on the default target. On 9 December 2026 it returned `priceUsd` 29 in one call and `priceUsd` 0 in another for https://plucklive.com/for/skincare, a marketing page, not a product page. Don't rely on its price.

## License

MIT. See [LICENSE](LICENSE).
