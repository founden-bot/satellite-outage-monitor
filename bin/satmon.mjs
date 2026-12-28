#!/usr/bin/env node
/**
 * satmon: zero-dependency Node 18+ CLI for Starport independent satellite telemetry.
 *
 * Commands:
 *   satmon status [service]                                    Live IODA/RIPE/NAVCEN status
 *   satmon sla <service> [--csv]                               90-day SLA proof & outage log
 *   satmon mission <norad> --lat <lat> --lon <lon> [--elev 10] [--band x] [--hours 72]
 *                                                              Live SGP4 GEO link budget, EO AOI overpasses, or LEO RF passes
 *
 * Docs & API: https://starport.im/data/api
 * License: MIT
 */

const BASE = (process.env.STARPORT_BASE_URL || "https://starport.im").replace(/\/+$/, "");

function argVal(args, flag, fallback = null) {
  const i = args.indexOf(flag);
  if (i >= 0 && i + 1 < args.length) return args[i + 1];
  return fallback;
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "satmon-cli/1.2.0" },
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}: ${text.slice(0, 200)}`);
  }
  return JSON.parse(text);
}

async function cmdStatus(args) {
  const svc = args[0] && !args[0].startsWith("-") ? args[0].toLowerCase() : null;
  const url = svc ? `${BASE}/api/services/status/${encodeURIComponent(svc)}` : `${BASE}/api/services/status`;
  const data = await fetchJson(url);
  if (args.includes("--json")) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  if (svc) {
    const h = data.health || data;
    console.log(`${svc.toUpperCase()} status: ${h.state || "unknown"} | 90d uptime: ${h.outages?.uptimePct ?? "n/a"}% | outages: ${h.outages?.count ?? "n/a"}`);
    console.log(`Live page: ${BASE}/status/${svc}`);
    console.log(`$19 Verified 90-Day SLA PDF + CSV: ${BASE}/status/${svc}?tab=sla#outage-workbench`);
    return;
  }
  const list = Array.isArray(data.services) ? data.services : Array.isArray(data) ? data : [];
  for (const s of list.slice(0, 20)) {
    console.log(`${String(s.id || s.serviceId || "").padEnd(14)} ${String(s.state || "").padEnd(10)} 90d=${s.uptime90 ?? "n/a"}%  outages=${s.outages90 ?? "n/a"}`);
  }
  console.log(`\nFull status board: ${BASE}/status`);
}

async function cmdSla(args) {
  const svc = (args[0] && !args[0].startsWith("-") ? args[0] : "starlink").toLowerCase();
  if (args.includes("--csv")) {
    const res = await fetch(`${BASE}/api/services/sla-report/${encodeURIComponent(svc)}?format=csv`, {
      headers: { "user-agent": "satmon-cli/1.2.0" },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    console.log(await res.text());
    return;
  }
  const data = await fetchJson(`${BASE}/api/services/sla-report/${encodeURIComponent(svc)}`);
  if (args.includes("--json")) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  const sum = data.summary || data;
  console.log(`90-Day SLA Proof (${svc}): state=${sum.state ?? "n/a"} | uptime=${sum.uptime_90d_pct ?? "n/a"}% | outages=${sum.counted_outages_90d ?? "n/a"} | downtime=${sum.downtime_minutes_90d ?? "n/a"} min`);
  console.log(`Full signed A4 PDF + raw 90-day CSV ($19 one-time): ${BASE}/status/${svc}?tab=sla#outage-workbench`);
  console.log(`Unlimited SLA PDFs & webhooks ($29/mo Commercial Pro): ${BASE}/pro?tier=commercial`);
}

async function cmdMission(args) {
  const norad = args[0] && !args[0].startsWith("-") ? args[0] : "37258";
  const lat = argVal(args, "--lat", "51.5074");
  const lon = argVal(args, "--lon", "-0.1278");
  const elev = argVal(args, "--elev", "10");
  const band = argVal(args, "--band", "x");
  const hours = argVal(args, "--hours", "72");
  const qs = new URLSearchParams({ norad, lat, lon, elev, band, hours }).toString();
  const data = await fetchJson(`${BASE}/api/satellites/mission-pack?${qs}`);
  if (args.includes("--json")) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  const sat = data.satellite || {};
  console.log(`${sat.name || norad} (NORAD ${sat.norad || norad}, ${sat.operator || "unknown"}, ${sat.mode || sat.orbit_class})`);
  if (data.geo_link_budget) {
    const g = data.geo_link_budget;
    console.log(`  GEO Azimuth: ${g.azimuthDeg.toFixed(1)} deg (${g.compass}) | Elevation: ${g.elevationDeg.toFixed(1)} deg | Slot: ${g.slotLabel}`);
    console.log(`  ITU LNB Skew: ${g.lnbSkewDirection} | Range: ${g.slantRangeKm.toFixed(0)} km | 1-hop RTT: ${g.singleHopRttMs.toFixed(1)} ms`);
    console.log(`  FSPL: C=${g.fsplC_dB.toFixed(1)} dB | Ku=${g.fsplKu_dB.toFixed(1)} dB | Ka=${g.fsplKa_dB.toFixed(1)} dB`);
  } else if (Array.isArray(data.passes_preview)) {
    console.log(`  Passes in next ${hours}h (min ${elev} deg): ${data.passes_found_in_window}`);
    for (const p of data.passes_preview) {
      const extra = p.max_doppler_khz !== undefined ? ` | Doppler +/-${p.max_doppler_khz} kHz` : ` | Off-nadir ${p.off_nadir_look_deg} deg (${p.illumination})`;
      console.log(`  - AOS ${p.aos_utc} -> MaxEl ${p.max_elevation_deg} deg (${p.duration_sec}s)${extra}`);
    }
  }
  if (data.paid_pack?.workbench_url) {
    console.log(`\nFull $15 Engineering Pack (PDF + 14-day/24h CSV + ICS + OMM): ${data.paid_pack.workbench_url}`);
  }
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "-h" || cmd === "--help") {
    console.log("Usage:");
    console.log("  satmon status [service] [--json]");
    console.log("  satmon sla <service> [--csv|--json]");
    console.log("  satmon mission <norad> --lat 51.5 --lon -0.12 [--elev 10] [--band x] [--hours 72] [--json]");
    process.exit(0);
  }
  if (cmd === "status") return cmdStatus(rest);
  if (cmd === "sla") return cmdSla(rest);
  if (cmd === "mission") return cmdMission(rest);
  throw new Error(`Unknown command: ${cmd}. Run 'satmon --help'.`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
