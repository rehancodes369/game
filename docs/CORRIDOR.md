# DHA – Ring Road – Lake City (v1.0.0 connected-world pilot)

The two journey options start in a single continuous 1:1 scale coordinate space (same origin and metre conversion as the earlier Y Block map). Choose **DHA → Lake City** or **Lake City → DHA** in the garage. Follow the gold minimap route; the game keeps free driving available and shows distance and arrival near the destination. Neither direction requires a teleport. The existing Y Block, DHA-inspired and motorway-test options are still available, including the optional precision-parking bay in Y Block.

## Data and fidelity

- Source: [Geofabrik Pakistan OpenStreetMap extract](https://download.geofabrik.de/asia/pakistan.html), replication timestamp **2027-01-01T21:22:00Z**, sequence 5004. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The adapted database is [public/corridor-data.mjs](../public/corridor-data.mjs); the original Y Block database remains [public/yblock.mjs](../public/yblock.mjs).
- A directed graph from road-way node IDs and explicit one-way tags connects the DHA Phase III Y Block start (31.4745 N origin, offset near 130.5/-98.7 m) to road access near the mapped Lake City Grand Mosque (OSM node 13475391102, 31.3542306 N, 74.2531533 E). The weighted graph prefers motorway driving. The outbound route is approximately **24.98 km**, including **17.61 km** of motorway; the reverse journey is **25.22 km**, including **17.67 km** of motorway. Different ramps and streets are used on each directed route. Each route edge is in the adapted road geometry.
- 3,328 road polylines/segments, 3,094 additional building footprints, 21 green polygons, and 180 mapped named places are included, concentrated within 150 m of either route, 1.75 km of DHA and 2.6 km of Lake City. OSM coverage is incomplete; this is not a complete city survey.
- 22 existing Y Block store names matched the newer extract's actual named points within one metre; fixed facade signs retain their previous geometry. Other mapped labels include Lake City Grand Mosque, Al-Fatah, Poet Mughlai, KFC and McDonald's. The names and coordinates come from mapping records; current operation and actual storefront facades are not independently verified. Text labels only, no copied brand logos. No Google Maps data, imagery or services were used.
- Actual road topology and building footprints, procedural estimated heights/widths where absent, generic facades and windows, grass and roadway materials. Grade-separated routes are rendered on a flat driving surface for now; bridges, traffic, distinctive architecture, current shop status and true hardware FPS require further refinement. No claim of GTA-level photorealism or surveyed elevations.
- Geometry is batched in 500 m chunks. Distant chunks and POI labels are hidden. The prior trees/building/wall collision solver is retained. Road clearance was sampled every 2 m along the two routes against the larger car's footprint and all registered building polygons; no blocked samples. This is not a substitute for a full manual driving run.

## Reproduce the adapted open data

The repository's two Python scripts are optional development tools, not player requirements. Install pyosmium and obtain the dated PBF from Geofabrik. Run:

```sh
python scripts/extract-corridor-osm.py pakistan.osm.pbf extract.json
python scripts/build-corridor-osm.py extract.json 31.3542306 74.2531533 public/corridor-data.mjs
```

Use the timestamp above to reproduce this version; if the upstream map changes, re-verify place names, routes, coordinate continuity, and collision tests before releasing. Keep attribution visible and preserve the ODbL database license on derived map data.
