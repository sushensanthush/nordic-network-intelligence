# Changelog

## Unreleased

- Rebuilt the topology as a clean enterprise schematic: removed the geographic map backdrop, sea labels, compass, scale bar, graticule and zoom controls; balanced triangle layout with consistent label sizes and generous whitespace. Rebalanced the page layout with topology and selected link side by side, incidents and inventory full width, and one coherent stylesheet. Added verified desktop and mobile screenshots

- Advanced geographic topology map: real-coordinate site placement, landmass and graticule backdrop, animated link flow, capacity-weighted curved links, aggregation nodes, hover detail, keyboard selection and working zoom controls. Simplified header with no logo or telemetry badge
- Enterprise network operations UI upgrade: NOC shell with live clock and status strip, health ring and KPI sparklines, site cards, link detail metric grid, chart axes with hover values and incident thresholds, incident age and status chips, inventory search with site filter and CPU/memory bars
- Preserved contributor UI updates: tower topology icons, region labels, muted chart colours, black and gray theme

## 0.1.0

- Initial Nordic Network Intelligence Platform release
- Simulated Helsinki, Stockholm and Oslo network topology
- Telemetry simulator with congestion and packet loss scenarios
- Incident engine with acknowledgement, resolution and audit events
- REST API with OpenAPI JSON
- React operations dashboard with SVG topology and charts
- gnmi-ts adapter path for future device lab testing
- Docker Compose, PostgreSQL schema and GitHub Actions CI
