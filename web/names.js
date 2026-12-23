// every made up business name in the game lives here and nowhere else. change the text in quotes. this is ryan's list, word for word.
// BRAND: a real place whose name matches the left side gets the name on the right. first match wins. null means it doesn't get a sign at all.
// BY_KIND: anything else gets one of these, by what kind of place it is.
"use strict";
const CITY = "boomont";
// ------------------------------------------------------------ brand names. knockoffs only.
const BRAND = [
  [/mcdonald gym|pipeline|masonic/i, null],                                              // not what they look like
  [/^thirsty'?s/i, "parched"], [/^the west( bar|$)/i, "the far left"], [/^elena'?s/i, "hyena's"], [/jason'?s deli/i, "johnson's deli"], [/market basket/i, "market casket"], [/\bh-?e-?b\b/i, "HELL"],
  [/parkdale mall/i, "parkfail"], [/port of beaumont/i, "port of last resort"], [/spindletop/i, "swindletop"], [/^lamar university$/i, "la mirage university"],
  [/mcdonald'?s/i, null], [/whataburger/i, "whazaburden"], [/wendy'?s/i, null], [/burger king/i, null], [/taco bell/i, "taco smells"], [/\bsonic\b/i, "chronic drive-in"], [/popeye/i, null], [/chick-fil/i, null],
  [/jack in the/i, "jack's in a box"], [/dairy queen/i, "donkey quit"], [/^subway/i, "sub-par"], [/domino'?s/i, "chunkers"], [/pizza hut/i, null], [/little caesar/i, "lil' brutus"], [/raising cane/i, null], [/\bkfc\b/i, null], [/starbucks/i, null],
  [/\bexxon|^mobil\b/i, "exxoff"], [/^shell\b/i, "shill"], [/^chevron/i, "chevwrong"], [/^valero/i, "valhero"], [/^texaco/i, "texahno"], [/^conoco/i, "co-no-go"], [/^circle k/i, "circle pay"],
  [/wal-?mart/i, "wal-most"], [/^target/i, "targette"], [/^kroger/i, "croaker"], [/dollar general/i, "dollar general admission"], [/family dollar/i, null], [/dollar tree/i, null],
  [/^pho\b/i, "pho gettaboutit"], [/walgreens/i, "wahgrins"], [/\bcvs\b/i, null], [/best buy/i, "worst buy"], [/home depot/i, "home despot"], [/\blowe'?s/i, "lower's"], [/autozone/i, null], [/o'?reilly/i, "oh really auto"],
  [/wells fargo/i, null], [/^chase\b/i, null], [/capital one/i, "capita none"], [/motel 6/i, "motel 5"], [/la quinta/i, "la quit-a"], [/holiday inn/i, "holiday out"], [/hampton inn/i, "hamperton"],
  [/dillard'?s|jc ?penney/i, "dullard's"], [/^ross\b/i, "ross for loss"], [/cinemark|hollywood theaters/i, "cine-mark it down"], [/^rao'?s/i, "rao's-ish"],
];
const BY_KIND = {
  "amenity:fast_food": ["boudin hut", "fry daddy's", "wing dingers"],
  "amenity:restaurant": ["gumbo jumbo", "crawdaddy's", "casa molé", "the brisket case", "pho gettaboutit", "catfish cabana", "nana's plate lunch"],
  "amenity:fuel": ["gas pains"],
  "shop:convenience": ["stop n' rob", "neches mart", "ice beer bait", "lucky's"],
  "amenity:bank": ["neches savings & groan"],
  "tourism:hotel": ["swindletop suites"], "tourism:motel": ["the no-tell"],
  "shop:alcohol": ["spec-tacular liquor", "thirsty gator"],
  "shop:car": ["honest dave's autos", "repo depot"], "shop:car_repair": ["spray & pray"],
  "shop:clothes": ["ross for loss", "denim & sons"], "amenity:bar": ["the leaky derrick", "crude awakening"], "amenity:cafe": ["rao's-ish"],
  "shop:money_lender": ["cash landslide", "title maximum"], "shop:department_store": ["dullard's"],
  "amenity:car_wash": ["suds & duds"], "shop:furniture": ["sofa so good"], "shop:tyres": ["tire swing"], "amenity:cinema": ["cine-mark it down"],
};
// ours, not based on anybody
const PLACES = { garage: "olson's garage", labs: "olson labs", bar: "the far left" };
// parts of town. x0, y0, x1, y1 in map meters, and the first one you're inside of wins
const ZONES = [
  ["port of last resort", 850, 560, 1560, 1290], ["downturn", 60, 20, 1350, 1100], ["la mirage university", -540, 1230, 560, 2130], ["swindletop", -540, 2130, 560, 2730], ["exxoff refinery", 690, 1290, 1710, 2440],
  ["parkfail", -2250, -1960, -1310, -1250], ["old town", -950, -250, 60, 1100],
];
