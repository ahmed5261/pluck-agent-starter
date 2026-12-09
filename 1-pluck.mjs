// Pluck starter: calls the free /api/v1/* preview mirrors, the free hook scorer and the MCP server.
// Usage: node pluck.mjs [url]   (Node 18+, no dependencies)
// Note: the URL you pass is sent to plucklive.com. The script never pays.
const BASE = "https://plucklive.com";
const target = process.argv[2] || "https://plucklive.com/for/skincare";
const q = encodeURIComponent(target);

async function call(path, init = {}) {
  try {
    const res = await fetch(BASE + path, { ...init, signal: AbortSignal.timeout(15000) });
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = text.slice(0, 300); }
    return { status: res.status, body };
  } catch (err) {
    return { status: null, error: String(err) };
  }
}

async function mcp(id, method, params = {}) {
  const r = await call("/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  return r;
}

const out = { ranAt: new Date().toISOString(), target };
out.urlMarkdown = await call(`/api/v1/url-markdown?url=${q}`);
out.shopifyExtract = await call(`/api/v1/shopify-extract?url=${q}`);
out.seoMetaAudit = await call(`/api/v1/seo-meta-audit?url=${q}`);
out.scoreHook = await call("/api/tools/score-hook", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ hook: "I tested 3 serums for 30 days and this is the one" }),
});

const init = await mcp(1, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "pluck-starter", version: "1.0.0" } });
const list = await mcp(2, "tools/list");
const tools = list.body?.result?.tools;
out.mcp = {
  server: init.body?.result?.serverInfo,
  toolCount: tools?.length,
  tools: tools?.map((t) => t.name),
};
if (init.error || list.error || !tools) {
  out.mcp.error = init.error || list.error || `unexpected response (initialize ${init.status}, tools/list ${list.status})`;
}

// A paid route answers 402 with an invoice; this script only reads it.
const paid = await call("/api/x402/email-verify?email=dev%40example.com");
out.x402Challenge = paid.error
  ? { status: null, error: paid.error }
  : { status: paid.status, x402Version: paid.body?.x402Version, accepts: paid.body?.accepts };

console.log(JSON.stringify(out, null, 2));
