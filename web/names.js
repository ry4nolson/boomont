// every made up business name in the game lives here and nowhere else. change the text in quotes.
// BRAND: a real place whose name matches the left side gets the name on the right. first match wins. null means it doesn't get a sign at all.
// BY_KIND: anything else gets one of these, by what kind of place it is.
// the rule: no real business name inside one of ours, and no real one with a letter or two stuck in it. a different joke beats a close one.
"use strict";
const CITY = "boomont";
// ------------------------------------------------------------ brand names. knockoffs only.
const BRAND = [
  [/^link in bio/i, "link in bio"],      // ours already. reup.js
  [/woodrow'?s/i, "lil' woozy's"], [/^buckstin/i, null],      // buttskin.js puts up its own
  [/mcdonald gym|pipeline|masonic/i, null],                                              // not what they look like
  [/^debb'?s/i, "dudd's liquor"], [/^thirsty'?s/i, "parched"], [/^the west( bar|$)/i, "the far left"], [/^elena'?s/i, "hyena's"], [/jason'?s deli/i, "johnson's deli"], [/h-e-b car wash/i, "HELL on wheels"], [/market basket/i, "marked casket"], [/\bh-?e-?b\b/i, "HELL"],
  [/parkdale mall/i, "parkfail"], [/port of beaumont/i, "port of last resort"], [/spindletop/i, "swindletop"], [/^lamar university$/i, "lame degree factory"],
  [/mcdonald'?s/i, null], /* these are bumholds. bumholds.js puts up its own */ [/whataburger/i, "whazaburden"], [/wendy'?s/i, null], [/burger king/i, null], [/taco bell/i, "taco smells"], [/\bsonic\b/i, "chronic drive-in"], [/popeye/i, null], [/chick-fil/i, null],
  [/jack in the/i, "clown in a crate"], [/dairy queen/i, "donkey quit"], [/^subway/i, "sub-par"], [/domino'?s/i, "chunkers"], [/pizza hut/i, null], [/little caesar/i, "lil' brutus"], [/raising cane/i, null], [/\bkfc\b/i, null], [/starbucks/i, null],
  [/\bexxon/i, "effoff"], [/^exxpress/i, "effpress mart"], [/^mobil\b/i, "immobile"], [/^shell\b/i, "shill"], [/^chevron/i, "wrong pump"], [/^valero/i, "valhalla"], [/^texaco/i, "last gasp"], [/^conoco/i, "pump 4's broke"], [/^circle k/i, "triangle q"],
  [/wal-?mart/i, "one open register"], [/^target/i, "went in for one thing"], [/^kroger/i, "croaker"], [/dollar general/i, "used to be a dollar"], [/family dollar/i, null], [/dollar tree/i, null],
  [/^pho\b/i, "pho gettaboutit"], [/walgreens/i, "wahblues"], [/\bcvs\b/i, null], [/best buy/i, "extended warranty"], [/home depot/i, "third trip today"], [/\blowe'?s/i, "fourth trip today"], [/autozone/i, null], [/o'?reilly/i, "oh really auto"],
  [/wells fargo/i, null], [/^chase\b/i, null], [/capital one/i, "capita none"], [/motel 6/i, "left the light off"], [/la quinta/i, "la cucaracha"], [/holiday inn/i, "inn trouble"], [/hampton inn/i, "soggy waffle inn"],
  [/dillard'?s|jc ?penney/i, "dullard's"], [/^ross\b/i, "one left shoe"], [/hollywood theaters/i, null], [/cinemark/i, "the sticky floor"], [/^rao'?s/i, "holy crullers"], [/^spectrum/i, "scrotum internet"],
];
const BY_KIND = {
  "amenity:fast_food": ["boudin regret", "fry daddy's", "wing dingers"],
  "amenity:restaurant": ["gumbo jumbo", "claw & order", "queso emergency", "the brisket case", "pho gettaboutit", "catfish cabana", "nana's plate lunch"],
  "amenity:fuel": ["gas pains"],
  "shop:convenience": ["stop n' rob", "nachos mart", "ice beer bait", "scratch-off city"],
  "amenity:bank": ["savings & groan"],
  "tourism:hotel": ["swindletop suites"], "tourism:motel": ["the no-tell"],
  "shop:alcohol": ["liquor? hardly knew her", "gator juice"],
  "shop:car": ["dogass"], "shop:car_repair": ["spray & pray"],
  "shop:clothes": ["one left shoe", "denim & sons"], "amenity:bar": ["the leaky derrick", "crude awakening"], "amenity:cafe": ["holy crullers"],
  "shop:money_lender": ["cash landslide", "kiss your truck goodbye"], "shop:department_store": ["dullard's"],
  "amenity:car_wash": ["suds & duds"], "shop:furniture": ["sofa king good"], "shop:tyres": ["tire swing"], "amenity:cinema": ["the sticky floor"],
};
// ours, not based on anybody
const PLACES = { garage: "olson's garage", labs: "olson labs", bar: "the far left" };
// parts of town. x0, y0, x1, y1 in map meters, and the first one you're inside of wins
const ZONES = [
  ["port of last resort", 850, 560, 1560, 1290], ["downturn", 60, 20, 1350, 1100], ["lame degree factory", -540, 1230, 560, 2130], ["swindletop", -540, 2130, 560, 2730], ["effoff refinery", 690, 1290, 1710, 2440],
  ["parkfail", -2250, -1960, -1310, -1250], ["old town", -950, -250, 60, 1100],
];
// ------------------------------------------------------------ street names. left is the real one without the north, south, street or drive, right is ours. those parts get put back on their own
// a street that isn't in here keeps its real name. mlk stays mlk on purpose, and it's the only person's name that does
// the bayous and the river. same deal, the real one on the left
const WATER = { "hillebrandt": "hellabrat bayou", "willow marsh": "pillow marsh bayou", "neches": "nachos river" };
const waterName = n => { for (const k in WATER) if ((n || "").toLowerCase().includes(k)) return WATER[k]; return "the water"; };
const STREET = {
  // ryan's
  "potter": "pothead", "coburn": "cobums", "coburns": "cobums", "dowlen": "downleaux", "phelan": "felon", "college": "college dropout", "washington": "washyursister", "westport": "worstport", "delta": "delta downer", "major": "minor", "not that major": "not that minor", "keith": "kief", "highway 90": "90 to nothin", "jimmy simmons": "johnny simpsons", "rolfe christopher": "wolf's chris",
  // the big ones
  "eastex": "beastex", "fannett": "fuhgett about it", "calder": "colder", "cardinal": "cardinger", "babe zaharias": "babe's hairyass", "delaware": "dela-what", "concord": "conked out", "liberty": "libre", "laurel": "laurel and hardly", "tyrrell park": "terrible park", "main": "mainge", "orleans": "newish orleans", "neches": "nachos", "frint": "fine print", "pearl": "pearl clutcher", "erie": "eerie", "mcfaddin": "mcfattenin'", "magnolia": "mangolia", "broadway": "broke way", "lavaca": "la vida loca", "oakland": "croakland", "park": "no parkin'", "crockett": "crockpot", "ewing": "eastwing", "forrest": "run forrest run", "fannin": "fanny pack", "wall": "balls", "gladys": "glad it's friday", "pine": "whine", "center": "off center", "forsythe": "hindsight", "willow": "pillow", "franklin": "frankly", "bowie": "boobie", "collier": "call ya later",
  "north street": "lost north street", "south street": "went south street", "avenue a": "avenue eh", "avenue c": "avenue see",
  // the rest
  "alabama": "alabummer", "jefferson": "jeff's son", "shakespeare": "shake a beer", "chance": "fat chance", "northwest": "northwaste", "hartel": "heartburn hotel", "milam": "mylanta", "downs": "meltdown", "trinity": "trinket", "junker": "actual junker", "louisiana": "lousyana", "longfellow": "long story", "cedar": "cheddar", "orange": "ernge", "crow": "eat crow", "prutzman": "pretzel man", "mariposa": "marinara", "archie": "starchy", "lexington": "flexington", "cable": "cut the cable", "virginia": "verge of tears", "brandywine": "brandy and whine", "marceline": "vaseline", "labelle": "no labelle", "victoria": "victoria's regret", "holmes": "jailed doctor", "monterrey": "monterrey jacked", "arlington": "snarlington", "ivanhoe": "ivan who", "elizabeth": "lizard breath", "grand": "two grand", "westridge": "westfridge", "k c south": "k c so-so", "wickersham": "wicker chair", "chelsea": "smellsea", "pennsylvania": "transylvania", "magazine": "old magazine", "mclean": "mcfilthy", "irby": "herby", "blanchette": "blanket", "refinery": "what's that smell", "forest park": "for rest park", "rusk": "rusty", "heights": "scared of heights", "muela creek": "mullet creek", "catalpa": "catapult", "colorado": "coloradon't", "cochran": "cockroach", "university": "tuition", "friar tuck": "deep friar", "isla": "isle be back", "plaza 10": "plaza nine and a half", "fenway park": "fender bender park", "mulberry": "mumbleberry", "phelps": "yelps", "dewey": "dewey have to", "cypress": "cy-stress", "ascot": "mascot", "caston": "cast iron", "gracemount": "greasemount", "odom": "odor", "bankston": "bankrupt", "white": "off-white", "littlejohn": "port-a-john", "tevis": "tedious", "long": "too long", "madera": "mad era", "wayside": "fell by the wayside", "cement": "wet cement", "drennan": "drainin'", "beech": "son of a beech", "crestwood": "crustwood", "plaza": "plasma", "wespark": "west spark", "westpark": "west pork", "falsworth": "net worth", "texas": "taxes", "braeburn": "freezer burn", "norwood": "knotwood", "arrowhead": "airhead", "brentwood": "bentwood", "garden oaks": "garden hoax", "jackson": "jacked son", "sabine pass": "hard pass", "weatherford": "whether or not", "carabin": "care a bit", "linson": "lint", "walnut": "wall nut", "collis": "collision", "travis": "travesty", "charlotte": "charred lot", "pecos": "tacos", "bonham": "bone ham", "bonnie lee": "bonnie leave", "alvoid": "avoid", "hialeah": "hi leah", "maddox": "mad ox", "woodrow": "would row", "allison": "allison wonderland", "angelina": "angry lina", "ellington": "wellington boot", "knollwood": "no idea", "greenridge": "mean ridge", "myrna loy": "myrna annoyed", "dexter": "dexterity", "benton": "bent one", "norwalk": "no walk", "kipling": "skipling", "buford": "beefurd",
  "folsom": "foul", "pinchback": "pinch-my-ass", "whittaker": "quittaker", "charleston": "charles towin'",
  "walden": "waldon't",
  "sweetgum": "gum on your shoe", "hoover": "it really sucks", "toccoa": "tapioca", "ocone": "snow cone", "spindletop": "swindletop", "spindletop square": "swindletop square",      // 11th north of i-10
  "23rd": "23rd and me", "denton": "dent in it", "avalon": "avalanche", "glendale": "glenfail", "san jacinto": "san ja-stinko", "goliad": "goliath",      // off of college
  "4th": "may the 4th", "9th": "9th inning", "10th": "hang 10th", "11th": "11th hour", "14th": "not quite 15th", "15th": "15th and tired", "18th": "18th try",
  "helbig": "hella big",
};
