# engine test

a test, not a move. the same few blocks of boomont drawn four ways, to see if we're missing out by staying on three.js. nothing in here touches the game. this branch doesn't get merged, delete it once it's settled, it's got about 30 mb of files in it.

open `web/index.html` from any web server, hit run all four, copy the numbers.

1. three.js r158 on webgl 2, how the game is now
2. same drawing, npc and traffic logic in rust (wasm)
3. three.js r188 on webgpu
4. bevy 0.20.1 on webgpu, logic in the same rust

then it does the first one again for a few seconds, so you can tell if the phone got hot and slowed down.

## what's the same in all of them

shapes, pictures, traffic, people, the camera's trip, picture size, one 2048 shadow with the game's four reads, 4 samples a pixel, the same light, fog and color curve. one draw per building piece, one per kind of prop, car or person, like the game does it. js and rust get the exact same answers after 600 steps, tools/diff.js checks it.

## what's left out

the game's own shaders (wet streets, glow, night, grass, window glass, stains), the far view, missions, sound, everything else. so these numbers are only good against each other. the game itself is slower than all of them.

## reading it

- thinking: npc and traffic logic, posing people, picking what to draw
- drawing: the engine's own work to hand it to the graphics chip
- flat out: one whole frame, code and chip, with no waiting on the screen. the camera goes to the same 40 spots in every version
- the screen stops at 60 (or 120), so past that only flat out tells them apart

## building it

- `bevy/sim` is the rust logic. `cargo build --release -p sim --features page --target wasm32-unknown-unknown` makes `sim.wasm`
- `bevy` is the bevy version. copy bevy_pbr 0.20.1 to `bevy/patch/bevy_pbr` and put `bevy/shadow.patch` on it, build the lib for wasm32, run wasm-bindgen 0.2.131 with `--target web`, then wasm-opt -O3 and gzip it to `web/bevy.wasm.bin`. the full build takes about 6 minutes and more
- both with `RUSTFLAGS="-C target-feature=+simd128,+bulk-memory"`
- `tools/` has the scripts that pulled the blocks out of the game. they want the game running in a headless browser, so they're here to read, not to run as is

three.js is mit, bevy is mit or apache 2.0. pictures and models are the game's, see CREDITS.md on main.

## round two, `web/fair`

round one's webgpu was a straight swap, so it paid for webgpu and used none of what it's good at. this round does. no engine, just the two ways of talking to the chip, with the same shaders written twice.

1. webgl, culled a whole building piece at a time, how the game does it now
2. webgl, the finest culling we can do on our side: bunches of up to 128 triangles, skipping the ones facing away, sent with multi draw
3. webgpu, the same as 1
4. webgpu, the chip decides. a compute shader checks every bunch, prop, car and person for every pass, writes the triangle list and the draw counts, and the draws are recorded once in render bundles
5. same as 4, plus a quick look at the big walls first so it can skip what's behind them

about 1.3 million triangles and 760 draws behind the car, 1.8 and 1000 in the driver's seat with a mirror. two shadow pictures, hdr, glow. three extra picture reads a pixel stand in for the game's own paint. what's left out: grass, water, night, the light map, and three.js's own bookkeeping, so our code reads lower than the real game in all five.

webgpu only does 4 step smooth edges or none. the game uses 2 on sharp phones, so 2 gets timed too, webgl only.

- nonstop: frames sent back to back with never more than four going at once, off screen. with fewer, webgl's slow way of saying it's done made it look 40% worse on the mac. the chip stays busy, so this is what a frame really costs. use this one
- only one pixel drawn: what's left is triangles and shadows
- `start.html` starts round one's three.js webgpu again and writes down when each shader was asked for and when it was ready
- `node tools/fair.js` packs `web/pack` into `web/fair`
- it won't run on an iphone or ipad. it rebooted an 8th gen ipad twice. it was asking for something like 700 mb on a 3 gb machine

## round three, same folder

round two's phone run got turned halfway, so webgl was drawn sideways and webgpu upright. only one pair lined up. this page fixes that and it's short.

- five ways: `now` (webgl like the game, 2 step edges), `soft` (webgl, finest culling, the real game's `edges` from shaders.js on the finished picture), `canvas` (webgl, finest culling, drawn straight to a canvas that smooths itself), `pre` (same as `soft`, but the solid stuff gets drawn once with no paint first), `swap` (webgpu). then the same five backwards, so heat evens out
- the first one picks the size, everybody draws that size. turn the phone and it waits
- heavy paint: the first one works out how many extra picture reads it takes to get a frame to about 40 ms, then everybody does that many. 40 is a guess at where the real game lands once its cheap fixes are in
- `chip`, `hidden`, `bunch` and `piece` are still in gl.js and gpu.js, the page just doesn't run them. letting the chip cull didn't help the phone or the mac
- it finishes with three.js's own webgpu start, and writes down everything it does before its first shader
- everybody draws near stuff first, like three.js does. round two drew in no order at all, and a chip that can't skip hidden pixels by itself pays for that
- m4 pro, heavy paint, ms a frame: now 40, soft 29, pre 22, canvas 48, swap 14. looking straight down, where almost nothing's behind anything, `pre` and `swap` come out close. so the shaders cost the same, and webgpu on a mac skips hidden pixels that webgl paints. the phone's chip and driver are different, don't carry this over
