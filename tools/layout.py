"""the small city. real neighborhoods, full scale, slid together. all numbers are map meters, x east, y south."""
# cutouts: (x0, y0, x1, y1) in the real city, and how far it moves (dx, dy). first one wins where two overlap
CUTS = {
    "downtown": ((-950, -250, 1350, 1100), (0, 0)),
    "north end": ((-950, -1250, 1350, -850), (0, 540)),
    "freeway": ((-3500, -250, -2900, 1100), (1950, 0)),
    "freeway n": ((-3500, -1250, -2900, -850), (1950, 540)),
    "west end": ((-7000, 450, -6250, 1750), (4570, -690)),
    "west end 2": ((-7700, 450, -7300, 1750), (4870, -771)),
    "far west": ((-8600, 450, -8250, 1750), (5420, -620)),
    "dowlen": ((-6950, -2500, -6250, -2030), (4120, 1660)),
    "mall": ((-6500, -4700, -5150, -3700), (3850, 2700)),
    "lamar": ((2000, 4250, 3100, 5150), (-2540, -3020)),
    "spindletop": ((2000, 5650, 3100, 6250), (-2540, -3520)),
    "refinery": ((2500, 1118, 3500, 2250), (-1800, 180)),
}
# what's in between and all around: the country south of town, with a bayou that stands in for the neches
BASE = (4300, -10700)
BOUNDS = (-4600, -2900, 3400, 3700)

