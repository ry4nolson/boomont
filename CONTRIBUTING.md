# how to help

fork it, change something, send a pull request. ryan looks at it, and if it goes in, it's live a couple minutes later.

## run it

```
git clone https://github.com/YOU/boomont.git
cd boomont/web && python3 -m http.server 8000
```

open http://localhost:8000. nothing to install, no build step. change a file in `web/`, reload the page. README.md says what every file does.

## send a pull request

1. fork the repo on github, then make a branch: `git checkout -b my-thing`
2. one thing per pull request. small ones go in faster.
3. if you can see it in the game, put a screenshot in the pull request. there's also a "try it" line down by the checks that opens your version, so anybody can play it.
4. if somebody playing would notice it, add a line to the top of today's list in `web/changelog.md`. that's what shows up in the game under "what's new", and it's how people find out there's an update.
5. going to spend more than an evening on it? open an issue first, so two people don't build the same thing.

nothing you send can change the live game until it gets merged, so don't worry about breaking it.

## the checks

run these on your own machine before you send it. github's copy is only there to catch what slipped by.

| what you touched | run this | what you want |
| --- | --- | --- |
| roads, a town, core.js | `node tools/drivecheck.js` | 0 bad spots |
| towns.js, or anything that gets built once out of the map | `node tools/towncheck.js` | no line says BAD |
| traffic | `node tools/trafficcheck.js` | nothing spinning, overlapping or stuck |
| road work | `node tools/workcheck.js` | every line says ok |
| traffic and parked cars | `node tools/blockcheck.js` | nobody drives through a car you left in the road |
| missions, cops | `node tools/missioncheck.js` | every one of them can be won |
| nudge.js, or a new mission | `node tools/nudgecheck.js` | the game calls you with it, and you can still win |
| getting in and out, dying, cars that come back | `node tools/keptcheck.js` | no line says BAD |
| the cats, or the yards they live in | `node tools/catcheck.js` | no line says BAD |
| the big map, tags.js, a new landmark | `node tools/mapcheck.js` | no line says BAD |
| the ad at the end, beard.js | `node tools/beardcheck.js` | no line says BAD |
| places you stop at, perks.js | `node tools/perkcheck.js` | no line says BAD |
| what gets saved, update.js, checkpoints | `node tools/updatecheck.js` | no line says BAD |
| keys and mouse | `node tools/keycheck.js` | no line says BAD |
| phone buttons | `node tools/touchcheck.js` | no line says BAD |
| driving, crashes, getting in and out, net.js, server/ | `node tools/friendcheck.js` | all good (two copies of the game in one room) |
| anything you can see | `node tools/budget.js` | under budget (README "staying fast" has the setup) |

the drive and budget ones also run by themselves on your pull request, every time you push. (ryan's own only run once, when it's opened. if that one goes red: fix it, run it at home, push, then flip it to draft and back to ready to run it again.) if it's your first one, they might sit there until ryan clicks ok. a red one means it doesn't go in yet. don't raise a limit in `tools/budget.json` to get past it.

## the rules

- **no real business names.** ours can't have the real name hiding inside it either, or be the real one with a letter swapped. no logos.
- **no real people** unless they said yes themselves. first names only.
- **no addresses, license plates or private photos.** not in the game, the code, a screenshot or the pull request. don't point out whose house is whose.
- **only use stuff you're allowed to use.** your own work, or a license that's ok in a public game (cc0 is easiest). every outside model, texture or sound gets a line in CREDITS.md with a link and the license.
- jokes are about places and brands, not somebody's faith or some regular person.
- **there can be more than one player.** anything with `away: 1` is a friend's car, or a friend. leave it alone, their phone runs it (README "playing with friends").
- write like the rest of it. lowercase, short, plain.

code you send goes in under the mit license, same as the rest.

# add a town

each town is its own folder in `web/towns/`. you never touch boomont's map, so nobody steps on anybody.

| file | who writes it |
| --- | --- |
| `web/towns/lumberton/town.json` | you |
| `web/towns/lumberton/map.json` | `tools/town.py`. don't edit it by hand, it gets written over |
| `web/towns/lumberton/near.json` | the same tool. where the town is, for the game to know before it's loaded |
| `web/towns/list.json` | the towns that are in the game. yours goes in last |

there's a starter piece of lumberton in there: main street and about 420 buildings, hooked to the end of 69. it isn't in the list, so you won't see it unless you ask for it. look at it first:

http://localhost:8000/?town=lumberton

that starts you on main street in lumberton. there's a line at the bottom of the screen that says it's a preview, so nobody thinks it's done. boomont is still there, 69 south takes you to it.

## 1. pick your box

