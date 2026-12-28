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
