//! the game's logic that's in rust. near.rs is who's near who, drop.rs is the delivery trucks, the rest is how traffic drives.
//! web/near.js and web/traffic.js are the javascript side of it. `tools/logic.sh` builds it.
mod drive;
mod drop;
mod legs;
mod math;
mod near;
mod path;
mod roads;
mod stuck;
mod wheel;