boomont is squeezed down and your town should be too. it's full size streets, just not all of them. grab the part people would recognize. one or two square kilometers is plenty to start.

go to openstreetmap.org, hit export, and "manually select a different area". you get four numbers. they go in town.json as `real`: south, west, north, east.

## 2. write town.json

```json
{
  "name": "lumbertown",
  "real": [30.2562, -94.2030, 30.2668, -94.1925],
  "at": [-2975, -4830],
  "hooks": [
    { "n": "Eastex Freeway", "c": 0, "w": 15, "o": 1, "p": [[-2580, -2900], [-2632, -2965], [-2666, -3050], [-2672, -3150], [-2650, -3270], [-2590, -3440], ["town", 30.2563, -94.1981]] },
    { "n": "Eastex Freeway", "c": 0, "w": 15, "o": 1, "p": [["town", 30.2563, -94.1981], [-2616, -3432], [-2677, -3264], [-2700, -3150], [-2693, -3042], [-2657, -2951], [-2608, -2900]] }
  ],
  "zones": [],
  "streets": { "main": "timber" },
  "signs": [["^sonic", "sub sonic boom"], ["^walton", null]],
  "places": [["welcome to lumbertown", -2560, -3600, 11, 1]]
}
```

(the joke names in there are only to show you how it works. make your own.)

- `at` is where the top left corner of your box lands in the game, in meters. x goes east, y goes **south**, so north is a smaller number. boomont runs from -4600, -2900 to 3400, 3700.
- `hooks` are the roads that tie you on. `p` is the points it goes through, in the direction traffic drives. one end has to be a point that's already on the map, to the decimal. `["town", lat, lon]` is the closest corner in your town. `c` is the kind of road (0 freeway, 2 big road, 4 regular road), `w` is how wide in meters, `o` is one way.
- `streets` are your street jokes. real name on the left, lowercase. leave off the north, south, street and drive on both sides, the game puts them back. anything you skip uses boomont's joke if there is one, or the real name.
- `signs` are your business jokes. the left side matches the start of the real name. null means no sign. the big chains already have boomont's names.
- `zones` are parts of town, if you want any: `["name", x0, y0, x1, y1]`.
- `places` are signs you want standing somewhere: name, x, y, how wide, and 1 to put it on a pole.

where 69 leaves boomont: northbound ends at `-2580, -2900`, southbound starts at `-2608, -2900`. lumberton and kountze both go through there.

## 3. build it

from the top folder:

```
python3 tools/town.py lumberton
```

plain python 3, nothing to install. the first run downloads your box from openstreetmap, which takes a minute, more if the server's busy. it says what's wrong if the town sits on top of something or a hook doesn't meet a road. streets the edge of the box cut off get trimmed back to their last corner.

### the houses

openstreetmap only knows about a few buildings out in the county. in the starter piece it had 43. microsoft drew the other 395 from the air, and you can get those free:

```
pip install overturemaps
overturemaps download --bbox=-94.2030,30.2562,-94.1925,30.2668 -f geojson --type=building -o data/towns/lumberton/houses.geojson
python3 tools/town.py lumberton
```

careful, that one wants west, south, east, north. not the same order as town.json.

## 4. check it

```
node tools/drivecheck.js --town lumberton
node tools/trafficcheck.js --town lumberton
node tools/towncheck.js lumberton
```

then drive around in it. `?town=lumberton` on the address starts you in town, on the biggest road, looking at the most buildings. name two towns and you start in the last one. once it's in the list it only loads when somebody gets close to it.

## 5. send it

send it early. a main street with nothing on it is fine, as long as it isn't in `web/towns/list.json` it can sit there while you work. when it's ready for people, add it to the list in its own pull request: `["lumberton"]`.

## a town past your town

kountze hangs off the top of lumberton, so lumberton goes first. give lumberton a road out the north side by adding a hook with `"exit": 1`. it starts in town and stops out in the grass:

```json
{ "n": "Highway 69", "c": 2, "w": 10, "exit": 1, "p": [["town", 30.2667, -94.1996], [-2690, -5100], [-2700, -5400]] }
```

build lumberton again, then make `web/towns/kountze/town.json` with a hook that starts at `[-2700, -5400]`. look at both with `?town=lumberton,kountze`. keep the empty stretch between them short. nobody wants to drive that for real, and the map in the corner has to cover it. they load one at a time as you get close, in any order.

## what towns can't do yet

- no aerial photo on the ground, and trees and parking lots are made up. boomont's are real, from a photo and a laser scan, and that part takes a lot more work.
- one box per folder. want two parts of town slid together? make two folders, like `lumberton` and `lumberton-south`.
- no buildings made by hand. those live in `web/landmarks.js` and `web/homes.js`, and that's a normal pull request.

need one of those? open an issue.
