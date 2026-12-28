#!/usr/bin/env python3
"""
Zero-dependency Python 3 example for Starport's live satellite telemetry API:
  1. GEO dish pointing, ITU LNB polarization skew, RTT, and C/Ku/Ka FSPL (EUTELSAT KA-SAT 9A)
  2. All-weather Earth Observation AOI overpasses & off-nadir look angles (Sentinel-2A)
  3. 90-day independent satellite SLA outage summary (Starlink)

Docs & OpenAPI 3.1 spec: https://starport.im/data/api
"""
import json
import urllib.parse
import urllib.request

BASE = "https://starport.im"


def fetch_json(path: str) -> dict:
    req = urllib.request.Request(
        f"{BASE}{path}",
        headers={"Accept": "application/json", "User-Agent": "starport-python-example/1.2.0"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    lat, lon = 51.5074, -0.1278

    geo = fetch_json(f"/api/satellites/mission-pack?norad=37258&lat={lat}&lon={lon}")
    lb = geo["geo_link_budget"]
    print(f"[GEO] {geo['satellite']['name']} ({lb['slotLabel']}):")
    print(f"      Az={lb['azimuthDeg']:.1f} deg, El={lb['elevationDeg']:.1f} deg, Skew={lb['lnbSkewDirection']}")
    print(f"      RTT={lb['singleHopRttMs']:.1f} ms | FSPL C={lb['fsplC_dB']:.1f} dB, Ku={lb['fsplKu_dB']:.1f} dB, Ka={lb['fsplKa_dB']:.1f} dB")
    print(f"      Full $15 Engineering Pack: {geo['paid_pack']['workbench_url']}\n")

    eo = fetch_json(f"/api/satellites/mission-pack?norad=40697&lat={lat}&lon={lon}&elev=10&hours=72")
    print(f"[EO]  {eo['satellite']['name']} over ({lat}, {lon}): {eo['passes_found_in_window']} passes in 72h")
    for p in eo.get("passes_preview", []):
        print(f"      AOS {p['aos_utc']} | MaxEl={p['max_elevation_deg']} deg | Off-Nadir={p['off_nadir_look_deg']} deg | {p['illumination']}")
    print(f"      Full 14-day AOI Pack ($15): {eo['paid_pack']['workbench_url']}\n")

    sla = fetch_json("/api/services/sla-report/starlink")
    s = sla.get("summary", sla)
    print(f"[SLA] Starlink 90d uptime: {s.get('uptime_90d_pct')}% | outages: {s.get('counted_outages_90d')}")
    print(f"      Verified 90-day SLA PDF + CSV ($19): {BASE}/status/starlink?tab=sla#outage-workbench")


if __name__ == "__main__":
    main()
