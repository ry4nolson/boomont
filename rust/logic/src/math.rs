//! the same math the browser does. sin and friends come from the browser itself, so a car ends up in the exact same spot either way

#[link(wasm_import_module = "m")]
unsafe extern "C" {
    #[link_name = "sin"] fn sin_(v: f64) -> f64;
    #[link_name = "cos"] fn cos_(v: f64) -> f64;
    #[link_name = "tan"] fn tan_(v: f64) -> f64;
    #[link_name = "atan"] fn atan_(v: f64) -> f64;
    #[link_name = "exp"] fn exp_(v: f64) -> f64;
    #[link_name = "atan2"] fn atan2_(a: f64, b: f64) -> f64;
    #[link_name = "pow"] fn pow_(a: f64, b: f64) -> f64;
    #[link_name = "random"] fn random_() -> f64;
}
pub fn sin(v: f64) -> f64 { unsafe { sin_(v) } }
pub fn cos(v: f64) -> f64 { unsafe { cos_(v) } }
pub fn tan(v: f64) -> f64 { unsafe { tan_(v) } }
pub fn atan(v: f64) -> f64 { unsafe { atan_(v) } }
pub fn exp(v: f64) -> f64 { unsafe { exp_(v) } }
pub fn atan2(a: f64, b: f64) -> f64 { unsafe { atan2_(a, b) } }
pub fn pow(a: f64, b: f64) -> f64 { unsafe { pow_(a, b) } }
pub fn random() -> f64 { unsafe { random_() } }

pub use core::f64::consts::PI;
pub const TAU: f64 = PI * 2.0;
pub const INF: f64 = f64::INFINITY;
pub fn clamp(v: f64, a: f64, b: f64) -> f64 { if v < a { a } else if v > b { b } else { v } }
pub fn lerp(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
pub fn rand(a: f64, b: f64) -> f64 { a + random() * (b - a) }
pub fn sq(v: f64) -> f64 { v * v }
pub fn sign(v: f64) -> f64 { if v > 0.0 { 1.0 } else if v < 0.0 { -1.0 } else { 0.0 } }
/// how far to turn to get from b to a, the short way
pub fn turn(a: f64, b: f64) -> f64 { let d = (a - b) % TAU; if d > PI { d - TAU } else if d < -PI { d + TAU } else { d } }

/// Math.hypot the way chrome does it, down to the last bit. a plain square root is off by a hair about a third of the time, and a hair turns into a different street corner
pub fn hypot(a: f64, b: f64) -> f64 {
    let (a, b) = (a.abs(), b.abs()); let most = a.max(b); if most == 0.0 { return 0.0; }
    let (mut sum, mut lost) = (0.0, 0.0);
    for v in [a, b] { let n = v / most; let add = n * n - lost; let next = sum + add; lost = (next - sum) - add; sum = next; }
    sum.sqrt() * most
}

/// how far along a line the closest spot to (x, y) is, 0 to 1
pub fn seg_t(x: f64, y: f64, ax: f64, ay: f64, bx: f64, by: f64) -> f64 { let (dx, dy) = (bx - ax, by - ay); let l = dx * dx + dy * dy; if l != 0.0 { clamp(((x - ax) * dx + (y - ay) * dy) / l, 0.0, 1.0) } else { 0.0 } }
/// how far (x, y) is from that line, squared
pub fn seg_d2(x: f64, y: f64, ax: f64, ay: f64, bx: f64, by: f64) -> f64 { let t = seg_t(x, y, ax, ay, bx, by); let (dx, dy) = (ax + (bx - ax) * t - x, ay + (by - ay) * t - y); dx * dx + dy * dy }
