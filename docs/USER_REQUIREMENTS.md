# User requirements and development history
Browser-based realistic 3D driving game. Preserve existing working features; do not rebuild. All development code must be committed to GitHub. After each successful game deployment give a new playable browser URL with a unique version query parameter; verify actual deployment, not just cache busting.
## Approved direction
- Real DHA Lahore Phase 3 Y Block: accurate roads, parks, buildings, businesses and their actual locations; latest user request favors actual brand names where legally permissible. Use verified, licensed map/asset sources, do not copy restricted map imagery or invent details.
- Realistic cars, functional custom body kits (Alto for city hatchback, BMW M4 GT3-style sports car); keep selector. Earlier versions showed no visible body kit change.
- Correct A/D steering; drive and color buttons must work.
- HDRI, normal mapping, directional and sky lighting, contact and soft shadows, realistic sky and sun; fix misaligned signs.
- Trees must physically stop cars; verify collision regression. Buildings, walls, kerbs and traffic collisions are pending improvements.
- Target 60 FPS, preserve FPS counter and graphics presets. User previously measured high settings city 44 FPS, outside 59–60; later reported 60 FPS on a newer update. Do not treat historical figures as current benchmarks.
- Existing uploaded assets include realistic_tree.glb, rural and evening HDRIs, asphalt and grass textures. Verify asset paths and licenses.
## Reported pending items
Freebuff reported PBR ZIP 404, incomplete body kit selector, collision gaps, physics/audio improvements, asset provenance, and map fidelity. Verify each before changes. User wants agents to alternate without manual terminal use; use shared GitHub checkpoints.
## History limitations
This summary reflects available project conversation history, not a complete verbatim archive. Repository history is authoritative for implementation. Ask user before major new gameplay decisions.

## Approved 2027-01-02 expansion
The owner wants a GTA-style Lahore driving world: realistic solid buildings and parking, DHA connected to Lake City by the real Ring Road (drivable either way), then additional destinations. Use OpenStreetMap or other licensed open data, not Google Maps. Use actual brands, locations and buildings where supported by evidence; distinguish estimated geometry/appearance. Owner authorized publishing updates and wants the completed build link.
