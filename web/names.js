// every made up business name in the game lives here and nowhere else. change the text in quotes.
// BRAND: a real place whose name matches the left side gets the name on the right. first match wins.
// BY_KIND: anything else gets one of these, by what kind of place it is. PLACES: ours, not based on anybody.
"use strict";
// ------------------------------------------------------------ brand names. knockoffs only.
const BRAND = [
  [/^thirsty'?s/i, "parched"], [/^the west( bar|$)/i, "the far left"], [/jason'?s deli/i, "johnson's deli"], [/parkdale mall/i, "parkdull mall"],
  [/wal-?mart/i, "wal-most"], [/target/i, "targette"], [/mcdonald/i, "mcdoodle's"], [/whataburger/i, "whataburden"], [/wendy/i, "windy's"],
  [/burger king/i, "burger thing"], [/taco bell/i, "taco knell"], [/sonic/i, "chronic drive-in"], [/popeye/i, "pop-eyed chicken"], [/chick-fil/i, "chick-fil-nay"],
  [/jack in/i, "jack's in a box"], [/dairy queen/i, "dairy quit"], [/subway/i, "sub-par"], [/domino/i, "dominoes fall"], [/pizza hut/i, "pizza hutch"],
  [/little caesar/i, "lil' brutus"], [/raising cane/i, "raisin' pain's"], [/kfc/i, "kfsee"], [/starbucks/i, "starstruck"], [/market basket/i, "market casket"],
  [/exxon|mobil/i, "exxoff"], [/shell/i, "shill"], [/chevron/i, "chevwrong"], [/valero/i, "valhero"], [/texaco/i, "texahno"], [/conoco/i, "co-no-go"], [/circle k/i, "circle pay"],
  [/h-?e-?b\b/i, "HELL"], [/kroger/i, "croaker"], [/dollar general/i, "dollar general admission"], [/family dollar/i, "family dolor"], [/dollar tree/i, "dollar twig"],
  [/walgreens/i, "wallgrins"], [/cvs/i, "cv-yes"], [/best buy/i, "worst buy"], [/home depot/i, "home despot"], [/lowe'?s/i, "lower's"], [/autozone/i, "auto-moan"], [/o'?reilly/i, "oh really auto"],
  [/wells fargo/i, "wells cargo"], [/chase/i, "chased bank"], [/capital one/i, "capital none"], [/motel 6/i, "motel 5"], [/la quinta/i, "la quit-a"], [/holiday inn/i, "holiday out"], [/hampton/i, "hamperton"],
];
const BY_KIND = {
  "amenity:fast_food": ["boudin hut", "fry daddy's", "burger thing", "lil' brutus", "taco knell", "whataburden", "wing dingers"],
  "amenity:restaurant": ["gumbo jumbo", "crawdaddy's", "casa molé", "the brisket case", "pho gettaboutit", "catfish cabana", "nana's plate lunch"],
  "amenity:fuel": ["exxoff", "shill", "chevwrong", "valhero", "gas pains", "texahno"],
  "shop:convenience": ["stop n' rob", "circle pay", "neches mart", "ice beer bait", "lucky's"],
  "amenity:bank": ["wells cargo", "neches savings & groan", "chased bank", "capital none"],
  "shop:variety_store": ["dollar general admission", "family dolor", "dollar twig"],
  "tourism:hotel": ["holiday out", "la quit-a", "spindletop suites", "hamperton"], "tourism:motel": ["motel 5", "the no-tell"],
  "shop:supermarket": ["HELL", "croaker", "market casket"], "shop:alcohol": ["spec-tacular liquor", "thirsty gator"],
  "shop:car": ["honest dave's autos", "repo depot"], "shop:car_repair": ["spray & pray"], "shop:mall": ["parkdull mall"],
  "shop:clothes": ["ross for loss", "denim & sons"], "amenity:bar": ["the leaky derrick", "crude awakening"], "amenity:cafe": ["starstruck", "rao's-ish"],
  "shop:money_lender": ["cash landslide", "title maximum"], "amenity:pharmacy": ["wallgrins", "cv-yes"], "shop:department_store": ["dullard's", "targette"],
  "amenity:car_wash": ["suds & duds"], "shop:car_parts": ["auto-moan", "oh really auto"], "shop:furniture": ["sofa so good"], "shop:tyres": ["tire swing"], "amenity:cinema": ["cine-mark it down"],
};
const PLACES = { garage: "olson's garage", labs: "olson labs" };
