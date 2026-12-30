# Starlink outage check for dish and network

[Download dashboard JSON](https://raw.githubusercontent.com/founden-bot/satellite-outage-monitor/main/integrations/starlink-dish-network.json) · [Check Starlink now](https://starport.im/status/starlink?utm_source=github&utm_medium=integration&utm_campaign=dish-check)

When a remote site drops off a call, did the dish lose its view of the sky, restart, or drop packets at the same time as a wider network change?

This dashboard uses one UTC timeline. It shows dish ping loss, obstruction and uptime alongside independent Starlink network state, routed address blocks relative to baseline and the RIPE Atlas median latency. Select a Prometheus job and instance to isolate one terminal.

## Set up

1. Scrape [starlink_exporter](https://github.com/joshuasing/starlink_exporter) on a machine that can reach the dish.
2. Run the [network exporter](https://github.com/founden-bot/satellite-outage-monitor/blob/main/integrations/prometheus-exporter.mjs) with Node.js. Prometheus needs access to its /metrics endpoint at port 9418. Use a separate internet connection for this exporter where possible.
3. Import the dashboard and select the Prometheus data source that holds both jobs. The dashboard needs no other Grafana plugins.

Keep both exporters on a private network. The dashboard sends no terminal readings to Starport. The network exporter fetches a public provider feed. Check the [data usage terms](https://starport.im/data/api) for commercial monitoring.

## Read the results

A blank panel means the measurement is missing. Check scrape targets before inferring an outage. A failed telemetry read and a successful read showing packet loss are different observations. The network feed is cached, so check the measurement time on the status page if a fault is unfolding. A provider-wide reading cannot establish what happened at one site.

Starport maintains the network exporter and this dashboard. Network data comes from Georgia Tech IODA and RIPE Atlas. The local dish exporter is a separate project.

## Example Prometheus jobs

Append these jobs under your existing `scrape_configs`. The loopback addresses assume both exporters and Prometheus share a host. When using separate machines or containers, replace them with reachable private addresses. Run the network exporter from the repository root with `node integrations/prometheus-exporter.mjs`.

```yaml
scrape_configs:
  - job_name: starlink_dish
    scrape_interval: 15s
    static_configs:
      - targets: ["127.0.0.1:9451"]
  - job_name: satellite_network
    scrape_interval: 1m
    scrape_timeout: 20s
    static_configs:
      - targets: ["127.0.0.1:9418"]
```

In Grafana, use **Dashboards > New > Import**. Enter dashboard ID **26311** and choose **Load**, or select the downloaded JSON for offline import. Select the Prometheus source and choose **Import**. Confirm that these queries return data in Explore.

```promql
starlink_dish_pop_ping_drop_ratio
```

```promql
satellite_network_state{service="starlink"}
```

The network metric uses 1 for operational, 0.5 for degraded, 0 for an outage and -1 for unknown. If the dish's uptime resets when the ping loss starts, check the power log. A rise in obstruction at the same time is a reason to check the sky view. The two latency traces have different endpoints and should be compared by timing only.

## After an incident

Record the times, connection used, location and observed impact in your own log. [Compare your interval with the network record](https://starport.im/monitor?service=starlink&utm_source=github&utm_medium=integration&utm_campaign=dish-check#sla-certificate). The preview and sample are free. The optional **$19 PDF and CSV** cover the provider's last 90 days. They cannot establish an individual terminal outage or guarantee a credit.

If you also operate a separate geostationary backup, [check the Inmarsat 5-F1 angles from your site](https://starport.im/satellite/39476?utm_source=github&utm_medium=integration&utm_campaign=dish-check#mission-pack). The site calculation is free. The optional **$15 Mission Pack** includes a pointing report, drift table and orbital elements. These angles have no application to a Starlink terminal. Both downloads are one-time purchases.
