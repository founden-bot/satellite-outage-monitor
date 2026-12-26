#!/usr/bin/env node
/**
 * Satellite Outage Monitor CLI
 * Polls Starport's independent IODA + RIPE Atlas satellite network status API
 * (https://starport.im/api/services/status) and optionally posts alerts to a
 * Slack, Discord, or Microsoft Teams webhook.
 *
 * Usage:
 *   node bin/check-status.mjs
 *   node bin/check-status.mjs --service starlink,viasat,oneweb --json
 *   node bin/check-status.mjs --service starlink,viasat --webhook "$WEBHOOK_URL"
 *
 * Exit codes:
 *   0 = all checked services operational (or unknown when --strict is not set)
 *   2 = one or more checked services degraded or in outage
 *   1 = network or API error
 */

const API_URL = process.env.STARPORT_STATUS_API || "https://starport.im/api/services/status";
const args = process.argv.slice(2);

function argValue(flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : null;
}

const filterRaw = argValue("--service") || argValue("-s") || "";
const filterIds = filterRaw ? new Set(filterRaw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)) : null;
const webhookUrl = argValue("--webhook") || process.env.ALERT_WEBHOOK_URL || null;
const asJson = args.includes("--json");
const strict = args.includes("--strict");
const measuredOnly = !args.includes("--all");

async function main() {
  const res = await fetch(API_URL, {
    headers: { "user-agent": "satellite-outage-monitor/1.0 (+https://starport.im/status)" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.error(`Error: ${API_URL} returned HTTP ${res.status}`);
    process.exit(1);
  }
  const payload = await res.json();
  const allServices = Array.isArray(payload.services) ? payload.services : [];
  const selected = allServices.filter((s) => {
    if (filterIds) return filterIds.has(String(s.serviceId || "").toLowerCase());
    return measuredOnly ? Boolean(s.measured) : true;
  });

  const incidents = selected.filter((s) => s.state === "outage" || s.state === "degraded");
  const unknown = strict ? selected.filter((s) => s.state === "unknown") : [];

  if (asJson) {
    console.log(JSON.stringify({
      checkedAt: new Date().toISOString(),
      source: API_URL,
      totalChecked: selected.length,
      incidents: incidents.length,
      services: selected.map((s) => ({
        serviceId: s.serviceId,
        state: s.state,
        uptime90dPct: s.outages?.uptimePct ?? null,
        outages90d: s.outages?.count ?? null,
        latencyMedianMs: s.latency?.medianMs ?? null,
        latencyP90Ms: s.latency?.p90Ms ?? null,
        bgpRatio: s.bgp?.ratio ?? null,
        note: s.stateNote || "",
        statusUrl: `https://starport.im/status/${s.serviceId}`,
        alternativesUrl: `https://starport.im/alternatives/${s.serviceId}`,
      })),
    }, null, 2));
  } else {
    console.log(`Satellite Network Status (independent IODA + RIPE Atlas telemetry via Starport)`);
    console.log(`Checked: ${new Date().toISOString()} | Networks: ${selected.length}`);
    console.log("");
    for (const s of selected) {
      const badge = s.state === "operational" ? "OK      " : s.state === "degraded" ? "DEGRADED" : s.state === "outage" ? "OUTAGE  " : "UNKNOWN ";
      const up = s.outages?.uptimePct != null ? `${s.outages.uptimePct.toFixed(2)}% (90d)` : "n/a";
      const lat = s.latency?.medianMs != null ? `${s.latency.medianMs}ms med / ${s.latency.p90Ms}ms p90` : "no probe latency";
      console.log(`[${badge}] ${String(s.serviceId).padEnd(14)} | uptime: ${up.padEnd(14)} | ${lat}`);
      if (s.state !== "operational" && s.stateNote) {
        console.log(`           Note: ${s.stateNote}`);
        console.log(`           Proof & backup options: https://starport.im/status/${s.serviceId}`);
      }
    }
    console.log("");
    console.log("Live status & failover guides: https://starport.im/status");
    console.log("Hosted 5-minute Slack/Teams/Discord alerts: https://starport.im/pro");
  }

  if (webhookUrl && incidents.length > 0) {
    const lines = incidents.map(
      (s) => `- ${s.serviceId.toUpperCase()}: ${s.state} (90d uptime: ${s.outages?.uptimePct ?? "n/a"}%). ${s.stateNote || ""} Live proof: https://starport.im/status/${s.serviceId}`,
    );
    const text = `Satellite outage alert (${incidents.length} network${incidents.length === 1 ? "" : "s"} affected):\n${lines.join("\n")}\nFailover guides: https://starport.im/alternatives/starlink`;
    const body = webhookUrl.includes("discord.com/api/webhooks")
      ? { content: text }
      : { text };
    const hookRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (!hookRes.ok) {
      console.error(`Webhook delivery failed: HTTP ${hookRes.status}`);
    }
  }

  if (incidents.length > 0 || unknown.length > 0) {
    process.exit(2);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
