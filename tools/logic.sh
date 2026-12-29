#!/bin/sh
# builds web/logic.wasm out of rust/logic. you only need this if you changed the rust: the built file's in the repo, so the game still has no build step
# needs rust (rustup.rs) and `rustup target add wasm32-unknown-unknown`
set -e
cd "$(dirname "$0")/../rust/logic"
RUSTFLAGS="--remap-path-prefix=$HOME=. --remap-path-prefix=$PWD=. -C target-feature=+bulk-memory" cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/logic.wasm ../../web/logic.wasm
ls -l ../../web/logic.wasm
