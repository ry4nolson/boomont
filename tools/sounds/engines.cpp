// runs fake engines out of firing-order (https://github.com/Meenic/firing-order, mit, by meenic) and records each one holding still at a few speeds,
// then pulling from idle to the redline flat out, then coasting back down.
// engines.py builds this and runs it. it isn't in the game, only the recordings are.
// everything starts at the same spot in the engine's cycle and turns at a speed we know exactly, so the game always knows where in the cycle a recording is. that's how
// web/motors.js keeps them all lined up and fades between them clean.
#define FIRING_ORDER_NO_APP
#include "firing-order.cpp"
#include <cstdio>
#include <map>
#include <set>

using Fix = std::function<void(EngineSpec&)>;
struct Make { const char* from; Fix fix; };
static Fix none = [](EngineSpec&) {};
static void single(EngineSpec& s, double litres, double idle, double top, double hz, double bore) {      // one cylinder, four strokes, a cheap little muffler
    s.cyl = layout({0}, {0}, {0.28}); s.litres = litres; s.idle = idle; s.redline = top; s.headerDia = bore; s.crackle = 0.05; s.catalyst = 0;
    s.exhaust = {{0.20, bore * 1.1, 6000, 0.96}, {0.16, bore * 2.6, hz, 0.92}, {0.05, bore * 0.9, 8000, 0.97}};
}
// what's under each hood. from is one of firing-order's, fix is what we changed. ours to mess with
static const std::map<std::string, Make> MAKES = {
    {"rat",     {"Muscle V8", none}},
    {"blower",  {"Supercharged V8", none}},
    {"cop",     {"Muscle V8", [](EngineSpec& s) { s.litres = 5.7; s.idle = 650; s.redline = 6000; s.crackle = 0; s.steep = 0.8; s.exhaust[1].len = 1.4; s.exhaust[2] = {0.6, 0.165, 2300, 0.92}; s.burnVar = 0.04; }}},
    {"whale",   {"Muscle V8", [](EngineSpec& s) { s.litres = 6.4; s.idle = 640; s.redline = 6400; s.crackle = 0.5; s.steep = 1.15; s.exhaust[0].dia = 0.078; s.exhaust[2] = {0.35, 0.140, 3600, 0.95}; s.exhaust[3] = {0.95, 0.074, 8000, 0.98}; }}},
    {"pickup",  {"Muscle V8", [](EngineSpec& s) { s.litres = 5.3; s.boreStroke = 1.04; s.idle = 600; s.redline = 5600; s.crackle = 0; s.steep = 0.75; s.crossMix = 0.75; s.exhaust[0].len = 1.7; s.exhaust[2] = {0.7, 0.18, 2100, 0.92}; s.exhaust[3].len = 1.3; }}},
    {"slab",    {"Muscle V8", [](EngineSpec& s) { s.litres = 5.0; s.compression = 8.5; s.idle = 540; s.redline = 4900; s.crackle = 0.1; s.burnVar = 0.09; s.steep = 0.85; s.crossAfter = -1; s.exhaust[1].len = 1.6; }}},
    {"six",     {"Nissan 350Z", [](EngineSpec& s) { s.litres = 3.6; s.idle = 680; s.redline = 6400; s.crackle = 0; s.steep = 0.85; s.exhaust[1] = {1.5, 0.066, 7000, 0.97}; s.exhaust[2] = {0.55, 0.160, 2700, 0.93}; s.exhaust.push_back({0.4, 0.058, 7000, 0.97}); }}},
    {"sedan",   {"Hot Hatch Four", [](EngineSpec& s) { s.litres = 2.5; s.idle = 680; s.redline = 6400; s.crackle = 0; s.steep = 0.8; s.inLevel = 0.4; s.exhaust[1] = {0.55, 0.165, 2400, 0.92}; }}},
    {"hatch",   {"2 AM Fart Can Civic", none}},
    {"tantrum", {"Hot Hatch Four", [](EngineSpec& s) { s.litres = 1.5; s.idle = 720; s.redline = 6800; s.crackle = 0; s.steep = 0.9; s.headerDia = 0.036; s.exhaust[0].dia = 0.048; s.exhaust[2].dia = 0.044; }}},
    {"exotic",  {"Exotic V10", none}},
    {"getter",  {"Turbo Straight-six", none}},
    {"dream",   {"Turbo Straight-six", [](EngineSpec& s) { s.redline = 7600; s.compression = 10.2; s.boostBar = 1.1; s.whistle = 0.5; s.steep = 1.35; s.crackle = 1; s.exhaust[1].dia = 0.076; s.exhaust[2] = {0.35, 0.135, 5000, 0.96}; s.exhaust[3].dia = 0.076; }}},
    {"heeler",  {"Nissan 350Z", [](EngineSpec& s) { s.litres = 2.7; s.idle = 700; s.redline = 6000; s.compression = 9.8; s.crackle = 0.2; s.blown = Blown::Turbo; s.boostBar = 1.2; s.spool = 0.8; s.whistle = 1.0; s.steep = 1.0; s.exhaust[2] = {0.45, 0.150, 3400, 0.95}; }}},
    {"diesel",  {"Semi-truck Diesel", [](EngineSpec& s) { s.cyl = layout(even(8), {0, 1, 1, 0, 1, 0, 0, 1}, {0.40, 0.45, 0.50, 0.42, 0.48, 0.52}); s.litres = 6.7; s.idle = 650; s.redline = 3800; s.whistle = 2.0; s.boostBar = 1.7; s.headerDia = 0.044; s.exhaust = {{0.25, 0.066, 2800, 0.86}, {2.4, 0.100, 8000, 0.98}, {0.5, 0.115, 8000, 0.98}}; s.mechLevel = 0.5; s.block = {{760, 1700, 3100}}; }}},
    {"semi",    {"Semi-truck Diesel", none}},
    {"van",     {"1.9 TDI", [](EngineSpec& s) { s.litres = 3.0; s.idle = 720; s.redline = 4200; s.steep = 0.7; }}},
    {"junebug", {"VW Type 1 Flat-four", none}},
    {"twin",    {"KTM 790 Duke", [](EngineSpec& s) { s.redline = 8800; s.idle = 1250; s.mechLevel = 0.3; s.gearWhine = 0.3; }}},
    {"dirt",    {"Two-stroke Dirt Bike", none}},
    {"quad",    {"KTM 790 Duke", [](EngineSpec& s) { single(s, 0.45, 1600, 9200, 7500, 0.042); s.steep = 1.35; s.crackle = 0.4; }}},
    {"possum",  {"Cruiser V-twin", none}},
    {"badidea", {"Superbike Four", none}},
    {"scooter", {"KTM 790 Duke", [](EngineSpec& s) { single(s, 0.05, 1900, 8200, 2600, 0.020); s.boreStroke = 0.95; s.mechLevel = 0.35; s.steep = 0.9; }}},
    {"mower",   {"KTM 790 Duke", [](EngineSpec& s) { single(s, 0.212, 1500, 4600, 3200, 0.028); s.compression = 8.5; s.burnVar = 0.12; s.mechLevel = 0.4; s.steep = 1.0; s.boreStroke = 1.27; }}},
};

