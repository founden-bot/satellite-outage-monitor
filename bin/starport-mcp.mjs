#!/usr/bin/env node
/**
 * Starport Satellite Outage, SLA & Coverage MCP Server (stdio JSON-RPC 2.0 bridge).
 *
 * Zero-dependency Model Context Protocol server over stdio that forwards MCP tool
 * discovery and calls to Starport's live remote MCP endpoint (https://starport.im/api/mcp).
 *
 * Works with Claude Desktop, Cursor, Windsurf, VS Code, Glama, and any MCP client.
 * License: MIT
 */
import readline from "node:readline";

const ENDPOINT = (process.env.STARPORT_MCP_URL || "https://starport.im/api/mcp").trim();
const SERVER_INFO = {
  name: "starport-satellite-outage-monitor",
  version: "1.1.0",
};
const PROTOCOL_VERSION = "2024-11-05";

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function forwardRemote(method, params, id) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "accept": "application/json",
      "user-agent": `${SERVER_INFO.name}/${SERVER_INFO.version}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: id ?? 1,
      method,
      params: params ?? {},
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`Upstream Starport MCP HTTP ${res.status}`);
  }
  const json = await res.json();
  if (json.error) {
    return { error: json.error };
  }
  return { result: json.result };
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== "object" || !msg.method) return;
  const { id, method, params } = msg;

  // Notifications carry no id and expect no response.
  if (id === undefined || id === null) return;

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion || PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }

    if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    if (method === "tools/list" || method === "tools/call") {
      const upstream = await forwardRemote(method, params, id);
      if (upstream.error) {
        send({ jsonrpc: "2.0", id, error: upstream.error });
      } else {
        send({ jsonrpc: "2.0", id, result: upstream.result });
      }
      return;
    }

    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      error: {
        code: -32603,
        message: err instanceof Error ? err.message : String(err),
      },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const msg = JSON.parse(trimmed);
    void handleMessage(msg);
  } catch {
    send({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error" },
    });
  }
});
