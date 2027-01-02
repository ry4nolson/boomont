# how to help

fork it, change something, send a pull request. ryan looks at it, and if it goes in, it's live a couple minutes later.

from one of the towns around boomont? we want you in here the most. go to [make a town better](#make-a-town-better). there's a way to help that doesn't take any code.

## run it

```
git clone https://github.com/YOU/boomont.git
cd boomont/web && python3 -m http.server 8000
```

open http://localhost:8000. nothing to install to play it, no build step. change a file in `web/`, reload the page. README.md says what every file does.

`?at=760,1105` on the end of the address starts you at that spot, so you don't have to drive there every time. to find a spot's numbers, park on it and type `[car.x, car.y]` in the browser's console.

## send a pull request

1. fork the repo on github, then make a branch: `git checkout -b my-thing`
2. one thing per pull request. small ones go in faster.
3. if you can see it in the game, put a screenshot in the pull request. drag the picture into the box on github and it hosts it for you. then look at the pull request and make sure it shows up. say where it is too, the `?at=` numbers are perfect.
4. if somebody playing would notice it, add a line to the top of today's list in `web/changelog.md`. that's what shows up in the game under "what's new", and it's how people find out there's an update. today is whatever day it is in texas.
5. going to spend more than an evening on it? open an issue first, so two people don't build the same thing.

nothing you send can change the live game until it gets merged, so don't worry about breaking it.

## after you send it

- **if it's your first one, the checks wait.** github won't run them for somebody new till ryan clicks ok, and it asks again every time you push, till one of yours gets merged. nothing's wrong on your end.
- **the "try it" line doesn't wait.** if you changed anything in `web/`, it shows up down by the checks in a minute or so and opens your version, so anybody can play it. put `?at=760,1105` on the end of that one too.
- **ignore the netlify comment.** that's the website asking if it can build a preview. you don't need it.
- **somebody reads all of it first**, usually ryan's claude, and runs it. then ryan says yes or no, himself, every time. if something's off you'll hear what.
- **main moves fast**, some days it's forty updates. if github says there's a conflict:

  ```
  git pull --no-rebase https://github.com/ry4nolson/boomont.git main
  git push
  ```

  if it's only the changelog, git keeps both lines by itself. if it's something else, fix it, commit, push.
- after it's in, we might build on it. the first one anybody sent was a building downtown, and it had a sign and a mural on it within an hour.

## the checks

run the ones for what you touched on your own machine before you send it. github only runs two of them, so the rest are on you.

you need node. `drivecheck`, `trafficcheck`, `blockcheck`, `railcheck` and `workcheck` run with just that. all the others open the real game in a hidden browser, so do this once, from the top folder:

```
npm install --no-save playwright three@0.158.0
npx playwright install chromium
```

(`friendcheck` and `poolfriends` want `wrangler` on the end of that first line too.)

| what you touched | run this | what you want |
| --- | --- | --- |
| roads, a town, core.js | `node tools/drivecheck.js` | 0 bad spots |
| towns.js, or anything that gets built once out of the map | `node tools/towncheck.js` | no line says BAD |
| traffic | `node tools/trafficcheck.js` | 0 spinning, sliding and stuck. a few overlapping is normal |
| npc.js, bump.js, traffic.js, near.js, rust/logic | `node tools/nearcheck.js` | all good |
| parking, or getting in and out of cars | `node tools/parkcheck.js` | they leave, they park, the doors work |
| driving, guard rails, groundAt | `node tools/railcheck.js` | no line says BAD |
| sports.js, golf.js, league.js, playball.js | `node tools/sportscheck.js` | no line says BAD |
| the slab, or its spokes | `node tools/slabcheck.js` | no line says BAD |
| ambulances, fire trucks, who pulls over | `node tools/rescuecheck.js` | no line says BAD |
| road work | `node tools/workcheck.js` | every line says ok |
| traffic and parked cars | `node tools/blockcheck.js` | nobody drives through a car you left in the road |
| missions, cops | `node tools/missioncheck.js` | every one of them can be won |
| nudge.js, or a new mission | `node tools/nudgecheck.js` | the game calls you with it, and you can still win |
| getting in and out, dying, cars that come back | `node tools/keptcheck.js` | no line says BAD |
| the cats, or the yards they live in | `node tools/catcheck.js` | no line says BAD |
| the cows, or the pen at NotOK | `node tools/cowcheck.js` | no line says BAD |
| the shack | `node tools/shackcheck.js` | no line says BAD |
| the fence, or anything new out by the edge | `node tools/bordercheck.js` | no line says BAD |
| anything that remembers where stuff near you is, or paints the ground | `node tools/roamcheck.js` | no line says BAD |
| stores, builds.js | `node tools/frontcheck.js` | under 1 in 20 show a big road a blank wall |
| the big map, tags.js, a new landmark | `node tools/mapcheck.js` | no line says BAD |
| the ad at the end, beard.js | `node tools/beardcheck.js` | no line says BAD |
| places you stop at, perks.js | `node tools/perkcheck.js` | no line says BAD |
| the excavators, the camera behind the car, a new truck | `node tools/diggercheck.js` | no line says BAD |
| the tamale truck, or the pickup under it | `node tools/tamalecheck.js` | no line says BAD |
| what gets saved, update.js, checkpoints | `node tools/updatecheck.js` | no line says BAD |
| keys and mouse | `node tools/keycheck.js` | no line says BAD |
| engines, motors.js, a new car | `node tools/motorcheck.js` | no line says BAD |
| the rat rod's top | `node tools/topcheck.js` | no line says BAD |
| phone buttons | `node tools/touchcheck.js` | no line says BAD |
| driving, crashes, getting in and out, net.js, server/ | `node tools/friendcheck.js` | all good (two copies of the game in one room) |
| the pool table, rack.js, pool.js | `node tools/poolcheck.js`, and `node tools/poolfriends.js` for playing a friend | no line says BAD, and all good |
| anything you can see | `node tools/budget.js` | under budget |

that's not all of them. there are about a hundred in `tools/`, and most places and characters have their own. if you touched something that isn't up there, look for its name: `ls tools/*check.js`.

got one that fails and you don't think it's yours? it might not be. a few of them fail on main too, and some of the browser ones come out different every run. run it again by itself with nothing else going, then run it on a clean copy of main. if main does it too, say so in the pull request and don't worry about it.

two run by themselves on your pull request, every time you push: budget if you changed anything in `web/`, and drive if you changed the map, a town, `core.js`, `names.js` or `towns.js`. (ryan's own only run once, when it's opened. if that one goes red: fix it, run it at home, push, then flip it to draft and back to ready to run it again.) a red one means it doesn't go in yet. don't raise a limit in `tools/budget.json` to get past it. the download's the tight one, it's just about full, so anything big has to load after the title's up.

## the rules

- **no real business names.** ours can't have the real name hiding inside it either, or be the real one with a letter swapped. no logos.
- **no real people** unless they said yes themselves. first names only.
- **no addresses, license plates or private photos.** not in the game, the code, a screenshot or the pull request. don't point out whose house is whose.
- **only use stuff you're allowed to use.** your own work, or a license that's ok in a public game (cc0 is easiest). every outside model, texture or sound gets a line in CREDITS.md with a link and the license.
- **murals, billboards, traffic box art and songs don't go in here.** they go up on their own, without an update, and they stay yours. they aren't mit like the code. leave a blank wall for it, and open an issue so ryan can tell you where to send the file. he needs a yes in writing from whoever made it. README "local art" and "local bands" have the rest.
- jokes are about places and brands, not somebody's faith or some regular person. same with the towns. the joke's on our version, never on the people who live there.
- **there can be more than one player.** anything with `away: 1` is a friend's car, or a friend. leave it alone, their phone runs it (README "playing with friends").
- write like the rest of it. lowercase, short, plain.

code you send goes in under the mit license, same as the rest.

# make a town better

the towns around boomont are in the game, and they're thin. real streets, mostly plain buildings, a few signs, one or two things somebody made by hand. we did them fast, and we're not from there. if you are, you know what's missing. each one ought to be worth the drive.

| in the game | the real one | folder in `web/towns/` | buildings | what's been made for it |
| --- | --- | --- | --- | --- |
| noperland | nederland | `noperland` | 115 | the nope mill. most of its streets still have plain names |
| port nachos | port neches | `portnachos` | 290 | the big nacho |
| gropes | groves | `gropes` | 158 | the big nut |
| port anger | port arthur | `portanger` | 598 | nothing by hand yet, and it's the biggest one |
| grudge city | bridge city | `grudgecity` | 282 | the grudge bridge |
| ernge | orange | `ernge` | 425 | the big ernge. most of its streets still have plain names |
| avoider | vidor | `avoider`, `avoider-south` | 91 | the tamale truck |
| slumbertown | lumberton | `lumberton` | 384 | the snoredome, the water tower |
| hilsbilee | silsbee | `hilsbilee` | 457 | mount hilsbilee, the ice house, the boxcars |

(that's january 2027.) go look at yours: open [the game](https://play.boomont.com), hit m for the map, tap the town and jump there.

## you don't code

**tell us what your town's missing and we'll try to get it in.** [fill this out](https://github.com/ry4nolson/boomont/issues/new?template=my-town.yml), or message [boomont on facebook](https://www.facebook.com/boomontdotcom) if you don't have github.

the good stuff is what only somebody from there would know. the place everybody ate after the game. the light that never changes. what people call a street when they're mad at it. and a fake name for any of it, if you've got one.

## you can edit a text file

everything about a town that isn't streets and houses is in its `town.json`. change it, save it, reload `http://localhost:8000/?town=noperland`. nothing to rebuild for these:

- `streets`, the street jokes. an easy first one, a lot of them don't have one yet.
- `signs`, fake names for the real businesses.
- `places`, signs you want standing somewhere.

what goes in each one is under [write town.json](#2-write-townjson).

## you can build something

a landmark, a water tower, pines, a street paved different, more of the real town. `buildings`, `areas`, `tar` and `hooks` in `town.json` need the town built again:

```
python3 tools/town.py noperland
```

it gets the streets from openstreetmap again, and keeps the houses the town's already got. if you move or grow the box (`real` or `at`) it can't keep them, so get [the houses](#the-houses) first. then [check it](#4-check-it).

to give a building its own look, write it in `web/landmarks.js`. "the nope mill" and "the big nacho" are in there to copy from.

you don't have to ask before you start, and it doesn't have to be big. one good building is a good pull request.

# add a town

each town is its own folder in `web/towns/`. you never touch boomont's map, so nobody steps on anybody. is yours in there already? then you want [make a town better](#make-a-town-better).

| file | who writes it |
| --- | --- |
| `web/towns/lumberton/town.json` | you |
| `web/towns/lumberton/map.json` | `tools/town.py`. don't edit it by hand, it gets written over |
| `web/towns/lumberton/near.json` | the same tool. where the town is and the corners it shares with roads that are already here, for the game to know before it's loaded |
| `web/towns/list.json` | the towns that are in the game. yours goes in last |

lumberton's one of them, it's called slumbertown in the game: main street, the loop over the top of it and about 380 buildings. it's a good one to copy. start in it with

http://localhost:8000/?town=lumberton

the examples below are for one that isn't in there yet, kountze, hanging off the top of hilsbilee.

a town that isn't in the list yet gets a line at the bottom of the screen that says it's a preview, so nobody thinks it's done. boomont is still there, 69 south takes you back.

## 1. pick your box

boomont is squeezed down and your town should be too. it's full size streets, just not all of them. grab the part people would recognize. one or two square kilometers is plenty to start.

go to openstreetmap.org, hit export, and "manually select a different area". you get four numbers. they go in town.json as `real`: south, west, north, east.

## 2. write town.json

this is a whole one that builds. it's kountze, small:

```json
{
  "name": "your joke name",
  "real": [30.3670, -94.3190, 30.3770, -94.3070],
  "at": [-2900, -6950],
  "hooks": [
    { "n": "Highway 69", "c": 2, "w": 10, "p": [[-2261.9, -5612], [-2265, -5700], ["town", 30.3671, -94.3120]] }
  ],
  "mix": { "black": 25, "white": 65, "hispanic": 8, "asian": 2 },
  "zones": [],
  "streets": { "main": "your joke street" },
  "signs": [["^sonic", "sub sonic boom"], ["^walton", null]],
  "places": [["welcome to wherever", -2250, -5720, 13, 1]]
}
```

(the jokes and the `mix` in there are only to show you how it works. make your own.)

- `at` is where the top left corner of your box lands in the game, in meters. x goes east, y goes **south**, so north is a smaller number. boomont runs from -4600, -2900 to 3400, 3850, and there are towns inside that and north of it. the build tells you if yours lands on one.
- `hooks` are the roads that tie you on. `p` is the points it goes through, in the direction traffic drives. one end has to be a point that's already on the map, to the decimal. it can be on one of boomont's roads or on another town's. they're all in `p` in the `map.json` files, x then y. `["town", lat, lon]` is the closest corner in your town. `c` is the kind of road (0 freeway, 2 big road, 4 regular road), `w` is how wide in meters, `o` is one way.
- `streets` are your street jokes. real name on the left, lowercase. leave off the north, south, street and drive on both sides, the game puts them back. anything you skip uses boomont's joke if there is one, or the real name.
- `signs` are your business jokes. the left side matches the start of the real name. null means no sign. the big chains already have boomont's names.
- `mix` is who lives there, in percents, off the real census. it's who you see walking and driving. leave it out and it's the same as boomont.
- `zones` are parts of town, if you want any: `["name", x0, y0, x1, y1]`.
- `places` are signs you want standing somewhere: name, x, y, how wide, and 1 to put it on a pole.
- `buildings` are ones you want made by hand. `round` is x, y and how big around, or give it `p`, a list of corners. `h` is how tall. whatever was in the way goes. to give one its own look, put its name in `web/landmarks.js` and stand a sign with that name on it, or give it an `lm`.
- `areas` are patches of ground. `{ "k": "pines", "p": [corners] }` is a stand of pine trees.
- `tar` paves a street: `{ "North Main Street": 2 }`. 1 is new dark asphalt, 2 is the pinkish kind. works on a hook too.
- `up` on a hook makes an overpass out of it: `[2, 3]` keeps points 2 to 3 of `p` at bridge height. `rails` is extra train track, `towers` is water towers. hilsbilee has all three.
- `under` says which streets go under the loop and out the other side, if the loop runs through your town. leave it out and the big ones do. the rest stop at the feeder.

the spot where 69 leaves boomont is taken, slumbertown's on it. hilsbilee hangs off slumbertown, and the kountze up there hangs off hilsbilee.

**the fence.** there's one around the whole map (README "the quarantine"). if your town's past it, move the corners of `EDGE` in `web/border.js` out around it. `bordercheck` only looks at boomont, so nothing tells you if you forget.

## 3. build it

from the top folder:

```
python3 tools/town.py kountze
```

plain python 3, nothing to install. the first run downloads your box from openstreetmap, which takes a minute, more if the server's busy. it says what's wrong if the town sits on top of something or a hook doesn't meet a road. streets the edge of the box cut off get trimmed back to their last corner.

### the houses

openstreetmap only knows about a few buildings out in the county. in slumbertown it had 43, and the kountze up there gets 16. microsoft drew the rest from the air, and you can get those free:

```
pip install overturemaps
overturemaps download --bbox=-94.3190,30.3670,-94.3070,30.3770 -f geojson --type=building -o data/towns/kountze/houses.geojson
python3 tools/town.py kountze
```

careful, that one wants west, south, east, north. not the same order as town.json.

## 4. check it

```
node tools/drivecheck.js --town kountze
node tools/trafficcheck.js --town kountze --only kountze
node tools/towncheck.js kountze
```

the last one takes about 4 minutes. then drive around in it. `?town=kountze` on the address starts you in town, on the biggest road, looking at the most buildings. name two towns and you start in the last one. once it's in the list it only loads when somebody gets close to it.

## 5. send it

send it early. a main street with nothing on it is fine, as long as it isn't in `web/towns/list.json` it can sit there while you work. when it's ready for people, put its folder name on the end of the list, in its own pull request.

## a town past another town

that's what the kountze one is. its hook starts on a point of hilsbilee's 5th street and not one of boomont's, and that's all there is to it. the build says which town it hangs off, and that one has to be in the game too. they load one at a time as you get close, in any order.

keep the empty stretch between them short. nobody wants to drive that for real, and the map in the corner has to cover it.

## what towns can't do yet

- no aerial photo on the ground, and trees and parking lots are made up, if your town's past the edge of boomont. the ones inside the edge get the real photo from `tools/ground.py`.
- one box per folder. want two parts of town slid together? make two folders, like `lumberton` and `lumberton-south`.

need one of those? open an issue.