// these get a stab of gas the second they catch. that's the roar
static const std::set<std::string> ROAR = {"rat", "blower", "whale", "exotic", "getter", "dream", "badidea", "possum"};
struct Rig {
    Engine e; Studio st;
    explicit Rig(const EngineSpec& s, bool running = true) : e(s) { st.levelControl = 0; st.volume = 0.5; if (running) e.warmStart(); }
    void run(int frames, std::vector<float>* to) { std::vector<float> b(512 * 2); while (frames > 0) { int n = std::min(frames, 512); st.render(e, b.data(), n); if (to) for (int i = 0; i < n; i++) to->push_back(0.5f * (b[2 * i] + b[2 * i + 1])); frames -= n; } }
};
static void save(const std::string& f, const std::vector<float>& x) { FILE* o = std::fopen(f.c_str(), "wb"); std::fwrite(x.data(), 4, x.size(), o); std::fclose(o); }

// engines name outfolder. prints a line for each: file, rpm, how many samples the loop is, 1 if it's on the gas
int main(int n, char** a) {
    if (n < 3) { for (auto& m : MAKES) std::puts(m.first.c_str()); return 0; }
    const Make& m = MAKES.at(a[1]); EngineSpec s; bool ok = false; for (auto& q : makeEngines()) if (q.name == m.from) { s = q; ok = true; } if (!ok) return 1; m.fix(s); flushDenormals();
    double idleGas; { Rig r(s); r.run(RATE * 4, nullptr); idleGas = r.e.telemetry().throttle; std::fprintf(stderr, "%s idles at %.0f rpm on %.3f gas\n", a[1], r.e.rpm(), idleGas); }
    const int STEPS = 5; const double BLEND = 0.25;
    for (int on = 0; on < 2; ++on) for (int i = on; i <= (on ? STEPS : STEPS - 1); ++i) {
        const double want = s.idle * std::pow(s.redline * 0.97 / s.idle, double(i) / STEPS), secs = i ? 1.05 : 1.8; const int cycles = std::max(1, int(std::lround(want * secs / 120))), len = int(std::lround(cycles * 120 / want * RATE)); const double rpm = cycles * 120.0 * RATE / len;
        Rig r(s); const double gas = on ? 1 : i ? std::max(0.16, idleGas * 1.5) : idleGas; r.e.hold(rpm, gas); const int warm = int(std::ceil(3.5 * RATE / len)) * len; r.run(warm, nullptr);
        std::vector<float> x; r.run(len + int(BLEND * RATE), &x); const std::string f = std::string(a[1]) + (on ? "-on-" : "-off-") + std::to_string(i); save(std::string(a[2]) + "/" + f + ".f32", x); std::printf("%s %.3f %d %d\n", f.c_str(), rpm, len, on);
    }
    // the pull, and the coast. the speed goes up in a straight line. no pops on the way down, those are their own recording
    for (int up = 1; up >= 0; --up) {
        const double lo = s.idle, hi = s.redline * 0.99, from = up ? lo : hi, secs = up ? (s.redline < 2500 ? 5 : 3.6) : 3; EngineSpec q = s; if (!up) { q.crackle = 0; q.bov = Valve::None; }
        const int c = int(std::lround(RATE * 120 / from)); const double rpm = 120.0 * RATE / c, to = up ? hi : lo; Rig r(q); r.e.hold(rpm, up ? std::max(0.1, idleGas) : 1); r.run(int(std::ceil(3.0 * RATE / c)) * c, nullptr);
        r.e.hold(to, up ? 1 : 0, false, true, secs); std::vector<float> x; r.run(int(secs * RATE), &x); const std::string f = std::string(a[1]) + (up ? "-up" : "-down"); save(std::string(a[2]) + "/" + f + ".f32", x); std::printf("%s %.4f %.4f %s\n", f.c_str(), rpm, to, up ? "up" : "down");
    }
    // letting off, with the pops and the blow off valve. held at one speed so engines.py can take the motor back out of it and keep only those
    if (s.crackle >= 0.2 || s.bov != Valve::None) {
        const int c = int(std::lround(RATE * 120 / (s.redline * 0.7))); const double rpm = 120.0 * RATE / c; Rig r(s); r.e.hold(rpm, 1); r.run(RATE * 3, nullptr); r.e.hold(rpm, 0); std::vector<float> x; r.run(int(RATE * 1.4), &x);
        const std::string f = std::string(a[1]) + "-lift"; save(std::string(a[2]) + "/" + f + ".f32", x); std::printf("%s %.3f %d 2\n", f.c_str(), rpm, c);
    }
    // turning the key. it cranks, catches, flares up and settles down. printed: where it caught, how long it is, and the most it revved
    {
        Rig r(s, false); r.e.setCold(0.3); r.e.start(); std::vector<float> x; const int F = RATE / 100; int caught = -1, i = 0; double most = 0; const bool roar = ROAR.count(a[1]);
        for (; i < 800; ++i) { r.run(F, &x); const double v = r.e.rpm(); if (caught < 0 && !r.e.telemetry().starting && v > s.idle * 0.7) caught = i; most = std::max(most, v); if (caught < 0) continue; const int c = i - caught; if (roar) r.e.setThrottle(c >= 12 && c < 42 && v < s.redline * 0.75 ? 0.8 : 0); if (c > 160 && (v < s.idle * 1.25 || c > 420)) break; }
        const std::string f = std::string(a[1]) + "-start"; save(std::string(a[2]) + "/" + f + ".f32", x); std::printf("%s %d %.0f start\n", f.c_str(), caught * F, most);
        std::fprintf(stderr, "%s caught at %.2f s, revved to %.0f, %.2f s in all, ends at %.0f\n", a[1], caught * 0.01, most, i * 0.01, r.e.rpm());
    }
    std::printf("spec %.0f %.0f 0\n", s.idle, s.redline);
}
