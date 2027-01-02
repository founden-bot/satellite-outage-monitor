# Satellite Outage Monitor & SGP4 Mission Toolkit (Starport)

[![Starport MCP server](https://glama.ai/mcp/servers/founden-bot/satellite-outage-monitor/badges/score.svg)](https://glama.ai/mcp/servers/founden-bot/satellite-outage-monitor)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-founden-bot-satellite-outage-monitor-68318d25/badge.svg)](https://www.tensorblock.co/mcp/servers/github-founden-bot-satellite-outage-monitor-68318d25)


Independent, zero-dependency CLI (`satmon`), Python 3 telemetry examples, GitHub Action, Prometheus exporter, Home Assistant sensor, and Model Context Protocol (MCP) server for satellite network outage monitoring, 90-day SLA verification, SGP4 GEO dish link budgets, Earth Observation AOI overpass planning, and LEO RF Doppler passes powered by [Starport](https://starport.im/data/api).

Instead of relying on vendor status pages, Starport measures each satellite operator's autonomous systems independently every 5 minutes using **Georgia Tech IODA** (BGP routing + active `/24` probing) and **RIPE Atlas** (latency probes), plus **US Coast Guard NAVCEN** for GPS and daily **CelesTrak active OMM orbital elements** for SGP4 propagation.

## Starlink outage check in Grafana

[Download the dashboard and setup guide](./integrations/starlink-dish-network.md) to compare your terminal's packet loss, restarts and obstructions with independent network readings on one UTC timeline. [Check current Starlink status](https://starport.im/status/starlink?utm_source=github&utm_medium=integration&utm_campaign=dish-check) without installing anything.

## Glama MCP Server Directory

Try this MCP server online before installing on [Glama](https://glama.ai/mcp/servers/founden-bot/satellite-outage-monitor):

- Browse all 9 live tools and inspect the server quality score on [Glama](https://glama.ai/mcp/servers/founden-bot/satellite-outage-monitor).
- Test tool calls interactively in your browser using [Glama MCP Inspector](https://glama.ai/mcp/inspector).

## Engineering Deliverables & Hosted Plans

- **Satellite Mission, Link & Overpass Technical Pack ($15 one-time, instant download):** Pure SGP4 + WGS84 + ITU GEO dish pointing (azimuth, elevation, ITU LNB skew, single/double-hop RTT, C/Ku/Ka FSPL, 24h drift), all-weather daytime/nighttime EO AOI overpasses with off-nadir look angles, and LEO RF Doppler passes as a branded A4 PDF + 14-day/24h CSV + `.ics` + raw OMM JSON -> [Open Mission Workbench](https://starport.im/satellite/37258#mission-pack)
- **Verified 90-Day Satellite SLA & Outage Certificate ($19 one-time):** Signed A4 PDF certificate + complete raw 90-day outage CSV for Starlink, OneWeb, Viasat, Iridium, HughesNet, Amazon Leo, or GPS with Stripe VAT/EIN invoicing -> [Generate SLA Certificate](https://starport.im/status/starlink?tab=sla#outage-workbench)
- **Full Active Satellite Catalog CSV Bundle ($49 one-time):** Every active satellite in orbit (CelesTrak + GCAT operator, user, purpose, orbit), operator fleet rollups, and sourced outage ledger -> [Download Dataset](https://starport.im/data/satellite-dataset)
- **Starport Commercial Data Pro ($29/mo or $249/yr):** Hosted 5-minute Slack, Teams, and Discord outage webhooks, unlimited 90-day SLA certificates, daily full-catalog CSV exports, and commercial internal API rights -> [Compare Plans](https://starport.im/pro?tier=commercial)

---

## 1. Zero-Dependency CLI (`satmon`, Node 18+)

```bash
git clone https://github.com/founden-bot/satellite-outage-monitor.git
cd satellite-outage-monitor

# Live independent status across Starlink, Viasat, OneWeb, HughesNet, Iridium & GPS
node ./bin/satmon.mjs status
node ./bin/satmon.mjs status starlink

# 90-day independent SLA proof summary or raw sample CSV
node ./bin/satmon.mjs sla starlink
node ./bin/satmon.mjs sla gps --csv

# Live SGP4 GEO dish pointing, ITU LNB skew, RTT & C/Ku/Ka FSPL (EUTELSAT KA-SAT 9A)
node ./bin/satmon.mjs mission 37258 --lat 51.5074 --lon -0.1278

# All-weather daytime/nighttime EO AOI overpasses & off-nadir look angles (Sentinel-2A)
node ./bin/satmon.mjs mission 40697 --lat 51.5074 --lon -0.1278 --elev 10 --hours 72

# LEO RF radio-horizon acquisition windows & Doppler shift (ISS VHF)
node ./bin/satmon.mjs mission 25544 --lat 51.5074 --lon -0.1278 --band vhf
```

---

## 2. Python 3 Telemetry & EO Overpass Example (Zero Dependencies)

```bash
python3 ./examples/eo_overpass_and_link_budget.py
```

Calls Starport's public JSON endpoints (`/api/satellites/mission-pack` and `/api/services/sla-report/starlink`) using only Python's standard library (`urllib.request` + `json`). Full OpenAPI 3.1 spec: [`https://starport.im/openapi.json`](https://starport.im/openapi.json).

---

## 3. Model Context Protocol (MCP) Server (Remote HTTP or Local stdio)

Connect Claude Desktop, Cursor, Windsurf, VS Code, or any MCP client directly to Starport's unauthenticated Streamable HTTP endpoint (`https://starport.im/api/mcp`) or run the local stdio bridge (`node ./bin/starport-mcp.mjs`):

```json
{
  "mcpServers": {
    "starport": {
      "type": "http",
      "url": "https://starport.im/api/mcp"
    }
  }
}
```

### Live MCP Tools (9)

1. `satellite_mission_link_budget` - Live SGP4 GEO dish pointing/skew/FSPL, EO AOI overpasses with off-nadir angles, and LEO RF Doppler passes for any active NORAD ID
2. `satellite_sla_report` - 90-day independent uptime %, outage count, downtime minutes, latency, and $19 SLA PDF checkout link
3. `satellite_network_status` - Real-time independent status across Starlink, OneWeb, Viasat, Iridium, HughesNet, Amazon Leo, and GPS
4. `satellite_backup_plan` - Jurisdiction-independent multi-orbit failover plans for maritime, aviation, rural business, home, IoT, or messaging
5. `space_costs` - 2027 commercial satellite imagery pricing (UP42, SkyFi, Umbra, Planet, Vantor), Starlink country totals, launch trips, and aerospace pay benchmarks
6. `next_rocket_launches` - Global orbital rocket launch schedule refreshed hourly
7. `plan_launch_viewing_trip` - Structured Q1 2027 launch viewing trip briefs (Cape Canaveral, Starbase, Vandenberg, Japan, Kourou)
8. `space_engineering_jobs` - Open aerospace, RF, GNC, propulsion, and satellite engineering roles read daily from employer ATS feeds
9. `recommend_stargazing_gear` - Optics, mount, and field-power matcher

---

## 4. Prometheus, GitHub Actions & Home Assistant Integrations

See [`integrations/`](./integrations) and [`bin/check-status.mjs`](./bin/check-status.mjs) for drop-in Prometheus exporters, GitHub Actions outage checks, and Home Assistant sensors.

## License

MIT. Telemetry and orbital element attribution: [starport.im/legal/data](https://starport.im/legal/data).
