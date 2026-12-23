# grand theft beaumont

top down, gta2 style crime game on the real beaumont, tx street grid. map data is openstreetmap.

## run it

```
cd web && python3 -m http.server 8000
```

open http://localhost:8000. press anything to start.

wasd or arrows move and drive. shift runs. e gets in, gets out, or takes somebody's car. space is handbrake in a car and swing or shoot on foot. mouse aims and shoots. q or 1 to 4 switch guns. v changes camera (top down, tilted, chase, hood). r radio, h horn or siren, m map and gps (shift click to warp), p pause. 

it opens as just driving: you start in a car and the cops, missions, guns and pickups stay off until you turn on "cops and missions" in the pause menu (`SAVE.crime`).

touch: put your left thumb anywhere on the left side and push the way you want to go. the car steers itself there, and further is faster. "wheel and pedals" in the pause menu is the old style (`SAVE.touch`, `touchDrive` in main.js).

controller: triggers drive, left stick steers, b slides, y gets in and out, lb camera, d-pad up radio, start pauses. the pause menu says whether the page can see one (`pollPad` in core.js, `padUI` in main.js).

## what's in it

- day and night, storms, wet roads, headlights and street lights, bloom, shadows. three.js, everything generated in code, no asset files.
- on foot, carjacking, fists and guns, car damage and fire, up to five stars, cruisers, roadblocks, swat, a helicopter, busted and wasted.
- paint shops clear your stars. pawn shops sell guns. both sit where osm says those businesses are.
- raised overpasses, from the osm bridge tags. you can drive over and under.
- traffic that keeps right and obeys the real signals and stop signs. people on sidewalks.
- six missions from local news stories: porch gator, good boy, under the limit, copper season, pop the wheel, dry town.
- three radio stations, engines, sirens and rain, all synthesized.

## the code

plain scripts, loaded in this order, all in `web/`:

- `core.js` map loading, collision grid, road lookups, input, saves
- `textures.js`, `models.js`, `shaders.js` surfaces, meshes, materials
- `world.js` builds the city in 250 m blocks as you get near
- `render3d.js` lights, camera, weather, particles, the frame itself
- `npc.js` traffic and people
- `game.js` driving, walking, guns, cops, shops
- `audio.js`, `hud.js`, `missions.js`
- `main.js` boot, clock, camera moves, menus

## rebuild the map

raw overpass json goes in `data/raw/` (roads, buildings, water, areas, pois, boundary, nodes). nodes.json is signals, stop signs and crossings: `node["highway"~"^(traffic_signals|stop|crossing|give_way)$"]`. bbox is 30.00,-94.25,30.19,-94.04.

```
python3 tools/build_map.py data/raw web/map.json
```

overpass-api.de throws 502/504 on the big queries. maps.mail.ru/osm/tools/overpass works if you split the bbox into tiles.

## what's guessed

- most buildings have no height in osm. tagged ones (edison plaza, san jacinto, goodhue, etc.) use their real level count. untagged ones default to about one story, a little taller for big footprints, churches and offices.
- road widths come from the road class (and lane count when tagged).
- overpass heights and ramp slopes are worked out from the bridge tags, not surveyed.
- parking stalls, trees, street lights and driveways are made up wherever osm is blank.

map data © openstreetmap contributors, odbl.
