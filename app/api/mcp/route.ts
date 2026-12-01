import { NextRequest, NextResponse } from "next/server";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { zodToJsonSchema } from "zod-to-json-schema";
import { MCP_INSTRUCTIUNI, TOOL_DEFINITIONS } from "@/lib/tools";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { baseUrl, oauthEnabled, verifyJwt } from "@/lib/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// MCP is public/anonymous — be more generous than chat because legit clients
// (Claude.ai connector) do `tools/list` + `tools/call` in bursts.
const MCP_LIMIT = 60;
const MCP_WINDOW_MS = 60_000;
// Limita de mai sus e pe cerere HTTP; un batch JSON-RPC fără plafon ocolea
// limita (mii de tools/call într-un singur POST). Plafonăm și corpul cererii.
const MAX_BATCH = 20;
const MAX_BODY_BYTES = 64 * 1024;

/**
 * MCP server stateless cu HTTP transport simplificat.
 *
 * Implementăm direct JSON-RPC peste POST fără SSE / sesiuni — fiecare request
 * este self-contained. Funcționează cu Claude.ai (MCP connector pe Pro/Team) și
 * cu orice client MCP care suportă HTTP streamable.
 */

function buildServer() {
  const server = new Server(
    { name: "salarizare-bugetari-ro", version: "1.0.0" },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOL_DEFINITIONS.map((t) => ({
      name: t.name,
      title: t.title,
      description: t.description,
      inputSchema: zodToJsonSchema(t.schema as any, { target: "openApi3" }) as any,
      annotations: { title: t.title, ...t.annotations },
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const def = TOOL_DEFINITIONS.find((t) => t.name === req.params.name);
    if (!def) {
      return {
        isError: true,
        content: [{ type: "text", text: `Unknown tool: ${req.params.name}` }],
      };
    }
    try {
      const parsed = def.schema.parse(req.params.arguments ?? {});
      const result = (def.handler as any)(parsed);
      return {
        content: [
          { type: "text", text: JSON.stringify(result, null, 2) },
        ],
      };
    } catch (err: any) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error: ${err?.message ?? String(err)}`,
          },
        ],
      };
    }
  });

  return server;
}

/**
 * Handler pentru JSON-RPC peste POST.
 * Acceptă o singură cerere (sau array de cereri) și răspunde sincron.
 */
async function handleRpc(body: any): Promise<any> {
  const server = buildServer();
  const requests = Array.isArray(body) ? body : [body];
  const responses: any[] = [];

  for (const req of requests) {
    try {
      // Validate request shape
      if (!req || typeof req !== "object" || req.jsonrpc !== "2.0" || !req.method) {
        responses.push({
          jsonrpc: "2.0",
          id: req?.id ?? null,
          error: { code: -32600, message: "Invalid Request" },
        });
        continue;
      }

      // Special-case `initialize`: respond with server capabilities
      if (req.method === "initialize") {
        responses.push({
          jsonrpc: "2.0",
          id: req.id,
          result: {
            protocolVersion: "2025-06-18",
            capabilities: { tools: {} },
            serverInfo: { name: "salarizare-bugetari-ro", title: "Salarizare bugetari", version: "1.0.0" },
            instructions: MCP_INSTRUCTIUNI,
          },
        });
        continue;
      }

      // Notifications (no id) — silently accepted
      if (req.method === "notifications/initialized" || !("id" in req)) {
        continue;
      }

      // Route via handlers we registered on the Server instance
      // We bypass Server's transport plumbing and call handlers directly
      const handlers = (server as any)._requestHandlers as Map<string, any>;
      const handler = handlers.get(req.method);
      if (!handler) {
        responses.push({
          jsonrpc: "2.0",
          id: req.id,
          error: { code: -32601, message: `Method not found: ${req.method}` },
        });
        continue;
      }
      const result = await handler({ method: req.method, params: req.params ?? {} });
      responses.push({ jsonrpc: "2.0", id: req.id, result });
    } catch (err: any) {
      responses.push({
        jsonrpc: "2.0",
        id: req?.id ?? null,
        error: { code: -32603, message: err?.message ?? "Internal error" },
      });
    }
  }

  return Array.isArray(body) ? responses : responses[0];
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`mcp:${ip}`, MCP_LIMIT, MCP_WINDOW_MS);
  if (!rl.ok) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32099,
          message: "Rate limit exceeded. Retry after a minute.",
        },
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)),
          "X-RateLimit-Limit": String(MCP_LIMIT),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  // Autentificare: serverul rămâne PUBLIC — cererile fără Authorization merg
  // anonim, exact ca înainte (tools/list, calculate_salary). Un token Bearer
  // trimis TREBUIE însă să fie valid: semnătură HMAC corectă, neexpirat,
  // typ="access". Înainte era acceptat orice șir. Token invalid → 401 cu
  // WWW-Authenticate (RFC 6750 / MCP authorization), iar clientul reface OAuth.
  // Cu OAuth dezactivat (fără secret) nu se poate verifica nimic, deci
  // antetul e ignorat — conectorii care au deja un token nu se strică.
  const auth = req.headers.get("authorization");
  const bearer = auth ? /^Bearer\s+(\S+)\s*$/i.exec(auth) : null;
  if (bearer && oauthEnabled()) {
    const payload = verifyJwt(bearer[1]);
    if (!payload || payload.typ !== "access") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32001, message: "Token invalid sau expirat." },
        },
        {
          status: 401,
          headers: {
            "WWW-Authenticate": `Bearer error="invalid_token", resource_metadata="${baseUrl(req)}/.well-known/oauth-protected-resource"`,
            "Cache-Control": "no-store",
          },
        }
      );
    }
  }

  const declarat = Number(req.headers.get("content-length") ?? "0");
  if (declarat > MAX_BODY_BYTES) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } },
      { status: 413 }
    );
  }

  let body: any;
  try {
    const text = await req.text();
    if (Buffer.byteLength(text) > MAX_BODY_BYTES) {
      return NextResponse.json(
        { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } },
        { status: 413 }
      );
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      },
      { status: 400 }
    );
  }
  if (Array.isArray(body) && (body.length === 0 || body.length > MAX_BATCH)) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: `Invalid Request: batch must have 1-${MAX_BATCH} entries` },
      },
      { status: 400 }
    );
  }
  const result = await handleRpc(body);
  // If it was only notifications, result is undefined — respond 204
  if (result === undefined) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "no-store",
      // No CORS on POST — MCP clients are server-side, browsers don't need this.
    },
  });
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`mcp-get:${ip}`, Math.floor(MCP_LIMIT / 2), MCP_WINDOW_MS);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "rate_limited" },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)),
        },
      }
    );
  }
  return NextResponse.json({
    name: "salarizare-bugetari-ro",
    version: "1.0.0",
    protocol: "Model Context Protocol",
    transport: "HTTP (JSON-RPC over POST)",
    documentation: `${baseUrl(req)}/mcp`,
    tools: TOOL_DEFINITIONS.map((t) => ({
      name: t.name,
      title: t.title,
      description: t.description,
      annotations: t.annotations,
    })),
    usage:
      "Send JSON-RPC requests via POST to this endpoint. Compatible with MCP clients (Claude.ai connector, mcp-cli, etc.)",
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
