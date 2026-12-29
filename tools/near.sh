#!/bin/sh
# builds web/near.wasm out of rust/near. you only need this if you changed the rust: the built file's in the repo, so the game still has no build step
# needs rust (rustup.rs) and `rustup target add wasm32-unknown-unknown`
set -e
cd "$(dirname "$0")/../rust/near"
RUSTFLAGS="--remap-path-prefix=$HOME=. -C target-feature=+simd128,+bulk-memory" cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/near.wasm ../../web/near.wasm
ls -l ../../web/near.wasm