# roads that have to be made up to hook it all together. see shrink.py for what the kinds mean
LINKS = [
    # eastex, between the mall and the interchange, and its frontage roads
    ("free", "69n", ("end", -1339, -710, "out"), ("end", -1300, -1721, "in"), None, 0),
    ("free", "69s", ("end", -1300, -1707, "out"), ("end", -1387, -710, "in"), None, 0),
    ("ends", "69sf", (-1300, -1662, "out", (3,)), (-1402, -710, "in", (3,))),
    ("ends", "69nf", (-1193, -710, "out", (3,)), (-1300, -1770, "in", (3,))),
    # out of town to the north
    ("free", "69nn", ("end", -1794, -2000, "out"), ("to", -2580, -2900), None, 0),
    ("free", "69ns", ("to", -2608, -2900), ("end", -1822, -2000, "in"), None, 0),
    ("ramp", (-1729, -2000, "out", (3,)), "69nn", 330), ("ramp", (-1871, -2000, "in", (3,)), "69ns", -330),
    # i-10 south and west
    ("free", "10s", ("end", -1296, 1100, "out"), ("to", -3420, 3700), [(-1420, 2050)], 0),
    ("free", "10n", ("to", -3398, 3718), ("end", -1281, 1100, "in"), [(-1392, 2060)], 0),
    ("ramp", (-1340, 1100, "out", (3,)), "10s", 230), ("ramp", (-1236, 1100, "in", (3,)), "10n", -230),
    ("ramp", (-1315, 1100, "out", (5,)), "10s", 140), ("ramp", (-1262, 1100, "in", (5,)), "10n", -140),
    # cardinal drive off of it, to spindletop, and on to mid county
    ("free", "cw", ("end", -540, 2657, "out"), ("on", -1300, 1500, "10n"), [(-1010, 2500)], 0),
    ("free", "ce", ("on", -1330, 1560, "10s"), ("end", -540, 2677, "in"), [(-1250, 2060), (-1030, 2540)], 1),
    ("ramp", (-540, 2623, "out", (3,)), "cw", 260), ("ramp", (-540, 2717, "in", (3,)), "ce", -260),
    ("free", "cee", ("end", 560, 2411, "out"), ("to", 3400, 3180), [(1500, 2640)], 0),
    ("free", "cew", ("to", 3400, 3150), ("end", 560, 2389, "in"), [(1505, 2612)], 0),
    ("ramp", (560, 2452, "out", (3,)), "cee", 260), ("ramp", (560, 2347, "in", (3,)), "cew", -260),
    # the bridge to vidor
    ("free", "be", ("end", 1350, -420, "out"), ("to", 3400, -900), [(2350, -520)], 1),
    ("free", "bw", ("to", 3400, -930), ("end", 1350, -440, "in"), [(2345, -548)], 1),
    # surface streets
    ("road", "dowlen south", ("end", -2192, 1060), ("end", -540, 1342), [(-1950, 1370)], "Washington Boulevard"),
    ("road", "major south", ("end", -3049, 1130), ("node", -1950, 1370, "dowlen south"), [(-2800, 1400)], "Washington Boulevard"),
    ("road", "major north", ("end", -3062, -170), ("pair", -2650, -1759), None, "North Major Drive"),
    ("road", "delaware", ("pair", -2130, -430), ("node", -1402, -520, None, 3), None, "Delaware Street"),
    ("road", "delaware west", ("pair", -2830, -418), ("node", -3062, -700, "major north"), None, "Delaware Street"),
    ("road", "calder", ("end", -1680, 234), ("end", -1550, 257), None, "Calder Avenue"),
    ("road", "concord", ("pair", -1342, -2000), ("end", -225, -710), [(-560, -1500)], "Concord Road"),
    ("road", "far west", ("pair", -3180, 422), ("to", -4600, 330), None, "Phelan Boulevard"),
    ("road", "fourth", ("end", -725, 1100), ("end", -540, 1883), None, "South 4th Street"),
    ("ends", "college", (-59, 1100, "out", (2,)), (107, 1100, "in", (2,))),
    ("road", "refinery north", ("pair", 807, 1100), ("node", 950, 1290), None, "Pennsylvania Avenue"),
    ("road", "refinery west", ("end", 600, 1100), ("node", 720, 1500), None, "Franklin Street"),
    ("road", "refinery south", ("pair", 560, 1981), ("node", 720, 2300), None, "Refinery Road"),
]
# these go in last, after every loose end is tied up, so they don't move anything that was already there
LATE = [
    # folsom, from major to crow like the real one, then bent north so it crosses odom. that corner is the whole reason it's here.
    # past crow it takes over a driveway, so that goes first. it has to stay this far west to be on flat ground, east of it odom climbs to the bridge
    ("drop", (-1319.4, -1300.7), (-1318.8, -1254.7)), ("drop", (-1319.8, -1307), (-1319.4, -1300.7)), ("drop", (-1321, -1341.8), (-1319.8, -1307)), ("drop", (-1315.7, -1360.3), (-1314.6, -1418.7)),
    ("point", (-889, -1379.4), (-1288, -1379.1), (-1212, -1379.2)),        # frint's bridge comes down sooner
    ("road", "folsom", ("node", -3096.9, -902.2), ("node", -1266.6, -1641.9), [(-2960, -893), (-2850, -888), (-2330, -890), (-1580, -895), (-1430, -935), (-1365.6, -1000), (-1341, -1075), (-1322, -1170), (-1318.8, -1254.7), (-1321, -1341.8), (-1315.7, -1360.3), (-1314.8, -1403.8), (-1314.6, -1418.7), (-1291, -1520)], "Folsom Drive"),
    ("move", (-2625.4, -928.4), (-2697.7, -840), (-2701, -888)),        # a street that used to cut the corner, now it just runs into folsom
]
# fills in the neches where the pieces left a hole. each one is a string of x, y, width
RIVER = [
    [(1335, -180, 135), (1550, -195, 125), (1760, -210, 110), (1900, -225, 80)],
    [(1335, 570, 153), (1500, 610, 145), (1720, 720, 135), (1950, 830, 125), (2150, 893, 80)],
    [(1335, 977, 226), (1450, 975, 212), (1570, 920, 180), (1720, 815, 150), (1860, 790, 120)],
    [(1155, -700, 165), (1195, -790, 150), (1330, -850, 130), (1480, -815, 105), (1625, -765, 75)],
    [(478, -318, 66), (469, -242, 74)], [(973, -318, 280), (1139, -242, 290)],
]

# flat ground for things that aren't really there. x0, y0, x1, y1
CLEAR = [(-3728, 356, -3668, 401)]        # where the far left was. it's on calder now
