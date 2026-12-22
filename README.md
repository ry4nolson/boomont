# grand theft beaumont

top down, gta2 style driving game on the real beaumont, tx street grid. map data is openstreetmap.

## run it

```
cd web && python3 -m http.server 8000
```

open http://localhost:8000. wasd or arrows to drive, space for handbrake, m for the city map (click to warp), r to reset, scroll to zoom.

## what's in it

- three.js renderer (`web/render3d.js`): real 3d buildings under a top down camera, procedural textures from `web/textures.js` (asphalt, sidewalks, grass, siding, brick, shopfronts, office glass, metal, roofs), sun shadows.
- traffic that keeps right, stops at the real signal and stop sign locations from osm, yields onto bigger roads, queues, and pulls around wrecks.
- pedestrians on the sidewalks who cross at corners and crosswalks with the walk light and a gap in traffic.
- cars and people spawn and despawn only offscreen.
- mission 1, porch gator: start at animal control (yellow marker), grab the gator off a porch near the port, get it to the vet on dowlen before the timer runs out, then turn it loose at hillebrandt bayou. crashing, sliding, speeding over about 65 and hitting people all make the gator angrier. max it out and you fail.
- code: `web/index.html` (map, car physics, camera, hud overlay), `web/render3d.js` + `web/textures.js` (drawing), `web/npc.js` (traffic, signals, peds), `web/mission.js` (mission).

## rebuild the map

raw overpass json goes in `data/raw/` (roads, buildings, water, areas, pois, boundary, nodes). nodes.json is signals, stop signs and crossings: `node["highway"~"^(traffic_signals|stop|crossing|give_way)$"]`. bbox is 30.00,-94.25,30.19,-94.04.

```
python3 tools/build_map.py data/raw web/map.json
```

overpass-api.de throws 502/504 on the big queries. maps.mail.ru/osm/tools/overpass works if you split the bbox into tiles.

## what's guessed

- most buildings have no height in osm. tagged ones (edison plaza, san jacinto, goodhue, etc.) use their real level count. untagged ones default to about one story, a little taller for big footprints, churches and offices.
- road widths come from the road class (and lane count when tagged).
- no layers yet: you can drive onto an overpass from the road under it.

map data © openstreetmap contributors, odbl.
