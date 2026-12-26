#!/usr/bin/env node
/**
 * Zero-dependency Prometheus exporter for independent satellite network health.
 * Polls https://starport.im/api/services/status and exposes /metrics on PORT (default 9418).
 */
import http from "node:http";

const PORT = Number(process.env.PORT || 9418);
const API_URL = process.env.STARPORT_STATUS_API || "https://starport.im/api/services/status";
const CACHE_MS = 60_000;

let cached = { at: 0, text: "" };

function stateToNum(state) {
  if (state === "operational") return 1;
  if (state === "degraded") return 0.5;
  if (state === "outage") return 0;
  return -1;
}

async function renderMetrics() {
  if (Date.now() - cached.at < CACHE_MS && cached.text) return cached.text;
  const res = await fetch(API_URL, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const services = (data.services || []).filter((s) => s.measured);
  const lines = [
    "# HELP satellite_network_state Independent network state from IODA/RIPE Atlas (1=operational, 0.5=degraded, 0=outage).",
    "# TYPE satellite_network_state gauge",
    "# HELP satellite_network_uptime_90d_pct Measured 90-day uptime percentage.",
    "# TYPE satellite_network_uptime_90d_pct gauge",
    "# HELP satellite_network_bgp_ratio Current routed address block ratio vs baseline.",
    "# TYPE satellite_network_bgp_ratio gauge",
    "# HELP satellite_network_latency_median_ms RIPE Atlas median latency in milliseconds.",
    "# TYPE satellite_network_latency_median_ms gauge",
  ];
  for (const s of services) {
    const id = String(s.serviceId || "").replace(/[^a-z0-9_-]/gi, "");
    lines.push(`satellite_network_state{service="${id}"} ${stateToNum(s.state)}`);
    if (s.outages?.uptimePct != null) {
      lines.push(`satellite_network_uptime_90d_pct{service="${id}"} ${Number(s.outages.uptimePct)}`);
    }
    if (s.bgp?.ratio != null) {
      lines.push(`satellite_network_bgp_ratio{service="${id}"} ${Number(s.bgp.ratio)}`);
    }
    if (s.latency?.medianMs != null) {
      lines.push(`satellite_network_latency_median_ms{service="${id}"} ${Number(s.latency.medianMs)}`);
    }
  }
  const text = `${lines.join("\n")}\n`;
  cached = { at: Date.now(), text };
  return text;
}

http.createServer(async (req, res) => {
  if (req.url === "/metrics") {
    try {
      const body = await renderMetrics();
      res.writeHead(200, { "content-type": "text/plain; version=0.0.4; charset=utf-8" });
      res.end(body);
    } catch (e) {
      res.writeHead(502, { "content-type": "text/plain" });
      res.end(`upstream error: ${e instanceof Error ? e.message : String(e)}\n`);
    }
    return;
  }
  res.writeHead(200, { "content-type": "text/plain" });
  res.end("Starport Satellite Outage Prometheus Exporter\nMetrics: /metrics\nLive dashboard: https://starport.im/status\n");
}).listen(PORT, () => {
  console.log(`Prometheus exporter listening on http://127.0.0.1:${PORT}/metrics`);
});
