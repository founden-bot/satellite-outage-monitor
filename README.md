# Satellite Outage Monitor (Starlink, Viasat, OneWeb, HughesNet, GPS)

Independent, zero-dependency CLI, GitHub Action, Prometheus exporter, Home Assistant sensor, and MCP config for monitoring satellite internet outages and GPS constellation status using [Starport](https://starport.im/status)'s public telemetry API (`https://starport.im/api/services/status`).

Instead of relying on vendor status pages, Starport measures each satellite operator's autonomous systems independently every 5 minutes using **Georgia Tech IODA** (BGP routing + active `/24` probing) and **RIPE Atlas** (latency probes), plus **US Coast Guard NAVCEN** for GPS.

## Live Network Telemetry Snapshot (26 Dec 2026)

| Network | Autonomous System | Independent Measurement | Live Status Page |
|---|---|---|---|
| **Starlink** | AS14593 | IODA BGP + active probing + RIPE Atlas (~46ms median / ~156ms p90) | [starport.im/status/starlink](https://starport.im/status/starlink) |
| **Viasat** | AS801 | IODA BGP + active probing (active IODA disruption flagged since 30 Nov 2026; 70.69% 90d uptime) | [starport.im/status/viasat](https://starport.im/status/viasat) |
| **HughesNet** | AS6621 / AS22351 | IODA BGP + active probing | [starport.im/status/hughesnet](https://starport.im/status/hughesnet) |
| **OneWeb** | AS800 | IODA BGP routing | [starport.im/status/oneweb](https://starport.im/status/oneweb) |
| **Amazon Leo** | AS16509 | IODA BGP routing | [starport.im/status/amazon-leo](https://starport.im/status/amazon-leo) |
| **Eutelsat GEO / SES / Kacific / Avanti** | Operator ASNs | IODA BGP + active probing | [starport.im/status](https://starport.im/status) |
| **GPS Constellation** | NAVCEN | US Coast Guard NANU health (32/32 satellites) + jamming advisories | [starport.im/status/gps](https://starport.im/status/gps) |

Need hosted 5-minute Slack, Microsoft Teams, or Discord outage alerts without running your own cron? See [Starport Commercial Pro ($29/mo)](https://starport.im/pro?tier=commercial). Need a one-time **Verified 90-Day Satellite SLA & Outage Certificate (PDF + CSV, $19)** for ISP billing-credit disputes or compliance logs? Generate one directly from [starport.im/status/starlink](https://starport.im/status/starlink?tab=sla#outage-workbench) or [starport.im/status/gps](https://starport.im/status/gps?tab=sla#outage-workbench).

---

## 1. CLI Quickstart (Node 18+, zero dependencies)

Check measured satellite networks from any terminal, cron job, Nagios, or Uptime Kuma check:

```bash
# Check all independently measured satellite networks
node bin/check-status.mjs

# Check specific networks (exits 2 if any are degraded or in outage)
node bin/check-status.mjs --service starlink,viasat,oneweb,hughesnet

# Output machine-readable JSON
node bin/check-status.mjs --service starlink,viasat --json

# Post automatically to a Slack, Discord, or Microsoft Teams webhook when an outage is detected
node bin/check-status.mjs --service starlink,viasat --webhook "$ALERT_WEBHOOK_URL"
```

### Exit Codes
- `0`: All checked networks are operational.
- `2`: One or more checked networks are `degraded` or in `outage`.
- `1`: API or network error.

---

## 2. GitHub Actions Scheduled Outage Watch

Copy [.github/workflows/satellite-watch.yml](.github/workflows/satellite-watch.yml) into your repository and set the `ALERT_WEBHOOK_URL` secret (Slack, Discord, or Teams) to check satellite status every 15 minutes.

---

## 3. Home Assistant REST Sensor

Add [integrations/home-assistant.yaml](integrations/home-assistant.yaml) to your Home Assistant `configuration.yaml` to create `sensor.starlink_independent_status`, `sensor.viasat_independent_status`, and `sensor.hughesnet_independent_status` with 90-day uptime, BGP ratio, and RIPE Atlas latency attributes. Combine with a local router ping sensor to tell the difference between a local dish/power issue and a network-wide satellite outage.

---

## 4. Prometheus Exporter (Grafana / Alertmanager)

Run the included zero-dependency exporter:

```bash
PORT=9418 node integrations/prometheus-exporter.mjs
# Scrapable at http://127.0.0.1:9418/metrics
```

Exposed gauges:
- `satellite_network_state{service="..."}` (`1` operational, `0.5` degraded, `0` outage)
- `satellite_network_uptime_90d_pct{service="..."}`
- `satellite_network_bgp_ratio{service="..."}`
- `satellite_network_latency_median_ms{service="..."}`

---

## 5. AI Agent MCP Server (Claude Desktop, Cursor, Windsurf)

Connect any Model Context Protocol client directly to Starport's live read-only MCP endpoint ([integrations/mcp.json](integrations/mcp.json)):

```json
{
  "mcpServers": {
    "starport": {
      "url": "https://starport.im/api/mcp"
    }
  }
}
```

---

## Failover & Backup Connectivity Reference

When a satellite link drops or loses grid power, monitoring is only half the stack. Starport maintains verified failover, backup hardware, and launch schedules alongside its live status feeds:

- **Live Outage Watch (all networks):** [starport.im/status](https://starport.im/status)
- **Starlink Outage & Failover Backups (dual-WAN 5G routers, eSIMs, wireless):** [starport.im/alternatives/starlink](https://starport.im/alternatives/starlink)
- **Running a Starlink Dish Through a Power Cut (battery & solar sizing):** [starport.im/starlink-power-outage](https://starport.im/starlink-power-outage)
- **Regional Restrictions & Cut-Off Ledger:** [starport.im/cut-off/starlink](https://starport.im/cut-off/starlink)
- **GPS Constellation Health & Jamming Watch:** [starport.im/status/gps](https://starport.im/status/gps)
- **Upcoming Orbital Launches & Viewing Guides:** [starport.im/launches/january-2027](https://starport.im/launches/january-2027)
- **Verified 90-Day SLA & Outage Certificate (PDF + CSV, $19):** [starport.im/status/starlink?tab=sla](https://starport.im/status/starlink?tab=sla#outage-workbench)
- **Hosted 5-Minute Team Alerts (Slack / Teams / Discord, $29/mo):** [starport.im/pro?tier=commercial](https://starport.im/pro?tier=commercial)

## License

MIT License. Built by [Starport](https://starport.im) (O-mega Enterprise, Inc.). Upstream measurement data: IODA (Georgia Tech), RIPE Atlas (RIPE NCC), US Coast Guard NAVCEN.

## Model Context Protocol (MCP) Server (v1.1.0)

`satellite-outage-monitor` includes a zero-dependency stdio MCP server (`bin/starport-mcp.mjs`) plus a `Dockerfile` that exposes all 8 live Starport MCP tools (`satellite_network_status`, `satellite_sla_report`, `satellite_backup_plan`, `next_rocket_launches`, `space_engineering_jobs`, `space_costs`, `recommend_stargazing_gear`, `plan_launch_viewing_trip`) to Claude Desktop, Cursor, Windsurf, VS Code, and Glama.

### Local stdio (Node.js >= 18)

```json
{
  "mcpServers": {
    "starport": {
      "command": "node",
      "args": ["/path/to/satellite-outage-monitor/bin/starport-mcp.mjs"]
    }
  }
}
```

### Docker

```bash
docker build -t starport-mcp .
docker run -i --rm starport-mcp
```

### Remote Streamable HTTP MCP endpoint

Connect directly without local installation: `https://starport.im/api/mcp`
