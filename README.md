# boomont

drive around boomont, a small parody of beaumont, tx. the real neighborhoods, cut out at full size and slid together. the camera starts out behind the car, and one tap goes to straight down, like gta 1 and 2, where everything leans and throws shadows so it feels taller than it is. real streets, real aerial photos on the ground, real building heights and real trees.

play it: https://play.boomont.com

the website: https://boomont.com

## get it and run it

```
git clone https://github.com/ry4nolson/boomont.git
cd boomont/web && python3 -m http.server 8000
```

`git pull` gets whatever's new. there's nothing to install or build, and it doesn't need the internet once you've got it. opening index.html straight from the folder won't work, it has to come from a server.

open http://localhost:8000. hit play, or press anything.

wasd or arrows move and drive. shift runs, keep holding it to sprint. e gets in, gets out, or takes somebody's car. space is handbrake in a car, the arm in an excavator, and jump on foot. mouse aims and shoots. so do z, j and ctrl (ctrl plus an arrow switches desktops on a mac and ctrl w closes the tab on windows, so use z or j there). x punches, even with a gun out. g puts your gun away or pulls it out. l is headlights, k puts the rat rod's top up or down, comma and period are blinkers. q or 1 to 4 switch guns. t tries a mission again right after you blow it. r radio, h horn or siren, m map and gps (tap a spot, then jump there. wasd and - and + move it too, enter jumps, x saves the spot), p pause, then arrows or wasd and enter in the menu. v goes from straight down to tilted to behind the car to in the car. hold a mouse button and drag (the game never locks the cursor): in the first two it slides the view off the car, up to 150 meters, in the last two it looks around. the right button, or shift, moves the camera over instead of turning it. in the car that's you leaning. let go and drive and it all comes back. with cops and missions on, left shoots at the cursor, right drags and aims, and shift with right moves over. c looks behind you, or closer while you aim on foot. b goes close, middle, far and in the car. - and + or the wheel zooms in every view. speed pulls the camera up from wherever you left it.

it opens as just driving: you start in a car and the cops, missions, guns and pickups stay off until you turn on "cops and missions" in the pause menu (`SAVE.crime`).

**anything new has to work on the keyboard, a controller and a phone**, and go in all three lists in the pause menu. `node tools/keycheck.js` and `node tools/touchcheck.js` push all of it. on a phone, use a hold or a button that's already there before adding one.

touch: put your left thumb anywhere on the left side and push the way you want to go. the car steers itself there, and further is faster. touch steering is softer than the pad and the keys on purpose, and if you're pointing close to the way the road goes, the car follows the road (`roadAim`). sliding, braking or leaning on somebody turns the softening off. that's from up top. behind the car and in it, the stick is a steering wheel instead (`wheel` in main.js): up is gas, down is brake and reverse, sideways steers, and the middle barely does anything. barely rolling it gets the whole wheel, and jammed all the way over it turns a little harder than that, because one corner downtown is sharper than square. the camera turns with the car there, so aiming with the stick meant a thumb a little off center kept the car turning forever. test touch in both kinds of view, they don't share steering. drag anywhere on the right side to slide the view (from up top) or look around (behind the car or in it). two fingers move it over, and pinch to zoom. pushing the stick all the way on foot sprints. slide is the handbrake, it says jump on foot and swing in an excavator. hold view to look back. "more" turns view, radio, + and - into horn, headlights and blinkers, and on a pet it's talk. holding lights in the rat rod does the top. with a gun out there's a shoot button in the car and a hit button on foot, dragging the view aims, and the ammo changes guns with a tap and puts them away with a hold. "wheel and pedals" in the pause menu is the old style (`SAVE.touch`, `touchDrive` in main.js).

controller: the gta 6 default layout, xbox names. right stick looks around, click and hold it to look behind. rt and lt are gas and brake, shoot and aim on foot. a is handbrake, jump on foot, and swings the arm in an excavator. y gets in and out. b is headlights, holding it in the rat rod does the top (gta 6 has you hold d-pad left and pick it off a menu, but that's our radio). left stick click is the horn. on foot it's run, and again (or keep holding) to sprint, till you let go of the stick. on a pet it gallops. rb shoots from the car. lb puts your gun away or pulls it out, holding it goes through the ones you have, and so does y while you aim. aiming plus the right stick click looks closer. x punches. d-pad left and right are blinkers, hold left for the radio (on a pet, left swaps and right talks). hold d-pad down and hit x for close, middle, far and in the car, or use the right stick to zoom. hold d-pad right and the right stick moves the camera over. view is the map (a jumps there, x saves the spot), menu pauses. in the pause menu the d-pad or left stick goes everywhere and a presses. the right stick scrolls it, and "what the buttons do" jumps to the list. in a shop the d-pad picks and a buys. four things gta 6 doesn't have: the view from the driver's seat, tapping d-pad down to go through the views (straight down, tilted, behind the car, in the car), the right stick sliding the view in the first two, and holding d-pad right to move the camera over. d-pad up tries a mission again right after you blow it. phone, cover, crouch and ducking aren't in this game so those buttons do nothing. `pollPad` in core.js reads the pad, `padPress` in main.js says what each button does.

the free look is `lookAround` in main.js. `camBase` is the way you're headed and `camYaw` is where the camera points, so steering and walking use the first one and drawing uses the second. let go in a moving car and it drifts back after about a second. parked, it stays put.

behind the car (or you) on a phone held upright, the camera sits about a third further back with a wider lens and looks a little lower, so you're smaller, above the thumb buttons, and there's road to see. with your back to a wall it looks down at you. it's `tall` and `lowLens` in core.js, and it fades to nothing by the time the screen's as wide as it is tall. zoom works on top of it.

behind anything tall or long, the camera goes up (and back some) till you can see the road again 14 m past the front of it. that's `over` in render3d.js. it goes by the size in `VEH`, so a new truck gets it by itself, and a regular car's low enough that nothing changes. the bus used to hide about 100 feet of road.

going under a bridge, straight down and tilted both bring the camera down on a slant and move in, and the piece of bridge over you goes see through till you're out the other side. the view never turns. north stays up, because the stick goes by the screen and a push has to mean the same thing the whole way. behind the car just ducks. it's all in `web/under.js`, and the hole is `HOLE` in `web/shaders.js`, on the bridge copies of the road materials (`asphaltUp` and friends). the bridges come from the road heights, so a new overpass works by itself. a spot that needs its own shot gets a line in `PLACES`, like `{ x: -1341, y: 55, r: 40, back: 28 }`: where, how far around it, and whichever numbers from `SHOT` are different. `off: true` turns it off there. if the view's slid off the car, it comes back for the bridge once you let go. parked, or still dragging, it stays where you put it.

## the live site

cloudflare serves the `web/` folder as is, plus one small server for playing with friends and a few other things (`server/`). it watches this repo, so whatever gets merged to main goes live by itself. settings are in `wrangler.jsonc`. to try it the way cloudflare serves it, run `npx wrangler dev` from the top folder.

## playing with friends

pause menu, "play with a friend". that makes a link like `/?with=kq7mzt4wpa`. anybody who opens it lands next to you, up to 8 people. you see each other drive, walk around and ride maloo or moon, and your cars can hit each other. everybody's name floats over them, and "name friends see" in the pause menu is yours. "go to" in the same menu puts you next to somebody. everybody gets the same weather and the same clock.

traffic, people on the street, cops and missions are still each person's own, so your friend might swerve around a car you can't see. you can't shoot each other or ride in the same car yet.

`server/room.js` is one small room per link, on cloudflare. it passes messages along and keeps nothing. `web/net.js` is the rest:

- your phone runs your car and nobody else's. it sends where you are 15 times a second (twice a second parked), and everybody else draws a stand in, moved up to where you ought to be by now.
- the stand ins sit in `cars` and `people` like anything else, with `away: 1`. our traffic goes around them. nothing on this end gets to drive, hurt, steal or delete one. if you add something that changes a car or a person, skip the `away` ones.
- when two cars hit, each phone works out its own car, so it feels instant on both ends. if only one of them saw it, it tells the other.
- what comes in is from somebody else's phone. `where` and `words` check all of it before using it.
- if you change what gets sent, bump `V` in net.js. an old copy gets told to reload.
- no server, no friends, no signal: the game doesn't care. it keeps trying in the background and you keep driving.

to run it at home: `npx wrangler dev` from the top folder, then open the link in two windows. plain `python3 -m http.server` still runs the game, just without the server. `node tools/friendcheck.js` does the two windows for you: it puts two copies in one room, makes them crash into each other, get out, lose the connection and come back, with and without lag.

## the address

the game is at play.boomont.com. cloudflare hooks that up from `routes` in `wrangler.jsonc`. the first address, boomont.beard.workers.dev, has to stay on: links to it are all over the place, and it's where everybody's old save is. opening it sends you to the new one, unless the new one isn't answering, then you just play there.

a browser keeps saves apart by address, so a new address would start everybody at zero. the little script at the top of `web/index.html` fixes that. the first time you open the new one it goes to `/carry` on the old one, which hands your save back, and it remembers it did. one trip, once. if the old address doesn't answer it skips it and tries again next time, three times at most. it only takes a save it asked for, so nobody can send you a link that swaps yours out. played at both? it keeps the one that's further along. the old address keeps its copy.

`node tools/movecheck.js` pretends to be both addresses and checks all of that. under a minute.

## the website

https://boomont.com (boomont.netlify.app still works too). `site/` is the page about the game, plain html and css, no build step. it's separate from the game: the game is `web/` on cloudflare, the site is `site/` on netlify, set up in `netlify.toml`. netlify only rebuilds when something in `site/` changes. the game's address is in `site/play.html`, `make.html`, `watch.html` and `friend.html`, the little pages that send you there. `/watch` is the demo, and `/play?with=code` drops somebody in a friend's town. the friend button makes that code the same way `web/net.js` does, so if the rules for a code change there, change `site/drive.js` too.

the controller with all the labels is `node tools/padpic.js`, and with a file name on the end it makes the picture for facebook. if a button changes, change it there too and run it.

the video at the top is bits of the demo. the calls in `site/sound/` are recordings from `web/voices/` stuck together, so if monica's lines change, redo those.

the front page and the game share one preview picture, `site/img/share-hell.jpg`. the rest have their own, see "link previews".

to look at it: `cd site && python3 -m http.server 8001`.

## the folks page

`boomont.com/folks` is everybody people made that ryan said yes to, with their picture and what they say. `site/folks.html` and `folks.js`.

- **who's on it** comes straight from the game's server (`/folk/all` in `server/folks.js`) every time somebody opens the page. a yes on ryan's page puts them on it and a pull takes them off, a couple minutes at most, and nothing gets rebuilt. nobody who's waiting or got a no is in there.
- **the pictures** are the real game. `tools/portraits.js` stands each one in the lot where you make them, same camera for everybody, so a tiny one looks tiny. github does it (`.github/workflows/folks.yml`): it asks who's in every 20 minutes or so, takes the ones it doesn't have, throws out anybody who's gone, and leaves them on the branch called `folks`. netlify hands them out from there (`netlify.toml`). github's timer isn't much of a timer. it didn't go off once in the first four hours, so this is the backup. to run it by hand, it's the `folks` job in the actions tab.
- **a yes takes one right then.** ryan's page (`door.js`) is already drawing them, so it swings the camera around, takes the picture and sends it to the game's server (`/folk/pic/` in `server/folks.js`, his key only). same camera as the github one. the folks page looks for github's first and uses this one if there isn't one yet. if it doesn't take, they're still in. it goes away when they do.
- when anything about how people look changes (`PARTS` in `portraits.js`), everybody gets a new picture after the merge.
- a picture's named after the look, those sixteen letters. no names on github.

to try it: `node tools/portraits.js --from some.json --out /tmp/pics`, and some.json is a list like `[{ "look": "0202000055", "name": "bo", "lines": [] }]`. about 10 seconds a person without a graphics card. it needs playwright and three.

## link previews

the picture and words that show up when somebody pastes a link. every page has its own.

- the site's pages have theirs at the top of the html.
- `boomont.com/play`, `/make`, `/watch` and `/play?with=code` are tiny pages in `site/` with the tags on them and a script that sends you to the game. they were redirects, and facebook's post box came up blank for those, even with its debugger saying it was fine. the words are the same as in `server/cards.js`, change both.
- the game's plain address has its at the top of `web/index.html`. `/make`, `/watch` and `/friend?with=code` on play.boomont.com are the same game with those tags swapped by the server (`server/cards.js`), because facebook reads the page and never runs it. a script at the top of index.html turns them into `?make=1`, `?demo=1` and `?with=code`.
- while somebody's making a person the address says `/make`, so copying it out of the browser gets the right picture.
- pictures are 1200x630 jpgs in `site/img/share-*.jpg`. a new picture needs a new file name, facebook keeps the old one.
- don't put `og:url` on anything with a code in it. facebook sends people there instead, and the code's gone.

`node tools/cardcheck.js` reads every page the way facebook does, then opens them for real. under a minute.

### the same pages on both addresses

anything you can type after `boomont.com` works after `play.boomont.com` too, and the other way around. it sends you to wherever the page really lives.

- `/make`, `/watch`, `/play` and `/friend` end up in the game. `/map` ends up on the website (`web/map.html` sends you over). `/numbers`, `/songs` and `/localart` end up on the game's address (lines in `netlify.toml`).
- a new page needs both. if people will share it, the other side gets a tiny page with the same tags on it, like `web/map.html` or `site/make.html`, not a redirect. see above for why.
- `web/_redirects` is only for a slash on the end, `/make/` and so on.
- `node tools/cardcheck.js` complains if one side has a page the other doesn't.

### the map on the website

https://boomont.com/map/ is the game's big map, and it keeps itself up to date. nobody has to touch it when a street or a store goes in.

- after every merge that touches `web/`, github runs `node tools/atlas.js` (`.github/workflows/map.yml`). it opens the real game with every town loaded and writes down the roads, buildings, water, street names and every place that gets a name on the big map. about 10 seconds.
- that file goes on a branch called `map`, all by itself, one commit that gets replaced every time. don't merge it into anything. netlify hands it out as `/map/live.json` (a line in `netlify.toml`), so the site doesn't get rebuilt and no credits go to it. a merge shows up in 5 or 10 minutes.
- if a town's missing or the game throws an error, it doesn't write anything and yesterday's map stays up.
- `site/map/map.json` is a copy that ships with the site, for when the live one doesn't answer. `node tools/atlas.js` makes a new one.
- `site/map/map.js` draws it, and draws the picture of it on the front page too. "start the game here" is a `/play?at=x,y` link.
- the family's houses (`HOMES.LABELS`) are left off on purpose. jobs aren't on it either.

`node tools/atlascheck.js` opens it on a computer and a phone both ways and drags, pinches, searches and taps it. under a minute.

## updates

`web/changelog.md` is the whole thing: the changelog, the "what's new" list in the game, and the version number. update 57 is a list with 57 lines on it. every change somebody would notice gets a line at the top of today's list, in the same pull request.

`web/update.js` looks at the live copy once the title's up (the list's 50 kb and growing, so it can't be in the download before you can play), every five minutes, and when you open the menu or come back to the tab. more lines than the one you're playing means there's an update. it says so once, puts a button in the pause menu, and never reloads by itself.

- money, missions, spots and settings are always saved (`SAVE` in core.js, `gtb-save` in localStorage). an update doesn't touch it. **don't rename what's in there or change what it means**, or somebody loses their money. new things are fine, give them a default.
- hitting the button packs up where you are too: spot, car, dents, pet, health, guns, time of day, and the last mission's checkpoint (`gtb-back`, good for half an hour). it goes back when you press start. a car or a mission that isn't in the game anymore gets skipped, and if there's a building where you were you're on the closest street.
- it won't go in the middle of a job or with cops on you, same as jumping on the map. no signal and it doesn't reload.
- traffic, weather that's halfway through and what you broke start over.

`node tools/updatecheck.js` plays the game, puts out a new version, takes the update and checks all of that came back. a bit over a minute. run it after touching update.js, `SAVE`, or what a mission's checkpoint keeps.

## on the home screen

the install button is on the title screen (phones only, till you've opened it once) and in the pause menu. `web/install.js` runs it, `web/app.webmanifest` is what phones read, and the icons come out of `python3 tools/icons.py`.

- android and chrome on a computer have a real install prompt. chrome won't hand it over till you've tapped something and been around half a minute, so before that you get the steps for the browser's menu.
- iphones don't have a prompt, so it says where to tap in the share menu. an iphone also gives the icon a save of its own, separate from safari's. so while the steps are up, your save is on the address (`?home=`), the icon remembers that address, and the first time it opens it takes the save. after that they're two separate saves. that's why iphones don't get the manifest: it has a start address in it that would beat ours.
- links opened inside facebook and apps like it can't install anything, so it says to open safari or chrome.
- there's no service worker, on purpose. nothing's kept on the phone past the normal browser cache, so an installed copy gets updates like everybody else, and it needs the internet.

`node tools/installcheck.js` pretends to be all of those phones. about a minute.

## on a handheld

for the powkiddy x55, and maybe other little linux ones with the same chip (rk3566). they don't have a browser, so the game brings its own. it's made for rocknix, and not tried on anything else.

`tools/handheld/pack.sh <out folder>` makes `boomont-handheld.zip`. unzip it, and put `boomont.sh` and the `boomont` folder in `ports` on the games card. the whole game's in there, so it plays with no wifi.

- `main.js` is the program: a window, the game's files, and a log. hold select and start for two seconds to get out.
- `boomont.sh` starts it. there's a few ways to get to the graphics chip and no telling which one works, so it tries them in order, skips any where the cpu ends up doing the drawing, and remembers the winner.
- `log.txt` ends up next to the game. it says which chip it found, the frame rate every so often, and how much memory's left.
- the game gets opened with `?tiny`, which you can also try in any browser. it's `tinyPaint` in shaders.js (sun, one shadow, street lights and that's it), five lower graphics levels, less traffic, and straight down to start.
- updating it is making the zip again.

## moving a save to another device

"move your save" in the pause menu, and "already got a save?" on the title when there's nothing saved yet. one device makes a six letter code, you type it on the other. `web/move.js` is the screen, `Saves` in `server/room.js` is the shelf it sits on.

- the code's good for a week, as many times as you want. it's a copy, so the first one keeps its save and the two don't keep up with each other.
- it asks before it replaces a save with anything in it.
- volume, camera, graphics and touch settings stay behind (`STAYS`). anything new you put in `SAVE` goes along by itself, so if it's about the device and not the player, add it to that list.
- the server doesn't know whose save it is. it slows down anybody guessing codes: 30 tries in ten minutes.
- `/save/` only answers on the live site and `npx wrangler dev`. a plain file server or a pull request preview says it can't get through.

`node tools/carrycheck.js` moves one from a pretend phone to a pretend computer on a local server. under a minute.

## counting

how many people play, how long, what they're on, which missions they take, beat or quit, and which little games they play. it's tallies and nothing else: no names, no ids, no cookies, no addresses kept. there's no way to look at one person, on purpose, because kids play this.

- `web/count.js` sends them from the game, `site/count.js` from the website, `server/count.js` adds them up, one row a day. days are beaumont days.
- the phone remembers the last day it played, so it can say "one more person today" without the server knowing it's the same phone.
- time only counts while somebody's really playing. paused, in another app, or three minutes parked without touching anything doesn't.
- only the real game counts. your copy, pull request previews, robots and the demo don't. `?count` on a local copy turns it on, for testing.
- **who leaves before they play**: `page` goes out from the top of index.html before anything loads, `open` is the title coming up, `start` is hitting play, and `play` is after you've picked somebody. the `w` ones are how long the loading took. until 2026-12-30 anybody who quit waiting never got counted at all.
- **how far new people get**: `n.` and then play, move, call, job, gator or cam, once each, only for somebody who's never played (`S.rookie`, pick.js).
- **who comes back**: the browser keeps its own first day (`gtb-been`) and says `b.0` the first time somebody plays, then `b.3` if the first time they're back is 3 days later. once each, 30 days at most. the page works back to the day they started, so it can say how many of that day's new people came back within a week. a day that hasn't had its week yet is striped and stays out of the total.
- **how many times they've played**: `t.1`, `t.2`, `t.3`, `t.6`, `t.11`, `t.26`, sent when somebody gets to that many. closing it for half an hour makes it another time, a reload or an update doesn't. anybody who played before 2026-12-31 is marked `old` and stays out of both, there's no telling when they started. safari can clear a site you haven't been to in a week, so some iphones that come back look new.
- **what they play with**: `c.touch`, `c.keys`, `c.ps`, `c.xbox` or `c.pad` (any other controller), once a game for each after ten seconds of really using it, and `c.any` once for the game, so percents have something to be out of. a phone with a controller is a controller. the controller's name gets looked at in the browser and stays there. plenty of off brand ones say they're an xbox.
- **what they're on**: `o.` is iphone, ipad, android, mac, windows or other, `u.` is the browser, and `a.` is the app if they opened it inside one (`inApp` in index.html). `in.` and `out.` are page, open, play and m1 again, split by inside an app or not, so you can see if those lose more people. none of it's a phone model or a version, on purpose.
- **how smooth it runs**: `v.` and the kind of thing, then `n` (games), `fps` (added up, so divide) and `slow` (under 25). it's the first minute of playing, or whatever there is if they quit after ten seconds. `v.app` is the ones inside an app, on top of their own kind.
- **playing with friends**: `f.link` is somebody making a link, `f.open` is somebody opening one they got, `f.2` to `f.5` go out once each when a game gets to that many people (5 is five or more), and `f.sec` is the time spent in there with somebody. everybody in the room counts for themselves. the link's code never gets sent.
- the server only takes what's on its list (`OK`). a new thing to count goes there, in `web/count.js` and on the page. a new mission counts by itself.
- **the little games** (pool, hoops, golf and so on): `GAMES` in `web/count.js` is the list, and the names on the page come from there. for a new one add a line, then call `COUNT.game("its id", "go")` when a round starts and `"won"`, `"lost"` or `"quit"` when it ends. if you can't win it, `COUNT.game("its id")` is enough. the server and the page don't need anything. a game played inside a mission doesn't count, the mission does.
- **who they play as**: `p.` and who it is, then `go` (a game, ten seconds of being them, once for each if they switch), `who` (one person, once a day on each phone) and `pick` (they went over to that one in the lineup on purpose). the lineup starts on ryan, so his `go` has everybody who only hit play in it, and `pick` doesn't. all the homemade ones are `p.mine`, and nothing about them gets sent. somebody new in the lineup counts by themselves.
- **local songs**: `s.` and the song's id, then `go` (a listen, thirty seconds of it), `all` (the whole thing) and `who` (one person, once a day on each phone). `listened()` in audio.js adds up time really heard, so the radio off, the volume at zero, paused, or parked three minutes with nobody there doesn't count. only ids get sent, the page gets the names from `/song/live`.
- **the characters people made** are on the page too, the ones ryan said yes to. a look is only sixteen letters, so the page opens the game out of sight with `?snap` and `web/snap.js` takes their pictures. the device keeps them a week. that doesn't count as somebody playing.
- **day by day**: everything on the page is a column a day, `by()` in `web/numbers.html`. percents are out of that same day, so a busy day doesn't look like a better one. today's striped because it isn't over, and days before something got counted stay empty instead of zero. when a change ought to move the numbers, add its day to `CHANGED` and it gets a dashed line.
- the page is `/numbers`, and it needs a key on the end of the link. ryan's got it. the repo only has a scrambled copy (`LOCK`), and changing that shuts off the old link.

`node tools/countcheck.js` plays the game against a local server and checks the math. about three minutes.

## when it won't load

one file that never showed up used to leave you on the black screen forever, with nothing saying why. now the page has its own little script (`LOAD`, right in index.html so it can't go missing) that watches everything come down.

- anything the game needs before the title comes through `LOAD.get`, not `fetch`. it gives up on a file after 15 seconds of nothing at all, tries three times, and goes around the browser's saved copy after the first. use it for anything you add that boot waits on.
- a web page where a file should be (a router's sign in page, say) counts as not getting it.
- if a script or the map can't be had, it says which one and puts up a try again button. the button gets fresh copies of every script first, because a refresh can hand you the same broken one.
- pictures, people and photos can be missing. the game starts without them, like before.
- if the graphics card quits while you're playing, it packs up where you were, the same way an update does, and the button puts you back.
- three.js and the letters live in `web/lib/` and `web/fonts/`. they used to come from other sites, and if one of those was slow you got a plain black page.

`node tools/loadcheck.js` breaks it all of those ways, about two minutes.

**the art on it.** seven scenes in `web/art/`, one at a time, drifting in and out with a little tilt. each comes in three shapes: `wide` for a phone on its side, `full` for a computer, `tall` for a phone held up. the pictures were drawn wide, so tools/art.py paints more sky over the tall ones and puts the name up there. `ART` in index.html runs it, right after `LOAD`. it asks for one picture at a time and tells the browser everything else goes first. if one takes over 2.5 seconds to get here, or you've got data saver on, that's the last one. so slow internet gets one picture and not seven.

- swap one: put the new png in a folder with the others under the same name and run `python3 tools/art.py folder`. it cuts all three shapes. the full size ones aren't in the repo.
- add one: a line in `SCENES` in tools/art.py and its name in `ALL` in `ART`. if somebody's head is right up against the top, put it in `HEADS` too, and clouds or smoke that run off the top go in `CUT`.
- `node tools/artcheck.js` looks for bare corners on ten sizes of screen, about half a minute.

**half a screen.** the picture goes by the size of the box it sits in (`#gl`), not by `innerWidth`. turn an iphone, or open the game in an app that slides it up, and the page can say "resize" while the numbers are still the old ones, with nothing after that to fix it. `node tools/turncheck.js` turns a phone with late numbers, about 20 seconds.

## how to help

found something broken? open an issue. say where you were (the street name on the screen is enough) and add a screenshot.

from nederland, port arthur, orange, lumberton or anywhere else around here? your town's in the game and it needs you. [here's how](CONTRIBUTING.md#make-a-town-better), no code needed.

want to fix it yourself, or add a town that isn't in yet? CONTRIBUTING.md has how, the checks and the rules. names and jokes are all in `web/names.js`.

## license

the code is mit, see LICENSE. that's only the code. the map data, photos, textures and people came from other places and keep their own licenses. CREDITS.md has the list.

## what's in it

- day and night, storms, wet roads, headlights and street lights, bloom, shadows. three.js. models and textures are generated in code, the ground is real aerial photos.
- on foot, carjacking, fists and guns, car damage and fire, up to five stars, cruisers, roadblocks, swat, a helicopter, busted and wasted.
- cops miss, and the faster you're going the more they miss (`sights` in game.js). they take turns too, `GAP` is the least time between any two police shots by stars. cars and walls stop bullets, theirs and yours. what they hit by accident gets scared or scratched, not killed. nobody shoots till 3 stars. `node tools/aimcheck.js` tells you how many seconds you last.
- how hard the cops come at you is one line in game.js, all by stars: `COPS` how many, `MORE` seconds between new ones, `PUSH` how many get right up on you while the rest hang back, `TOP` how fast they go, `TAIL` how long one stays on you before it falls back, `LOSE` how long you stay out of sight to drop a star. a cop that hits you backs off for a few seconds. they drive to where they last saw you (`think`), not to where you are, unless a job has `S.lockHeat` on. fender benders only get you to 2 stars (`little` in `crime`). the helicopter's at 4. `node tools/chasecheck.js` is a so-so driver with a late, wobbly thumb trying to get away, `--sit` is how long you've got if you just stop.
- paint shops clear your stars. pawn shops sell guns, four of them, the blue dots with a pistol on the map. both sit where osm says those businesses are. the pawn shops are on the map with cops off too, and tell you to turn on "cops and missions" if you stop at one. `node tools/guncheck.js` tests that.
- raised overpasses, from the osm bridge tags. you can drive over and under. a bridge is a lid, a bottom and two sides, and the low end of a ramp is walls down to the ground with nothing inside, so every end and every gap in a rail needs something across it or you see sky through it from underneath. that's `plug()` and `belly()` in `web/world.js`. run `node tools/bellycheck.js` after touching either one, or a bridge. it stands under all of them and looks for holes. where there's a rail and where there isn't is `railsOf()` in `web/core.js`, and cars hit whatever it says.
- traffic that keeps right and obeys the real signals and stop signs. people on sidewalks.
- sixteen missions. ten come from local news stories: porch gator, good boy, under the limit, copper season, pop the wheel, dry town, not my barrels, leverage, beeline, it ain't that deep. action shots, past due, clean getaway, bad hair day and 30 minutes or less are made up. boudin & backroads is ryan's, he wrote the whole script. how they work is under "the missions".
- three radio stations with real songs, and real recordings of engines, tires, sirens, crashes and rain.

## the code

plain scripts, loaded in this order, all in `web/`:

- `names.js` every parody name, all in one place, plus the parts of town. it's ryan's list, word for word. null means no sign
- `refinery.js` the effoff refinery: racks, towers, tanks, flares
- `fit.js` how the game fits itself to a slow phone or a small one, and remembers it
- `lod.js` makes the simple versions of cars, people and props for when they're far off
- `far.js` everything past the blocks around you
- `places.js` olson's garage, olson labs, the far left, sign designs
- `localart.js` local art on billboards, walls and traffic boxes, and the boxes. `artspots.js` where it can go
- `flags.js` flags, pennants, for sale signs and billboards. `tall.js` water towers, and the interchange they started building
- `lines.js` everything said on the 911 radio, monica, carolyn, the callers and the units. calm, kind, never cusses. never the butt of the joke
- `monica.js` when it gets said, on the scanner station, in a car or on foot, and in chases. `node tools/scannercheck.js` tests that. now and then she thinks it's her son. that's `SON` in lines.js, it goes on the end of a regular call, five minutes apart at least, and only when you're playing as ryan or nobody special. `TRAIN` is the one for when a train stops you on the way to the vet, once a train, said from missions.js. `GATOR` is after porch gator pays out: `bye` on a mission is who says what, and which job it points at. it's skipped if that job's done
- `holidays.js` monica on about 40 holidays, each on its real day by your own clock, plus a few lines for the gator job, the saucer and the scanner. loaded after the title. `web/voices/spare/` is the recordings. they were made by hand and that voice is gone, so don't change the words. the ones that go by the moon are a table through 2035. `node tools/holidaycheck.js` tests it
- `showtalk.js` monica on the new year's eve fireworks: before, during and after the show, and complaints about everybody else's. it reads the show's clock in one place, `show()`. `web/voices/fireworks/` is the recordings, made by hand the last day that voice was around, so don't change the words. `node tools/showtalkcheck.js` tests it
- `callouts.js` monica on what's going on around you: sinkholes, road rage, riding on roofs, the three grandmas and the saucer. it only watches those files. only on the scanner station, five minutes between two about the same thing, never on a job or with cops on you. `web/voices/last/` is the recordings, made by hand the last day that voice was around, so don't change the words. `node tools/calloutcheck.js` tests it, about a minute.
- `spoken.js` everybody else talking in the missions. it's the list of every line that got recorded, and when one of them comes up on the screen you hear it. `web/voices/jobs/` is the recordings. see "everybody talks"
- `voices/` the recordings. made by `tools/voices.js`, which only redoes the lines that changed. how each line is read is in `tools/voices/acting.txt`, who reads it is in `tools/voices/cast.json`
- `towns.js` loads the towns around boomont when you get close and lets them go when you leave, see "the towns"
- `core.js` map loading, collision grid, road lookups, input, saves
- `people.js` the people: loads people.json (the overalls and the nice dress are in crew/ and come down right after the title, `crew.js`, because the first download's full), works out everybody's bones each frame, draws them
- `guns.js` the pistol, smg and shotgun, and how each person holds one
- `textures.js`, `models.js`, `shaders.js` surfaces, meshes, materials
- `world.js` builds the city in 250 m blocks as you get near
- `homes.js` is the places people asked for by name (the school, NotOK, the houses)
- `bookem.js` is book 'em stan, the comic shop, and its signs
- `dudds.js` is dudd's, the liquor store on felon, and its signs
- `lockedup.js` is dr. lockedup, the closed clinic on the other end of dudd's strip
- `brutus.js` is big brutus, the pizza place between them with the hole in the front
- `eleventh.js` is the corner of 11th hour and i-10: famished hamish's and the whispering overpass apartments
- `booth.js` is all your bad sides, the 360 photo booth, and the camera move that goes with it
- `colon.js` is the colonoscopy, the strip mall with the columns, and aspartame's downtown, where the boss eats
- `crowbar.js` is the boomont crowbar club: the picket line, the gold statue, the crown and prying it off
- `hoops.js` is raunchy park and the middle court at the sports complex: the ball, who's on the court and the game you play against them
- `ballin.js` is how everybody moves with a basketball, down to which way their palms face
- `brawl.js` is the two bars, lil' woozy's and poor decisions, and the fights in their parking lots
- `dance.js` is gator dance co: the building, the signs and the show
- `jungle.js` is big mama's plants: the picture sheet they're cut from and how each one grows
- `colossus.js` is the giant coming out of the roof behind the skeleton yard, the skull you park under and the sand worm
- `photo.js` streams the aerial photos, `yard.js` is the skeleton yard and the house behind it (lights and hats change by month), `bones.js` is the sculpting tools it's made with
- `sky.js` the real sunset and the real weather
- `render3d.js` lights, camera, weather, particles, the frame itself
- `bulbs.js` finds where every car's lights are, off the car itself
- `traffic.js` hands traffic over to the rust, which does the driving. `rust/logic` is routes, lanes, corners, right of way
- `parking.js` pulling out of parking lots and into them
- `doors.js` car doors, and climbing in and out
- `npc.js` people, and what shows up on the road and when
- `near.js` loads the rust and tells it where everybody is. see "the rust part"
- `game.js` driving, walking, guns, cops, shops
- `bikes.js` dirt bikes, quads, motorcycles, and whoever's sitting on one. `riders.js` is where they ride
- `detour.js` the gps that keeps sending you down pinch-my-ass
- `audio.js`, `hud.js`, `missions.js`, `nudge.js`
- `pops.js` where messages go when you're driving on a phone, see "popups"
- `gore.js` blood on the screen when you're hurt. it starts under 50 health (`FINE`), which is as far as you heal by yourself (`heal` in game.js: nobody hits you and no cop sees you for 8 seconds, then 4 a second). food, hearts and the hospital do the rest and a fresh hit throws extra that runs off. it's one flat canvas under the buttons, out of the middle of the screen, drawn again only when it changes. the bar under the little map is the exact number: green, orange under 60, red under 30. a vest gets its own blue bar while you've got one. `node tools/gorecheck.js` checks it at three sizes in about half a minute
- `tags.js` where every name goes on the big map, so none of them land on each other, a marker, a button or the edge. hud.js hands it the dots and draws what comes back. jobs and big places pick their spots first, the small shops fit in around them. big means it's in `BIG` in places.js: a big place, one a job goes through, or somebody's house. a new shop needs nothing. a name with no room is just its dot till you zoom in, and the dot still taps. `node tools/mapcheck.js` checks all of it at four screen sizes in about a minute, `--shots folder` saves pictures
- `guide.js` the gps route on the road itself, and the next turn floating over it. hud.js picks the route (`findRoute`), this puts it in the right lane and draws it. it's glowing orange for everything. on the minimap purple is a spot you picked and yellow is a job. if a place is in a parking lot or down a dirt road, the route goes in after it, but only close to the end, so nobody gets sent through a lot as a shortcut. the sign says where it's going (`HUD.going`), and no route means no sign. `node tools/guidecheck.js` checks that in about 15 seconds
- `bump.js` what's solid, what breaks, and how things fall over
- `hop.js` jumping: onto things, over them, and standing on top. see "jumping"
- `wreck.js` car parts coming off
- `shop.js` makes the close up cars and the skeleton yard on a spare core
- `salon.js` makes hair, faces and cut up shirts for the people folks made, on a spare core
- `first.js` is `?first`, it records the first 30 seconds on a real phone
- `crew.js` the one of a kind people, and maloo and moon
- `pick.js` who you are, and the screen that asks
- `purse.js` sara's disco ball purse, and her lawn chair at HELL
- `swat.js` sara getting up out of it to hit people
- `burst.js` shoppers catching fire at HELL's doors
- `picker.js` the guitar player in the median on downleaux: his guitar, how he holds it, his songs and what he says. it comes down after the title's up
- `namer.js` the guy out front of the hospital who can't quit singing: what he says, his songs and his dancing. it comes down after the title's up
- `rage.js` road rage: who gets mad at you and what they do about it. it comes down after the title's up
- `ex.js` the ex: when they call, what a good day and a bad day do, their car, what they say. it comes down after the title's up
- `santa.js` the dancing guy's santa suit. it only downloads once you're playing
- `suit.js` the green thing, the fuzzy costume with lips you get for bad hair day
- `wear.js` ryan's shirts and shorts
- `cats.js` the cats that live at three of the houses
- `cows.js` the cows in the pen at NotOK. loaded after the title
- `dogs.js` the dogs people walk
- `things.js` grills, shopping carts, hydrants, trash cans, sheds. the small stuff
- `bees.js` the swarm in the mission beeline. loaded after the title
- `aliens.js` the saucer, who's in it, and the ones already living here
- `perks.js` tacos and car washes
- `awful.js` awful house, the diner that never closes. three of them, two across i-10 from each other and one on downleaux
- `bumholds.js` bumholds, the onion ring place. all 17 of them
- `crawdad.js` the crawfish guy and his stand
- `plaza.js` pretty flat skate plaza, downtown
- `hydrant.js` hot flash, the giant leopard print fire hydrant downtown
- `plug.js` the shameless plugs for the real shop: the giant one downtown, two interstate boards, the buttons. loaded after the title
- `dip.js` where college goes down under mlk: the hole, the walls, the water, and the people who drive into it
- `range.js` family fun range, the three gun ranges the city put in the parks
- `shack.js` the shack out by the bayou, the signs, and aaron, who wants you gone
- `gigs.js` real local songs for the stages
- `tornado.js` the tornado, the music place on 11th hour. the building, the stage, the band and the crowd
- `fraud.js` fraud park: the arena, the exhibit hall, the pavilion, the cattle barns and the fair
- `butch.js` the butch llamas football center, and the game that's always going on in it
- `lettering.js` big block letters for roofs and fields, made out of flat strips so they don't take up a picture. and the one small sheet of signs both of those places share
- `crockpot.js` crockpot street downtown. the bricks, the arches, the five buildings, the stage and what the doors do
- `drag.js` the lot for 11th hour drag, the car show. `dragshow.js` is the cars, the people and the burnouts
- `flicks.js` the two movie theaters, bollywood theatres and twinkletoe flix. the buildings, the signs, what's playing
- `badisons.js` badisons, the bar on downleaux. the building, the patio and the guy with the guitar
- `ish.js` tempted'ish, out on college dropout. the outside, the sign and what falls over
- `loiter.js` no loitering, the lot on 11th where everybody people made hangs out: the signs, the couches, who gets which spot and how they sit. it loads after the title
- `queen.js` queen mary's, the pub at the top of 11th hour: the building, the lot, the barn next door and the cue in the rock
- `reup.js` where boudin & backroads happens: hella big road and the trap house, the boudin store out on 90, the cut-through, the dirt road and ray's. `boudin.js` is the mission, the people and everything they say
- `pizza.js` 30 minutes or less, the pizzas on the roof, the potholes with orange circles, and delivering for cash after
- `lumber.js` where the two rival lumber yards on college dropout are. `lumberwar.js` is what they look like and the war
- `pool.js` 13 break, the pool hall on college dropout. the building and the front door
- `rack.js` the pool table in there: how the balls move, who you play, the rules and the picture. it only downloads once you're playing
- `badmonth.js` the badmonth tire plant, out on i-10 headed to houston
- `bigsign.js` the big BoOmOnT sign and the visitors center behind it, across the street from fraud park
- `unhinged.js` boomont unhinged high af, on fuhgett about it by 4th
- `buttskin.js` buttskin brewing, in the corner between hyena's and lil' woozy's. the building, the patio and the deer
- `danile.js` the delivery station on walden, the vans, and what the boxes look like
- `yourex.js` the yourex terminal out on washyursister
- `pipeyard.js` the plumber's crack supply on mlk: the building, the fence, the pipe and the sign
- `sports.js` the boomont sports complex on college dropout: the courts, the fields and the golf center
- `hospital.js` lack of medical center, the hospital between mlk and 11th: the buildings, the streets inside it, and the bays the ambulances live in
- `golf.js` hitting balls at the golf center. it only downloads once you're close
- `league.js` everybody playing at the sports complex. same deal, only once you're close
- `playball.js` is you playing pickleball and softball there
- `showroom.js` the one out on the feeder: the toilets, the bathrooms, the appliances and the huge toilet
- `drops.js` what you see when a delivery truck stops: the driver, the uniform, the boxes and what they say. the thinking's in rust
- `linemen.js` the power company: the bucket truck, the crew, and the street lights going out when you knock a pole down. it comes down after the title's up
- `rescue.js` the ambulance and the fire truck: where they go, who rides in them, and what they do when they get there
- `trains.js` the freight line, the crossings and what happens if you race it
- `stupid.js` the light at 11th and washyursister, and cars in two pieces
- `digger.js` the excavators, what they look like and what the arm does
- `tamale.js` the tamale truck and its fifteen flags
- `trucks.js` the six food trailers and the old green taco van
- `calder.js` everything growing on, leaning over or falling into calder, plus the shops and the tower
- `grandmas.js` three grandmas at the wrong house, and the doorbell camera that caught it. loaded after the title
- `oils.js` the lady who can't believe they're sold out of essential oils. loaded after the title
- `goth.js` L, out front of the skate plaza
- `fans.js` four people who asked to be in the game, the dancing guy, and the guy at the door at tempted'ish: where they stand and what they say
- `groove.js` how the dancing guy dances, his song, his boombox and the furniture store behind him
- `skates.js` the roller skater, her skates and how she moves
- `flop.js` how anybody comes off a motorcycle or gets hit by a car, shot or blown up. loaded after the title
- `fists.js` how anybody fights: the stance, the feet, four punches and getting hit
- `corky.js` the councilman, his posts, and where he stands
- `sinkhole.js` the street caving in, who falls in, and the wrecker. it comes down after the title's up
- `trailers.js` 18 wheelers, everything that gets towed, and the hitch. it comes down after the title's up
- `fireworks.js` new year's eve: the illegal ones all over town, the show downtown at 8, the banner and its button, and effoff's flares. it goes by beaumont's clock and does nothing the rest of the year. `window.SHOW` says how long till it starts. `?fireworks` in the address plays it now. it comes down after the title's up. `node tools/fireworkscheck.js` tests it swipe the banner away and it stays gone till next year (`SAVE.fwk`).
- `posted.js` the cop who parks by the road and tells you fireworks are illegal while they go off behind him. `SPOTS` is where, `BITS` is what he says, `lean` is how he hangs out the window. `DAYS` is when, by beaumont's calendar: new year's eve and new year's day. put `"7/4"` on that list and he's back for the fourth, with his own fireworks. it comes down after the title's up. `node tools/postedcheck.js` tests it, half a minute
- `ron.js` the mayor, his truck and his ribbons
- `boards.js` the message boards over the interstate
- `beard.js` the "itchy?" billboards, and what the whole game turns out to be. spoilers
- `four.js` the big 409s on the roofs, and 4:09
- `install.js` the home screen icon: the install button, and where to tap on an iphone
- `move.js` taking your save to another device with a code
- `update.js` updates and the what's new list, `changelog.md` is the list
- `looks.js`, `faces.js`, `grow.js`, `locks.js`, `crop.js`, `fine.js`, `parts.js`, `make.js`, `door.js`, `guests.js` people folks make themselves, see "making yourself". `door.js` only downloads on a browser that has ryan's key. the server half is `server/folks.js`
- `snap.js` takes pictures of the characters people made, only for the numbers page
- `count.js` counts how many people play, never who. `numbers.html` is the page that shows it
- `net.js` playing with friends. the server half is `server/room.js`, outside `web/`
- `life.js` birds, falling leaves, sprinklers, roof steam, bugs in the street lights
- `under.js` what the camera does when there's a bridge over you
- `cockpit.js` the view from the driver's seat
- `seats.js` what you see through the windows of everybody else's car: seats, a wheel, a driver
- `glide.js` the ride from one view to the next when you hit v. `setCamera` in render3d.js says where a view wants the camera, this eases there. `W` is how fast (8.5 is about half a second)
- `stress.js` the stress test, not even downloaded unless you ask for it
- `movie.js` drives the car and points the cameras for the demo and the stress test. it finds its own way through town. the stress test's scenes are a list at the bottom
- `demo.js` what plays when nobody's touching the title screen. scenes are a list in the middle
- `main.js` boot, clock, camera moves, menus

## rebuild the map

raw overpass json goes in `data/raw/` (roads, buildings, water, areas, pois, boundary, nodes). nodes.json is signals, stop signs and crossings: `node["highway"~"^(traffic_signals|stop|crossing|give_way)$"]`. bbox is 30.00,-94.25,30.19,-94.04.

```
python3 tools/build_map.py data/raw web/map.json
```

overpass-api.de throws 502/504 on the big queries. maps.mail.ru/osm/tools/overpass works if you split the bbox into tiles.

## the real stuff

the photos, heights, trees and driveways come from public data. build_map.py alone loses all of it, so after a map rebuild run the rest too.

- `tools/fetch/` pulls the sources off public s3: naip 2022 aerial photos (`naip.py`), usgs neches lidar 2016 (`lidar.py`), stratmap jefferson lidar 2017 for the south and west (`jl.py`, `jef.py`), the building footprints osm is missing (`ovfoot.py`). they're the scripts as they ran, so paths need a look first.
- `tools/photo.py` cuts the photos into `web/p/*.webp` and `web/far.webp`.
- `tools/real.py` measures roofs, bridges, trees, pavement and roof colors, and writes `web/map.json` and `web/real.json`.

## what's guessed

- about 7,000 of the 55,000 buildings didn't show up in the scan, so their height is a guess from size and use.
- road widths come from the road class (and lane count when tagged).
- 195 bridge decks are measured. the rest, and the ramp slopes, are worked out from the bridge tags.
- building walls, parking stalls, parked cars and street lights are made up.

map data © openstreetmap contributors, overture maps, microsoft, odbl. aerial photos usda naip and txgio. lidar usgs and txgio.

## the look

roads carry a second set of coordinates (`rd`) so the shader knows where tires run, see "bad roads". `TEX.wear` is the stains. trees are cards with leaves on them (`treeGeometry`), cars are one skin (`shell` in models.js) with panel gaps drawn by the shader. poles, wires, fences, parking rows, yard junk and store lights are planned in world.js from the map, nothing is placed by hand.

on hot dry afternoons the far end of the road picks up the sky (`uHeat`, road material only, low cameras only). nothing on screen moves, that read as a bug.

lights come in two halves, both in render3d.js. `light` is what lands on the ground, drawn from above into one texture: pools under lamps, low beams (hot stripe, dim spill, longer on the right), tail lights. `glow` is the lamp itself: a small hot lens with a faint halo. use `aim` for anything that points somewhere, so you don't see it from behind or from on top. `haze` is for lit up air. a bare `glow` with a big size turns back into a ball, so don't.

cars don't use either one, they use `bulb`. `web/bulbs.js` measures every car when it's built and finds the real headlights, taillights, blinkers and roof lights by what they're painted with (`P.head`, `P.tail`, `P.amber`, `P.sirenR`, `P.sirenB`), so the glow is on the lamp and leans, bounces and falls off with it. there's nothing to type in for a new car. up close the lamp lights up by itself and `bulb` is only the light around it, far off it turns into a dot. anything red on a car that isn't a light gets `RED`, not `P.tail`, or your tow hooks light up. a car with no yellow lens, or one too small to see, blinks with the whole headlight or taillight on that side. `node tools/bulbcheck.js` checks all of them in about 10 seconds. pictures: `plans/car-lights-before-after.jpg`, `plans/blinkers.jpg`.

`light` fills two textures at once. `uLM` is how much light, `uLD` is where it comes from (over to the lamp, and how high up it is), averaged over every lamp that reaches there. so a wall facing the lamp is bright, the back of it isn't, and the light stops a little above the lamp. that's why `z` on a lamp matters. `spill` reads `uLM` blurry, for light bouncing off the road and for what a car reflects at night.

beams stack up in there, three cop cars behind you is ten street lights on one spot. so everything that reads `uLM` goes through `tame` (top of shaders.js), which flattens it out a little over 1. car paint gets tamed first and shaded after. do it the other way and every panel comes out the same brightness.

people, pets and the gun in your hand also get a little moon of their own at night (`o.folk` in shaders.js), so you can find yourself from way up top. it goes by how far away they are. up close it's nearly off, or everybody glows like a ghost.

wet streets reflect for real. `wetDraw` in render3d.js draws layer 4 again from under the road, small, into `uMir`, and the road shader lays it down. standing water is sharp, wet pavement smears it toward you. to get something in there, put its mesh on layer 4 (`mesh.layers.enable(4)`), and keep it cheap. `wet` in the graphics levels is how much smaller than the screen that picture is. 0 turns it off, and then `shine` fakes it by drawing every light twice. in the driver's seat it takes turns with the mirrors.

## scans

`web/m/` is photos of real asphalt, brick, grass and so on, evened out so they tile. `TEX.scans` in textures.js puts windows and store fronts on top. where each came from is in CREDITS.md.

## the small city

`tools/layout.py` says which pieces of the full size map get cut out, where they land, and which roads get made up between them. `python3 tools/shrink.py FULL WORK web` builds it (add `map` at the end to skip the photo). FULL is the full size map.json and real.json from `full-size-city/`, WORK has photo.npy and lut.npy. it also checks for one way streets nobody can get out of.

`uHt` is a height map of whatever's near the camera, drawn from above every frame. it darkens ground next to tall things and stops street lights at walls. `TEX.litter` is one sheet of 16 flat things (manholes, leaves, weeds, patches). `litter()` in world.js lays them down, `clutter()` and `extras()` do the things that stand up. cars and people get `iMo` (steer, wheel spin, driver) per instance.

what a pixel costs matters most, because every view pays it and `tools/budget.js` can't see it. shadows get read four times a pixel, not three.js's 16 (top of shaders.js, `shadowRoom` in render3d.js), and it's the same picture. from down low, cars, people and props use a simpler copy for their shadow (`plain` in render3d.js), without anything too small to show up in one. it makes itself, so a new car or prop doesn't need anything. `uLit` is 0 when no lamp is on, so nobody works out street lights at noon. keep new shader work behind a check like that when it's only for night, rain or up close.

`Q` in main.js is the list of graphics levels. auto goes down one when it can't hold 30, never to go faster than that. "fps counter" in the pause menu shows the frame rate under the clock (`SAVE.fps`, off by default). the lowest costs about a quarter of the highest.

`web/awake.js` keeps the phone's screen on while you're playing, and lets it sleep on the pause menu. it uses the browser's wake lock, or a tiny hidden video where that's blocked. `AWAKE.how` in the console says which one is on.

high water is `web/flood.js`. `env.flood` is how many meters deep, and a mission sets `env.floodTo` to bring it up. past 30 cm it's drawn first and solid, so the street under it never gets shaded, and that makes a flooded street cheaper than a wet one. it knows what's under it and what's standing in it from a small map drawn from above (`survey`). road layers get in by name (`SEEN`), and anything with a collision box gets a waterline by itself. the wakes are a small patch of real waves around you (`waves`). to make something push water, call `shove` for it in there.

## the demo

![six bits of the demo](plans/demo.jpg)

leave the title screen alone for 9 seconds and the game plays itself. 12 scenes, a bit over 2 minutes, then it starts over. it isn't a video, it's the real game driving around, so it changes when the town does and there's nothing extra to download. touch anything and you're playing. escape takes you back to the title. `?demo` on the end of the address starts it right away.

it doesn't touch your save, your cars or your settings. there's no sound, because browsers won't play any till somebody touches the page. it keeps the screen on for one time through, then a phone can go to sleep. it stays off if your computer's set to reduced motion.

to add a scene, copy a line in `SCENES` in `web/demo.js`: what it says, where to drive (`go` finds the streets, `over` goes straight there no matter what's in the way), how fast, what time, and the shots. keep it away from anybody's house. riding maloo and moon isn't in there or on the website on purpose, that's for people to find.

## staying fast

two halves. the stress test finds out what a real phone or computer can take, and the budget keeps updates under it.

**the stress test** is `web/stress.js`. add `?stress` to the game's address or hit "stress test" in the pause menu. it's a movie. the car drives itself around town from sunrise to a rainy night while the camera cuts between movie shots and the views you play in, held to an even 30 or 60 like the game does. then it's rush hour, and more cars and people show up till it drops under 28 frames a second. it stops at 180 cars, a good phone's graphics quit at 270 and nobody ever sees that many. if the graphics quit anyway you still get the numbers up to there. it takes about four and a half minutes and ends with numbers you can copy and send. same dice every time, so two runs are the same drive. it doesn't change your settings. the start button on any of these says "loading" till the game's really ready, and nothing gets drawn behind it after that (`STRESS.ready`).

the scenes are a list at the bottom of `web/movie.js`: a few spots to drive through, how fast, what time, and which shots. it finds the streets itself, so the map can change. if it can't get through, it skips that scene and the results say so. to add one, copy a line. keep it away from anybody's house.

`?stress=lab` is the old one with no movie, for finding out what costs what. about six minutes. it also tries nicer pictures than phones get (sharper, finer shadows, contact shadows, `NICER` in stress.js), there and back again, then drives with the sharper ones held to 30. that's what says if phones can be turned up. it says what level the game's been on when you're just playing, too. it times the phone by itself at the start and the end, with a job that never changes, so check that before you blame the game for a slow run. it flips the sharp shadows on and off back to back, since the same view can be 8 ms apart from one minute to the next. every graphics level, behind the car again with contact shadows on, no glow, half the pixels and no grass, a wet night, then cars and people, draw calls and triangles till it breaks, then a drive. it slows down behind traffic and swings around anybody who won't move.

`?stress=flip` is for one question: what does this one thing cost. it turns it on and off right after each other, four times each, and says the difference. use it for anything under 8 ms, the lab can't see that small. about two minutes. add yours to the list in `flipAll` (stress.js), and take it out once you've got your answer. far versions of things, cheap far pixels and the glow all came out under half a millisecond on ryan's phone. to time a piece of a shader, leave it out when `CUT` says so, like `nigh` does in shaders.js.

a shader with `discard` anywhere in it is slow on a lot of phones, even if it never skips a pixel. on ryan's it was 14 ms a frame. so keep it out of anything big. cars in one piece get paint with none of it and no dent code (`calm: 1`), and beat up ones, the one you're sitting in, and anything with see through metal go in a rough pile (`vehRuff`, `nearRuff` in render3d.js). `drawVehicles` picks. turn `R3.thrift.calm` off and they all go in the rough one, and it should look exactly the same. people are the same: only a picture with clear spots in it, or a body wearing somebody else's head, gets `alphaTest` (`holes` in people.js).

smooth edges come two ways. msaa is the normal one. phones with a powervr chip (`FIT.power`, ryan's has one) smooth them out of the finished picture instead (`EDGES` in shaders.js), because msaa's 6 to 15 ms a frame there. ryan drove both and picked it, "runs much smoother". it's crisper, but grass and thin stuff sparkle a bit more when you move. `?edges` turns it on anywhere and `?edges=off` turns it off, so you can compare. newer samsungs and old ipads get msaa for about nothing, so they keep it.

`?stress=chip` is what the graphics chip spends its time on. it holds everything still, leaves one thing out at a time (no pixels, no shadows, plain gray streets, no trees and so on), and asks for a pixel back after every frame, so the wait is the chip and not our code. it says both. three or four minutes, and it works on anything, so it's the one to send somebody with a phone you don't have. to try an idea, add a line to `ALL` in `chipAll` and a switch to `thrift` in render3d.js. `?stress=things` is the second half of it, behind the car only, about two and a half minutes. it splits up cars, people and props, and tries a cheaper way to smooth edges (`EDGES` in shaders.js) with nothing turned on for real yet.

`?stress=draws` is for ipads, about a minute. an ipad only shows a frame every 16.7 ms, so anything that saves less than that never shows up. this draws the town four times every frame, so a millisecond turns into four, and takes out one thing that happens once a frame at a time (shadows, sending pictures and shapes, the buttons), because on ryan's that's most of what's left. those say what they save a frame, not a draw. it goes by how long a frame really takes, because the wait for a pixel that `?stress=chip` goes by read the same no matter what on ryan's old ipad. what it's said so far: drawing the town once is 32 ms, painting the ground is 12 of that, cars 4, shadows 2, and people and buildings are about free. 9 of the ground's 12 was the check for broken pixels, see "chips that get it wrong". it only lets one frame wait on the chip at a time. let them pile up and the whole ipad locks up. "once" is the only line that lets three wait, like the game does.

pictures on the ground get looked up a bunch of extra times so they stay sharp at a slant (`slant` and `plain` in fit.js). phones skip that for noise and stains, and small ones do two looks and not eight for the rest. same picture, but it didn't save anything on ryan's ipad.

no one piece of the ground's paint is the slow part, it's all of it adding up. so a spot only pays for what's there: grass or pavement, not both, and the made up ground only where there's no photo. what a picture comes out to on average gets worked out once a corner, and a dry street looks the sky up once and not twice. work out where to look before the `if`, not inside it, and don't use `textureGrad` to get around that, it came out slower than no `if` at all (timed in a cloud computer, not on a phone).

`?stress=rust` flips the rust in near.js the same way, in normal traffic and in a jam, and goes by how long our own code takes. about a minute and a half.

`?stress=room` finds out how much memory a phone has. it piles up 64 mb of pictures at a time till the page dies. it's supposed to crash. open the same link again and it says how far it got.

**the budget** is `tools/budget.js`, with the limits in `tools/budget.json`. it opens the game set up like a phone, stops about every 260 m in every camera, and counts draw calls, triangles, how much gets sent to the graphics chip each frame, memory and download size at the worst spot in town. run it on your own machine first. it also runs by itself on pull requests (`.github/workflows/budget.yml`) next to a copy of main, so you can see what an update added. going over a limit fails it. shapes in memory is the most you could have at once: everything that's always loaded, every kind of car and prop, plus every block the game could still be holding at the worst spot. it comes out the same every time. `--weigh 1` says where it goes. pictures work the same way: everything that isn't a town's, plus every town the game could be holding at the worst spot. `--pictures 40` lists the 40 biggest ones. `--at -912,344` goes to one spot and says what every triangle there is for.

```
npm install --no-save playwright three@0.158.0
npx playwright install chromium
node tools/budget.js
```

**only drawing what you can see.** trees, fences, cars, people and signs are each one big pile that covers every direction around you, and the graphics chip used to draw all of it twice, even the stuff behind the camera. now `sift` in `render3d.js` sorts each pile every frame: things that can throw a shadow into view, then things you can only see, and the rest gets skipped. the mirrors look the other way, so on their turn they get their own sort. if you add a new pile, make it with `inst` and finish it with `done` and it gets this for free. don't change `count` after that. if a shader moves something way outside its own shape, set `reach` on the mesh bigger or it'll blink out at the edge of the screen.

**the first ten seconds.** the close up cars are about 3 seconds of math on a good computer and a lot more than that on a phone. it used to get done one car every third frame, and if you hit play right away you were playing at 5 to 10 fps till it was over. so now `web/shop.js` does it on another core, starting while the map's still downloading, and the skeleton yard too. render3d.js puts them out as they show up (`putOut`), the kinds you're looking at first and then one a second. till one shows up you get the plain far off version. if the browser won't let it, or something in there breaks, the game makes that one itself like it used to.

the shop loads the same files the game does, the list is `NEEDS`. if a car or something in the yard starts using another file, add it there, or that one quietly goes back to being slow. `node tools/shopcheck.js` catches that, and checks everything comes out exactly the same both ways. half a minute or so. nothing in the shop can see the page, the map or your save.

the other half of it is shaders. the graphics chip has to put a program together for every kind of material, a phone can freeze for a good while on a big one, and three.js doesn't ask till the first time something's on screen. so the first dog, the first open car door and the first painted sign each used to stop the game, mostly while you were pulling out. `warmUp` in render3d.js asks for everything in the scene while the loading screen's up, and `warm` keeps asking for whatever's new after that, a couple at a time. if you make a material that won't be on anything till later, hand it to `R3.soon(mat, true)` when you make it (dogs.js does). leave off the `true` if it's not a pile.

`play.boomont.com/first` records it on a real phone: play like normal for 30 seconds and it lists the longest frames, how much of each was our code, and the name of the code that was running (chrome only, `?first` is the same without the names). copy it and paste it to whoever's fixing it. it's `web/first.js`, and nobody downloads it unless they ask.

**the hill that froze phones.** `groundAt` runs for every foot and wheel in town, every frame. chrome builds a fast version of code like that, and it goes by what shape things are. the plaza's hill was a plain `{ x, y, r }`, chrome changed its mind about that shape, and then it threw out the fast version and made it again thousands of times. on ryan's phone that was most of the freezing in the first 15 seconds. so things hot code looks at every frame, and there's only a couple of, get a class of their own (`Mound` in core.js). `node tools/deoptcheck.js` plays for 15 seconds and says if anything's doing it again.

**the salon.** the people folks made (guests.js) each need hair, a beard, a face that fits their neck, maybe a shirt with the sleeves cut off, and it's all worked out on your phone. it used to happen in the game, one person after another, as soon as the list showed up. with 41 people on the list that was 14 seconds of freezing on a pretend phone, and about the same on ryan's. nobody saw it at home because the list only comes down on boomont.com or with `?guests`. so `web/salon.js` does it on another core, same idea as the shop. ask `SALON.ready(look)` before somebody like that comes to town: it's a no till everything they wear is made, and asking is what gets it started. it goes home after 20 seconds of nothing to do. it comes down after the title, so check `window.SALON` first. if the browser won't let it, the game does it the old way. you (and anybody who can't wait) still get made right in the game.

growing hair asks "how far out is the head from here" thousands of times a person, and that used to go through every triangle every time. `probe` in grow.js puts them in boxes first now, same answers, about 7 times faster. if any of that code starts using another file, add it to `NEEDS` in salon.js. `node tools/saloncheck.js` catches that, and checks that everything comes out exactly the same both ways. half a minute.

the game also doesn't judge your phone for the first 3 seconds (`began` in main.js), and the small background stuff (`some` in things.js) takes smaller bites once you're playing.

**simple from far away.** anything new that shows up more than once around town has to come with simple versions for when it's far off. you don't make them, `lod.js` does. put it in a pile (`inst`, then `done`) and the first time it's needed a worker on the side takes corners out of it one at a time, the ones that matter least first. there's one version that's within 2 cm of the real thing, one within 6, and a third just for its shadow. a version only gets its own trip to the chip if it saves 4000 triangles, or 800 in the driver's seat, where there's the most to draw. each copy picks its own by how big it is on the screen, and it only switches once the difference is under about half a pixel, so nothing pops and up close it's still the real one. they share the big one's corners, so all they cost is a shorter list of triangles. it won't move a door line, slide paint around or bury a light. the props out of `things.js` get two more rules. no color on them loses more than a quarter of what there was, or the slats on an a/c fold into the dark box behind them. and `LOD.bare` marks faces too thin to see from about 60 m (chain, wire, the sides of a fence board), so the 6 cm version goes without those.

under 100 triangles gets skipped, it's not worth it. so do leaves, because they're cut out of a picture (plants.js has a near and a far one). if you've got something like that, make your own far version and set `whole` on the pile. type `LOD.on = false` in the console to see everything full size. `tools/budget.js` fails if there's a pile of something out there that didn't go through `inst`.

**cheap from far away.** pixels cost a phone more than anything else, so shaders get the same deal. `keen(vWP)` in `shaders.js` is 1 up close and fades to 0 far off, and how far that is goes with the graphics level. rooms behind windows, potholes, patches and the careful half of the shade all check it first. if you add something every pixel pays for, put it behind that. the sky gets drawn last, so you only pay for the sky you can see.

**don't write down what nobody reads.** a phone's chip draws in little squares on its own fast memory, and copying a square out to the regular memory is slow. three.js copies out how far away every pixel is, every frame, and only contact shadows ever look at that, which phones don't get. so `thrift` in render3d.js skips it, and `toss` tells the chip it can drop what's left. if you add something that reads `hdr.depthTexture`, it has to be on a level with `occ`, or there's nothing in there. the shadow picture's 16 bits deep instead of 24, which is still a centimeter. on the lowest level a dot of it is 37 cm, so building trim (`kit`) and curbs stay out of it (`near3` in world.js). that's a third to half of its shapes. blocks with a bridge keep their concrete.

**an even 30.** the target on a phone is a steady 30 with looks first. frames that wander between 30 and 50 look worse than an even 30, so `watchPace` in main.js gives each camera a try at 60, and if too many frames show up late it locks that camera to 30. it tries again later, waiting twice as long each time.

**any phone.** when a camera can't hold 30 either, things get turned down in this order: a tenth of the pixels each way, then two tenths, then a graphics level (there's five). if it's our code that's slow and not the picture, some of the traffic goes home instead. a phone that's way behind skips steps, so it's about 10 or 20 seconds of rough and not a minute. later on it tries putting things back one at a time, and waits twice as long after every try that didn't work, so you don't see it going back and forth. holding a steady 30 is enough to try the next level up. (it used to take a whole minute of 60, so a phone that runs at 30 got stuck on the lowest level and stayed there.) once a phone's on level 1 with nothing late, it gets up to 20% sharper, a tenth at a time, and that's the first thing to go when it gets busy. "high" in the menu is level 1 on a phone, and it'll still go softer before it goes choppy. level 0 is for computers. `fit.js` remembers the level for next time, and every fourth time you play it tries one better. if it's been a couple hours since it settled it tries two better, because a hot phone or a dying battery used to leave it stuck at the bottom for days.

**ipads.** the screen's got two to four times the dots of a phone's, on the same kind of chip, and safari says it's a mac and won't say how much memory it has. so `fit.js` spots one by it being a mac with a touch screen, and `most` in there is how many dots each level gets to draw no matter how big the screen is. the plain ipads up to the 9th (768 or 810 across) start two steps down on memory and at level 3 (of 0 to 4), and work their way up if they can. other ipads and older iphones start one step down on memory. at a crawl it skips straight to the bottom. the two lowest levels also build less of the city at once (`view` in `Q`), the far view covers the rest.

**chips that get it wrong.** the newest snapdragons (adreno 8 something, so the galaxy s25 and s26) have a driver bug. in a shader as long as our street one, a shadow lookup or a picture read comes back as garbage now and then, in squares. one garbage pixel used to turn into a black hole with a white glow around it, because the glow smears it. two things stop that. every pixel gets checked on the way out (`BAD` in shaders.js), and a bad one becomes the plain color of what it's on, lit by the sun, sky and lamps there are right then (`uAmb` is the sky part), with the fog back on top. not on apple's chips, they don't have the bug and the check was most of what the ground cost an ipad (`unsure`). and those chips (`FIT.odd`, fit.js) compare shadows by hand and skip the sharp ones. `node tools/glitchcheck.js` breaks a square of street on purpose and makes sure you can't tell, morning to night and in fog, about two and a half minutes. a container can't have the real bug, so only a real phone says if it's gone.

ipads are pickier about `pow()`. anything under zero in there comes out as garbage, even `pow(x, 2.)`, and every other chip we've tried shrugs it off. that's what put solid black stripes down every lane. square things with `sq()` (shaders.js) or by hand, and put a `max(x, 0.)` around anything else that could go under. glitchcheck plays an ipad too, and the picture has to match a regular phone.

loops in a shader have to count with an int up to a plain number, `for (int i = 0; i < 6; i++)`, and `break` if you want out early. on macs, iphones and ipads the browser can't tell if any other kind ever ends, so it sticks something slow in there to be safe. one of those in the puddles cost a fast mac 7 ms of an 18 ms frame, on a dry day, when it never even ran. glitchcheck looks for them.

memory's harder, because no browser says when it's about out. chrome will say how much a phone has. safari won't, so if the game was up on the screen (or still loading) when the page died, it figures that's why. safari taking the graphics away counts too. either way `fit.js` cuts big pictures down to 1024 across, then 512, and lets go of blocks and towns behind you sooner. three good long games in a row and it tries going back up a step. `node tools/fitcheck.js` runs all of it on made up phones and an ipad, about two minutes. if you add something heavy, make sure the lower levels (`Q` in main.js) can do without it.

**lights by day.** the light map (`light` in render3d.js) gets drawn over again every frame there's even one light on, and by day that was always somebody's brakes. on an old ipad (`thrift.brakes`) they don't light the street till it's dark or wet. it's a faint bit of red on the road behind the car, and the lights themselves still come on.

**our own code.** on an old ipad it's half the frame, so don't redo work nothing changed. the piles (`inst` in render3d.js) only send the graphics chip the numbers that are different from last time, so write to a pile through `done()` and never straight to the chip. nothing in the scene gets its spot worked out again unless you say so: if you move a pile's mesh itself, or anything with `matrixAutoUpdate` off, call `updateMatrix()`. and a traffic car only gets a copy kept to take back (`hold` in bump.js) when somebody's close enough to hit. same goes for lists that change size, like smoke, lights and people's bones: send as many as there are (`updateRange`), not all the empty ones. and on the little map, everything that's the same color and width goes in one line.

**hitches and flicker.** new blocks load in bites of about 4 ms a frame. if you add something slow to `buildChunk`, make it a generator and `yield` inside it. flat things at the same height flicker (streets are handled, see `lay` further down). lines are always a full pixel wide, so far off power wires thin out (`mats.wire`) or they'd shimmer on the horizon. don't skip redrawing shadows on some frames to save time either. your own car's shadow jumps back and forth.

**memory.** blocks get dropped once you're 350 m past where they stop being drawn (`WORLD.keep` in world.js). windowsills and rails go sooner. pictures get drawn on a canvas, sent to the graphics chip, and then the canvas gets emptied, because holding both costs double. so don't read a `TEX` canvas after it's been on the screen, and if you need to paint on one again later, pass `keep`.

it only counts. it can't tell you if the javascript got slow or a shader got heavier, there's no graphics chip on those machines. that's what the stress test is for, so run it again after anything big.

## trees and grass

there are two sets of trees. `treeGeometry` in `models.js` is the one made to be looked at from straight above. `web/plants.js` is for every low camera: real bark, real limbs, and bunches of scanned leaves that turn to face you. from down low the first set is still there, but it only throws the shadows. both hang their leaves on the same limbs, so if you change one the other follows.

each street level tree has a close one and a far one. the close one sheds leaves between 24 and 46 m and the ones it keeps grow, so by the time drawTrees trades it for the far one (74 m) they're the same tree and nothing pops. a better graphics level stretches all three numbers. if you change them, keep SWAP at least 24 m past SAME, because the sorting only happens every 24 m.

leaves stack up, so the leaf shader is kept cheap on purpose: one picture and one look at the shadows. everything else gets worked out at the corners. don't add picture lookups to the pixel half.

`web/grass.js` is three patches of tufts that stay out in front of the camera, each one twice as big across and twice as spread out as the last, so they run out to about 80 m for the same number of triangles one small patch took. they thin out one tuft at a time, so there's no line where they stop. nothing gets sent to the chip for it while you drive. the aerial photo says where there's grass, and a small map drawn from above keeps it off anything paved or built.

the ground and the blades have to be the same color or you can see where the blades quit. so both get it from `LAWN` in shaders.js, and the blades take the sky (`uUp`), street lights (`vLamp`) and rain the same as the ground does. change one, look at both, at noon, sunset, night and in the rain. from the street the grass scan on the ground gets bigger the farther out it is, because at its real size it blurs into a golf course past 20 m.

if you add a new kind of flat ground that grass should grow on, put its material name in `HARD` and `SOFT` at the bottom of that file. mlk's grass is kept short and even, everybody else's isn't.

**where they stand.** the laser scan found about 35,000 of them, and the real city's about a third leaves from the air, so that wasn't close. `web/real.json` still has the scanned ones, and `fill` in world.js plants the rest when a block goes up: two or three in a yard, a row along neighborhood streets, and the woods filled all the way in. `python3 tools/canopy.py` looks at the aerial photo and marks every 13 m square that's mostly leaves (`canopy` in real.json), and those get trees first.

- `LEAVES` above `fill` is the knob. yards, grass, fields, brush and streets, 0 to 1. more trees is more triangles, and the driver's seat is right at the limit.
- `taken(x, y)` says where one can't go: streets, lots, buildings, water, ball fields, landmarks. if you build a place by hand and trees land on it, that's where to keep them out.
- planted ones have `fill` on them and use their own dice, so nothing that was already in the game moved.
- real trees quit at 180 to 270 m depending on the graphics level, and the flat ones in far.js start right there. both read it from `PLANTS.R`.

`python3 tools/plants/sheet.py <folder>` makes the leaf, bark and grass pictures out of poly haven scans.

## the buildings

`web/builds.js` decides what stands on each footprint: houses, stores, offices, warehouses, churches, apartments and the refinery each have their own function. `web/landmarks.js` holds the 12 built by hand, keyed by the name on the sign. footprints and heights still come from the map, nothing moved.

every door, window and painted board is one square of one picture (`T.kit` in textures.js), so a whole block of them is one draw. walls have no windows painted on them anymore. a color over 3 is neon: paint in the day, light at night. thin stuff (sills, rails) goes in `kit2`, which has no shadow and turns off past 230 m. a small unsigned store on a street of houses gets treated as a house, because the scan got a lot of those wrong.

**nobody's sunk in the ground.** a lot of the heights that came with the map are wrong, some are zero. `stand()` in core.js won't let a building be shorter than its own door, and `unbury()` adds back whatever a road ramp's dirt covered up. hand built places and the refinery get left alone. when a height got changed, the old one's in `b.was`.

**the old ones downtown.** two out of five offices under 55 m are `uptown` in builds.js: brick or limestone, a window for every room, a cornice, a fire escape down the longest side that isn't the front, and sometimes letters on the roof. the rest are glass.

**letters over the door.** any store or warehouse without a name gets a plain word for what it sells, out of `SAYS` in builds.js. the list it picks from goes with the room behind the glass, so the washers say washateria. they're the straight line letters from lettering.js, shapes and not a picture, so they're sharp from anywhere and cost no picture memory. add words to the lists all you want, just check every letter's in `ABC`, and never a real place's name or a real brand.

**up close.** window casings, gutters, downspouts, meters, porch lights, balcony rails, the frames in store windows: all of that only matters when you're near it, and there's way too much of it to keep the whole city's worth around. so builds.js takes notes instead. `nib` is a stick on a wall, `pipe` and `run` are pipes, `cone` is a cone, and each one writes down a few numbers. when you get close, `grow` turns a quarter of a block's notes into shapes, a little every frame, and they get thrown out when you leave (`NEAR` in world.js, by graphics level: 140 m at the top, nothing at the bottom, and a phone that's short on memory never takes the notes at all). be generous with it. anything you'd miss from far off goes in `kit` or `kit2` like before. don't use it inside `loose`, a knocked over sign would leave it hanging in the air.

ryan's house and the family's (`STILL` in builds.js) don't get any of that, or the new siding. they were matched to the real ones by hand, so they stay put.

windows are real glass, sort of. the mask picture says what's a window (red), what's clear enough to see through (green) and what's a store (blue). `if (mask)` in shaders.js works out a room behind every one of them by following your line of sight into a box: back wall, floor, ceiling lights, shelves in the stores. the street and sky reflect on top. it's all math, no extra shapes. stores leave the lights on all day.

what kind of place it is comes from `PLACE` in builds.js: shelves, somewhere to eat, clothes, an office, washers, or closed down with paper over the glass. it rides along in the texture coordinate, so it doesn't cost a draw. a strip mall gets a different one every few doors.

a store with a parking lot faces the lot (`lotSide`). the rest face whatever road sees them most: `seen` looks straight out from three spots on every wall for a road with nothing in the way, and `pick` takes it from there. any other wall people drive past gets `side` (glass, a door, painted panels), so a corner store isn't blank on the corner. one side always stays the back, unless every one of them is right on a road. what's behind the glass matches the name on the sign (`SELLS` in world.js), and a place with its name up is never boarded up. `node tools/frontcheck.js` counts the ones showing a big road a blank wall, about 15 seconds. it used to be about 4 in 10. picture: `plans/store-fronts.jpg`. the sides nobody comes in are `backs`: painted base, a stripe, pieces that stand out, doors, docks, ladders, meters. ranch houses get an end room or a garage that comes forward under its own gable.

wall dirt is in the same file: it runs down from the top of the wall for a couple of meters and splashes up from the ground. it gets the top of the wall from the height map.

**day into night.** a whole day is about 21 minutes. you start at 10 am, and the sun goes down when it really does in beaumont today (`web/sky.js`, below). `secs` in render3d.js is how many real seconds an hour takes: daytime goes slow, the middle of the night goes by quick, so it's daylight most of the time you're playing. it's four little tables at the top of render3d.js, by the hour. `DAY` is the light and the colors, `DARK` is how dark it counts as (lamps, windows, headlights and stars all go by that one, not by how strong the sun is), `GLOW` is the light in the sky around the sun, and `ROOM` is which reflection it's using. there are only five of those pictures and swapping them used to flip the whole town dark in one frame, so `bounce()` scales the light coming off them to match right before and right after a swap. three rules if you change any of it: the sun has to be at 0 when it trades places with the moon (`UP` and `DOWN`), nothing gets to go by `env.hour > something` if you can see it happen, and it never gets darker at dusk or dawn than it is at midnight. there's a gap where the sun's gone and the street lights aren't on yet, and the ambient strength in `DAY` goes up right there to cover it.

**the real sky.** `web/sky.js`. the tables in render3d.js are painted for june, sunset at 8:12 or so. sky.js works out today's sunrise and sunset in beaumont from the date and stretches the tables to fit, so it's dark by 7 in december and not till after 9 in june. dawn and dusk take as long as ever, they just slide. you get about the same minutes of daylight all year, the clock just goes by slower in the winter. two clocks come out of that:

- `env.hour` is what the clock says. use it for when something opens or closes.
- `SKY.hour` is where that lands in the june tables. use it for "is it dark out", and for anything you hand to `dayAt`, `sunDir` or `darkAt`. `SKY.back(h)` goes the other way.

the weather is the real one too. the page asks our own server for `/weather`, and that asks the national weather service (free, no key) what the airport's reporting, at most every five minutes no matter how many people are playing. nobody's browser talks to anybody but us. it comes back as five numbers, clouds, rain, fog, wind and thunder, and `headed` in main.js says who wins: a job that needs its own weather, then whoever's clock it is if you're with friends, then "test blocks, wet night" in the menu, then the real thing. if there's no answer, or it's over two hours old, the game makes up its own like it used to. the pause menu says what it's doing out there. real hurricanes, floods and tornadoes come out as hard rain and wind. don't add jokes about them.

- the demo, the movie, picking somebody, the tattoo chair and the win screen are staged in june (`staged`). set `SKY.june = true` if you're filming something that needs the old light.
- `?day=2026-07-04` plays another day. a copy on your own machine only asks for weather with `?weather` in the address. `SKY.fake([1, 0.35, 0, 1, 0])` in the console is light rain.
- a gray day with no rain gets extra light (`gray` in render3d.js), because there's a week of those at a time in january.
- after touching any of it: `node tools/skycheck.js`, about two minutes. `--shots folder` takes pictures.

"skip to" in the pause menu runs the clock ahead in a few seconds (`skip` and `leapTo` in main.js). it won't during a job. with friends around it goes to whoever's clock it is and everybody follows.

**the top level.** `top` in `Q` (main.js) is for computers with room to spare. it gets shadows twice as sharp and sun shafts (`RAY_FRAG`, a quarter size pass that walks from every pixel toward the sun and counts open sky). phones start one level down and don't pay for any of it. the daytime color grade is in `COMPOSITE_FRAG` and everybody gets that one, it's about free.

**sharp shadows by you.** the sun's shadow picture covers 190 meters, so on a phone one dot of it is about 9 cm and everything came out as a blob. `sunN` in render3d.js takes a second one of just the 24 meters around you, about 2 cm a dot. it isn't its own picture, it hangs off the right side of the big one (`twoUp`), so a pixel only picks a spot and reads there (`SHADE` in shaders.js). they trade places a dot at a time over the last couple meters. keep it that way: as two pictures with an if between them it cost ryan's phone 3 to 4.5 ms in every view, even the ones that never use it. `nigh` in `Q` (main.js) is how big the picture is, 0 is off. the two highest levels have it, and only down low. not from up top, not in the driver's seat.

**contact shadows.** `OCC_FRAG` in shaders.js darkens corners, the ground under cars, anything tucked behind something else. it's a half size pass that reads the depth of the finished frame. `occ` in `Q` (main.js) turns it on. only the top level has it. phones start one level down, and reading the depth back costs them a lot, so there the dark patch under each car (`under` in render3d.js) gets bigger instead. the driver's seat skips it.

blocks get built in small bites now (`buildChunk` is a generator), so driving into a new one hitches less than it used to.

## the refinery

`web/refinery.js`. it's made out of twelve little shapes (box, pipe, drum, tank, dome, handrail and so on), stretched and stacked a few thousand times and drawn in one go per shape. `plan()` is the layout and it's just a list: racks along the streets, then the units, spheres, flares, tank farm. to add something write a function next to `column` or `heater` and call it from `plan()`. `open()` tells you if a spot is clear of streets and buildings, use it.

- big pieces draw from anywhere and get swapped for ones with the corners cut past 280 m. small ones stop at 600 m, handrails and ladders at 260.
- anything standing on the ground is solid. drums, pallets and pipe piles are props, so they break.
- at night the light comes out from under every deck. the bulbs you see from across town are in `lights`, and `far.js` draws them.
- straight down, the tall stuff stops short of the camera so you can still see the road.

## the far view

the city gets built in 250 m blocks and only the ones within 620 m are standing. past that it's `web/far.js`: a cheap copy of every building with painted on windows, a flat picture of every tree, one dot for every light, and a treeline that stays 2 km off no matter how far you drive. a cheap building hides itself when the real one goes up. cheap trees take over right where `drawTrees` quits (`PLANTS.R`), and they thin out the farther off they are. it's all cut in 1000 m squares, one draw each for the buildings and one for the trees.

the tree pictures get taken of the real trees when the game starts, so if you change the trees the far ones change too. the haze is `uFogD` in render3d.js. friends' towns show up in it without doing anything.

before and after: `plans/refinery-before-after.jpg`

## bad roads

on purpose. real boomont streets are tan concrete slabs held together with tar. `made()` in world.js picks what a road is made of and how old it is, and packs that in one number: neighborhood concrete (the worst), big road, asphalt, interstate (the best of the bunch, you still have to drive on it), mlk, the dark ring road at the mall, and calder, which is old gray asphalt. the `o.lane` part of shaders.js draws it: slabs, joints, sealed cracks, shattered slabs, broken corners, patches, potholes and puddles. `bad` in there is the one number to turn up or down. `TEX.tar` is the crack picture: red is tar, green is shattered, blue is pebbles.

the potholes and cracks don't change how anything drives. the curbs on the big roads do, see "curbs".

`kerb()` in world.js pours the curbs in short pieces. some are chipped, sunk or missing, and they drop at driveways. mlk's are perfect.

`r.five` is major: two lanes each way and a turn lane in the middle. it's paint, plus where traffic sits (`lanes` in roads.rs). signals lie on their side, red on the left.

where two streets cross, only one gets drawn. two at the same height makes the graphics chip flip between them every frame, and the corner flickers. `beats` in world.js picks who's on top (bigger road first, then the wider street), and `lay` cuts everybody else out around it. bridges are left alone. anything new that's flat and sits at road height should go through `lay` too.

## poles and the road

stoplights, street lights, stop signs, power poles and street name signs get measured off of the street they belong to, and that street doesn't know about the other ones. any corner that isn't square put them in the middle of the road. so ask `paved(x, y, z, pad)` in core.js before you stand something up next to a street. it knows every road, and it doesn't care about one going over or under you.

- a stoplight that's in a road goes to the closest spot that isn't (`poles` in streets.js): farther on, farther over, or your side of the light if there's nothing over there. two facing the same way right next to each other turn into one.
- a stop sign backs up the smaller street till there's grass next to it (`backUp` in world.js).
- a town can put a street where boomont already had a pole. those get checked again when the block goes up, and the wires skip it.
- after moving a road or adding anything on a pole run `node tools/polecheck.js`. it puts up every block in boomont and every town and looks at all of them, a bit over a minute. `plans/out-of-the-road.jpg` is the difference.

## bends

the map file draws a curve as a few straight pieces. `smooth()` in core.js rounds them off once at load, before heights, curbs, paint, traffic or the big map look at a road, so they all get the same curve. the file itself doesn't change.

- ends, corners, signals and stop signs never move, because roads only connect where they share the exact same point. a street that carries on through a corner bends through that point.
- little jogs of a foot or two get dropped first. a hard corner gets a corner you can drive, not a sweep through somebody's yard.
- it only adds points where there's a bend. the numbers are in `BEND`. parking lots and driveways get fewer.
- after touching it run `node tools/drivecheck.js`, `node tools/curbcheck.js` and `node tools/trafficcheck.js`.

## curbs

the big roads (class 2 to 4 in the map: major, college dropout, mlk, downtown and so on) have real sidewalks, 18 cm up, that you bump over. neighborhood streets keep the flat ones. so do feeders and a couple of country roads (`NO_WALK` in core.js), they've got ditches. calder west of old town has nothing at all, the grass starts where the road stops.

`kerbAt(x, y)` in core.js is the whole thing: 0 is the street or the grass, 1 is up on the walk. world.js draws from it (`lip` is the curb, `walkway` is the walk and the grass behind it) and everything else asks it, so what you see is what you hit. it ramps down at driveways, side streets, lots, train tracks and corners. `groundAt().z` doesn't include it, so add `kerbAt(x, y) * CURB` if you're standing something on the ground. props do that by themselves.

`curbs()` in game.js is what the car does about it. each wheel finds out how high the ground is and stays on it, and the body rides on springs above that (the 15 is how stiff). `springs()` works out where that leaves each wheel (`v.ride`) and the shader moves them, up to 10 cm either way. it used to throw the whole car in the air, 40 cm up at 70, and every curb was a bunnyhop. only ramps and drops make a car fly now (`v.air`). a curb takes a couple percent of your speed. no damage, and it never turns the wheel. the median on mlk works the same way.

`node tools/curbcheck.js` hits a curb with five cars at every speed and angle and says if one ever acts like a wall or a ramp. run it after touching drive(), the curbs or the shape of the roads.

## porches

![before and after](plans/porches-before-after.jpg)

`floorAt(x, y)` in core.js is how high the porch, step, patio or slab is at that spot, or 0. you don't have to list anything: `box`, `bump` and `flat` add whatever they pour while a block's being built, as long as it's low (8 to 50 cm), wide enough to stand on and not `loose`. something bent by hand has to say so with `floor(corners, 0, height)`, like the gator's jaw at gator dance co.

`footing(x, y, z, dirt)` is the one to ask for where somebody's feet go. it takes the highest of the ground, the road, the curb and the porch. people, pets and cats all use it. it's only how they're drawn, `z` stays 0 up there, and cars don't know about porches.

## jumping

`web/hop.js`. `GAME.jump()` starts it and `walk()` in game.js hands over to it whenever you're in the air or up on something. on the ground it's all the same code as before, so walking into a car is still a wall.

- you don't have to list anything. `rise` looks at the model once and writes down how tall it is every 10 cm, so a hood's lower than a roof and a truck bed has a floor. anything with a box in bump.js works by itself. fences and posts are one height.
- `UP` is how hard you jump (1.2 m). `STEP` is what you walk up without thinking. `GRAB` is how short you can come up and still pull yourself over the edge. three pulls a jump and never past about 2 m, or you'd climb a radio tower.
- up on something, `player.z` is the top of it and `HOP.ground` is the street underneath. ask for `HOP.ground` if you want to know what road somebody's on.
- a moving car takes you with it. no hanging on, you don't slide off. jump and you keep its speed.
- buildings are still walls all the way up, roofs don't count. motorcycles don't either.
- an overpass rail stops you walking. jump it and you fall, and it doesn't hurt.
- it loads right after the title comes up, not before, to keep the download small. `high()` in game.js is how the rest of it asks if it's there yet.
- a game of hoops keeps its own jumping, straight up, and doesn't use any of this.

`node tools/hopcheck.js` jumps at eight cars, everything that breaks and an overpass, then mashes it in a packed lot and downtown. about 40 seconds. run it after touching walk(), bump.js or a car's shape.

## how traffic drives

it's in rust, in `rust/logic/src`: `roads.rs` is the streets, `legs.rs` picks the way, `path.rs` draws the line, `drive.rs` is who goes first and what they're thinking, `wheel.rs` is the hands and feet, `stuck.rs` gets them out of trouble. `web/traffic.js` is the thin part in between. change any of the rust and you have to run `tools/logic.sh`, or nothing happens. see "the rust part".

each car plans a few blocks ahead, turns that into one line down real lanes with a curve through every corner (`build`), and steers along it. nothing sets a car's position or heading directly. it only gets a steering angle and a speed, so it can't slide sideways or spin in place.

- speed comes from the line. every point knows how fast you can be going there and still make the next bend.
- `leader` is whatever's in front, car or person, and `step` in wheel.rs keeps a gap to it that grows with speed.
- `marks` and `rules` are lights, stop signs and bigger roads. `conflict` compares two cars' lines at a junction and `rank` says who goes first. lefts wait for oncoming, right on red after a stop.
- `lanework` gets over before a turn, or around somebody slow. `pass` goes around a wreck or a parked car.
- nobody shows up or leaves while you're looking. `hiddenSpot` in npc.js asks the real camera, buildings included, so use it for anything you add or take away. somebody who stands in one spot asks `farSpot` instead: over 120 meters off is fine too. with `hiddenSpot` alone, a long straight road never hides them, so you'd drive right by and they'd show up behind you. way down the road, where there's nowhere to hide, cars grow in over a second or two (`a.show` and `edge` in render3d.js).
- everybody keeps right. one lane each way, they stay over by the curb. two or more, the left lane is for getting by somebody or turning left (`lanework`).
- there's always two delivery trucks working the neighborhood you're in, if it's got houses. `another` in drops.js brings them in where you can't see it, danile one time and yourex the next. want more of them, change that, not `w` in models.js. more big trucks everywhere and the road work backs up.
- `a.siren` with no `a.hush` is somebody coming through loud. everybody up ahead of them pulls over to the curb and creeps (`siren`, `curb`), and moves up if there's no room to get by (`shove`). `a.call` is the one doing the driving: it goes down the middle of a two lane (`middle`), slows down for reds and stop signs instead of stopping, and everybody else waits for it (`rank`). it doesn't stop for people, it runs them over (`over` in drive.rs, `carsVsPeople` in game.js), except mission people and your own. cars that won't move get shoved (`ram`, then `heave` in bump.js).
- everybody speeds some. `NORMAL` in drive.rs is how much over what the road's made for, and the interstate only gets half of that because it's already fast. the numbers per kind are in `lay`, right below. 48 m/s is the most anybody does, and past that they can't see far enough to stop.
- it's 20% slowpokes, 40% normal and 40% speeders (ryan's numbers), counting everything on the road. golf carts and scooters are slowpokes already and big trucks don't speed, so `SLOWPOKES` and `SPEEDERS` in drive.rs are off a little to make up for it. `a.nuts` is which one somebody is. how short their fuse is (`temper`) is a separate dice roll, so there's angry slowpokes and speeders who mostly mind their business.
  - slowpokes, `lost`. slow, brakes for nothing, never turns the blinker off.
  - normal beaumont. 1 in 10 of those is on the `phone` (wander in the lane, look down for a few seconds, and about 1 look in 5 they don't look up in time, `eyes`).
  - speeders come three ways. asshole beaumont, `late`: twice too fast, tailgates, honks, cuts in with no room (`clear`), runs the end of the yellow, swings around you on a two lane (`swing`).
  - mad max, `max`. all that, plus a red light's a suggestion, and anybody slow gets gone around, over the curb if that's where the room is (`dive`).
  - actual players from "that game" (ryan's name for them, use it anywhere players see it), `gta`. they don't stop for lights, signs or anybody on foot but you, and they shove cars out of the way. they're in the loud colors (`LOUD` in traffic.js).
- hit one or cut one off and they come after you, any kind, slowpokes too. that's `web/rage.js`. they leave traffic, ram you, back off, line up another one, and get over it in 10 to 40 seconds or when you lose them. three at once, one on a job. cutting off is you moving into their lane close enough that they'd have to stand on it (`cuts`). them running into you doesn't count, and neither does sitting there. never cops, sirens, bikes, anything a job's using, or when you're playing as spade. `node tools/ragecheck.js`, under a minute.
  - when one of them hits another traffic car at more than 3 m/s it's a real wreck, not the usual step back (`hold` in bump.js). none in the stress test or its movie, so those stay the same every time. they do show up in missions.
- everybody gets madder the longer they sit. `mad` counts the seconds, `nerve` turns it into 0 to 1, and the bad ones start partway up. more nerve is tighter gaps, more horn, quicker to go, and past 0.4 they'll go up over the curb (`pass`, wide). sitting at a red light or a train doesn't count, and neither does sitting behind somebody who is (`lawful`).
- going over the curb, signs and trash cans fall over and people jump out of the way. trees, light poles, walls, parked cars and water mean no (`wall` in bump.js). if it isn't working out they back off (`back_off`).
- somebody standing in the road, you included, gets gone around by anybody with room.
- if two traffic cars really do lock up, they get to pass through each other after a while. that's `skip_t`. it's rare and it beats a jam that never ends. it only ever works on other traffic. yours, a wreck or anything else that isn't driving itself stays solid.
- can't get by your car? they honk, look for a way around (a little grass is fine), then `turn_back`. `plan` looks two moves ahead, every way to turn the wheel, forward and back, and picks what leaves them best off. it does that every time they stop, so they keep working at it instead of sitting there. it thinks a slice at a time so it never costs a frame. the longer they're stuck the less they care about the grass. whoever's on their bumper backs up (`give_room`). on a one way they back up and get a run at going around.

`node tools/blockcheck.js` leaves a car in the road in 14 spots and sends traffic at it. nobody's allowed to end up inside it, and it says how much they sat around. under a minute.

`node tools/madcheck.js` is the jam at college and main, you standing in two different streets, all four kinds of drivers, and who runs people over. about a minute.

`node tools/popcheck.js` drives around town in every view, plus the stress test movie, and counts anything that pops in or out in plain sight. it was over 600 before this and a handful of far off specks after. it takes about two minutes, or name a view to do just that one. `--max 5` makes it fail past five.

## getting in, driving off and parking

people walk out to their car, get in, back out and leave. other cars pull in off the street, park, and whoever was driving gets out and goes in the store. `web/parking.js` is the driving part, `web/doors.js` is the door.

![somebody gets in, backs out and leaves](plans/getting-in.jpg)

- before anybody walks out to a car it works out a way to the street, with turns the car can really make. if there isn't one, nobody comes for that car. so nobody gets in and sits there.
- showing up is the same thing backwards: find an empty stall and a way in, then wait for a car that's already headed past it. it slows down, puts its blinker on and turns in.
- a car doing this is in mode `"lot"`. it's on a line like traffic in mode `"lane"`, so anything that asks about one probably wants both. `rolls` in game.js does. `PARK.drop(v)` if you knock one off its line.
- they look both ways, take turns at the driveway, wait on people, honk, and find another way if they're stuck. if they still can't get out, they get out and walk.
- the thinking is spread out, 0.7 ms at a time, and never more than five cars at once. at night nobody's shopping.
- the door is the piece wreck.js already cuts out of each car, hung on its hinge. `DOORS.into` and `DOORS.out` do the whole thing for anybody. they bend from standing there to exactly how seats.js has them sitting, so nothing jumps.
- you use whichever front door's closer, and climb over if it's the passenger side. if somebody's driving, they go out the other side. push the stick again on the way to the car and you've changed your mind.
- `parking.js` downloads after the title's up (main.js), because the download before you can play is full. nobody's in mode `"lot"` till it's there, so nothing has to wait on it.
- a new car gets all this by itself. if something under the door swings out with it, wrap it in `m.piece("stay", ...)`.
- after touching it run `node tools/parkcheck.js`. it watches three parking lots for a few minutes, then opens both doors on every car. a number runs one part, 0 to 3.

## road work

the whole city's torn up and all of it opens sometime around 2030. there are about 700 work zones, counting the loop and the towns: every stretch of interstate with room for one, spots on the big streets, and holes by the curb all through the neighborhoods. the real i-10 and eastex interchange has been under construction since 2024, so this is the most accurate thing in the game. it's all in `web/works.js`.

![road work](plans/road-work.jpg)

- nobody places these by hand. when the game loads, every road gets cut into the stretches between its corners, and the ones with room get a work zone. same ones every time.
- `HOW_MUCH` at the top is the knob. how much of the interstate, and how close together they get on big streets and in neighborhoods. smaller numbers, more misery.
- `SKIP` is for a spot that doesn't work out. the number to put in there is what the test prints.
- mlk's finished. it's the only one.
- three kinds. the interstate and big streets lose a lane or two, never all of them. on a street with one lane each way there's a hole by the curb and everybody squeezes by it.
- traffic gets over when there's room. if there isn't, they wait at the barrels till somebody in the open lane lets one in. the gps line stays in the open lane too.
- all of it falls over. barrels don't cost you anything, a digger does. the water filled walls are full of water. the trucks parked in there are real, so you can take one.
- you can drive the excavators. see below.
- one guy digs and the rest look at the hole. they run if you come through the barrels, then walk back when it's quiet. half the jobs on the interstate have nobody at them.
- the signs are letters made out of flat strips (`STROKES` in models.js), so they don't use any picture memory.
- after touching it, or a road, run `node tools/workcheck.js 45`. it drives traffic through every zone and says who got stuck, who hit a barrel and whether the gps line goes over one. all of them takes about 20 minutes. `node tools/workcheck.js 45 1 street` does one kind.

### the excavators

`web/digger.js`. somebody asked. there's a big one at the big jobs and a little one by most of the holes in the neighborhoods, and you get in either one like a car.

![the excavators](plans/excavators.jpg)

- parked, it's a prop like the barrels (`wdigger`, `wmini`), so it costs nothing till you want it. get in and that prop comes out and a real vehicle (`digger`, `minidigger` in `VEH`) goes in the same spot. works.js won't put another one there while yours is still around. if somebody knocked it over, it's done.
- `tracks` in `VEH` is how fast it turns in place. about 10 mph is all you get.
- the arm's three pieces that bend, drawn on top every frame. the handbrake button swings it. a tap is one swipe over and back, holding it keeps going, and it starts toward whichever way you're steering.
- two boxes do the hitting: the bucket, and the long part up high for poles and buses. `swat` is what happens. only a building or a bridge leg stops it.
- `rig` in `VEH` means there's no inside for cockpit.js to build, so digger.js says where you sit and what you see.
- friends see you drive it, but not the arm moving. the stuff you knock over with the bucket stays up on their screen. their car does get hit.

`node tools/diggercheck.js` gets in both, drives, swings with all three kinds of controls and leans on a wall. it also checks you can see past the front of everything in the game. about 30 seconds.

## trains

there's a freight line all the way across town, 5 miles, west edge to east edge. a train comes by about every three minutes at 34 mph. it's all in `web/trains.js`.

![trains](plans/trains.jpg)

- `WAY` is the line. it follows the real tracks about as close as the small map lets it, and goes over the river on its own bridge. both ends go in a hill that isn't there in real life. there's a sign.
- anywhere a street crosses it, there's a crossing: arms, lights, a bell. nobody places them, so a new street gets one by itself. traffic waits and so do people walking.
- i-10 goes over the tracks now. it used to go right through them (`lift`). the frontage roads still wait.
- every third train stops for a break, 14 to 32 seconds, parked on a crossing. never on mlk, never by i-10 or 409, and not while you're on a mission or playing with friends.
- you can't stop it, you can't dent it, and it doesn't care what you're driving. the arms snap off and come back a minute later.
- where a train is comes from the clock and nothing else, so friends see the same one in the same spot.
- keep new stuff off the tracks. props and road work move over by themselves, buildings don't. `TRAINS.onLine(x, y, pad)` says if you're too close.
- the names on the cars are strokes, same as the road signs, so no picture memory. no real railroads.
- after touching it, or a road near it, run `node tools/traincheck.js`. it runs a train through every crossing with traffic on, then parks one of everything on the tracks. `--only 0,5` does some of them.

## the stupid light

11th at washyursister. there's a red light, then train tracks, then another red light, and when the first one's green the second one's red. so half of everybody ends up parked on the rails. the tracks and the gates are in `web/trains.js`, what happens to people is in `web/stupid.js`, and the streets are `tools/stupid.py`.

![the stupid light](plans/stupid-light.jpg)

- the tracks are `SPUR`, a short line that comes out of its own hill by NotOK, cuts the corner and gets on the main one. its trains are short and run `LATE` seconds behind the regular ones, so they never meet. traincheck makes sure.
- a crossing with `dumb` on it is one of the two bad ones. it closes for trains like the rest, and also whenever it feels like it (`lies`). it drops in under half a second, the good ones take two.
- a gate that lands on the middle of a car cuts it in half. on a hood or a bumper it's only a dent. waiting for luck took forever, so every so often a gate gets an `itch` and the next car under it is the one. your odds are about one in three, theirs aren't. it leaves your car alone on a mission.
- half a car is a real car with `half` on it, 1 for the front and -1 for the back. it's dead, it's half as long, and trains, walls and traffic treat it like any other wreck. after 8 seconds they get dragged off to the grass, because traffic won't go around them and then nobody's left to cut in half. never more than 6 in the road or 10 altogether, and they go away once you're not looking.
- the first time a kind of car gets cut, `make` slices the up close model down the middle and puts a floor, a frame and torn up seats on the open end. it's done once and kept. bikes and diggers don't get cut.
- most drivers there pull up for the second light and stop on top of the rails (`q.dumb` in drive.rs). everywhere else they know better.
- about half a minute before a train gets there the first light goes green and the one past the tracks goes red (`TRAINS.soon`). so there's nearly always somebody on the rails when it shows up.
- a few more cars than usual head that way when you're near, out of the same total. the ones that end up on the rails come from the little light's side, so that side gets filled first (`LINE`).
- nobody turns around in that jam (`turn_back` in stuck.rs), and westport's one way. both used to plug up the first light, and then the train had nobody to hit.
- the gates that go by the clock are the same for friends. the itchy ones and who got cut are only on your screen, same as the traffic.
- the way the two lights work against each other is `vs` in map.json's `ctrls`: the number of the corner it's the opposite of.
- if map.json gets rebuilt, run `tools/stupid.py` again after everything else. `node tools/traincheck.js` checks somebody gets cut and somebody gets hit.

## the cars

every car is made from numbers when the game loads, no model files. `web/cars.js` is the toolbox, `web/carkinds.js` is what makes each one its own car, and the rat rod has its own file, `web/ratrod.js`. no real makes or badges.

a body is a skin stretched around the car's outline with the wheel arches cut out. lamps, grilles, bumpers and trim are patches laid on that skin, so they wrap the corners. the cab is a second skin on top. to change a car, edit its numbers in carkinds.js. size and how it drives live in `VEH` in models.js, and the wheels sit where they always did.

there are two of each: about 15,000 triangles up close, about 3,500 far off. render3d.js picks by how big the car is on screen. the up close ones get made in the body shop (`shop.js`, see "the first ten seconds").

the up close ones have glass you can see through (`web/seats.js`). it adds about 500 triangles of seats, dash and wheel to the car's own mesh, pulls the real windows out into a second mesh that gets drawn last, and slices the cabin out of the body (`hollow`), since the body runs right through it. the driver is one of the people, sat down, hands bent to reach that car's wheel. the first time somebody sits in a kind of car it measures the roof over their head (`bend`). if it's tight they lean back, and if that's still not enough they get a little smaller. boots and robes stop at the car's floor, door and front wheel. drag them out and it's the same person. behind the car and in the driver's seat you only get drivers within 30 m. far off cars have plain dark glass.

a new car gets all of it for free if it's made with `cab()` and has a line in `CABIN` (cockpit.js). glass that's just stuck on a wall stays solid. it also needs its tire size in `WHEEL` (render3d.js), and if it's a hatch, its name in `NOTRUNK` (wreck.js). if a back corner turns black, the cab reaches too far back into where the body curves in.

the tantrum is the little blue hatchback, because somebody asked for one. it's always blue. slow, light, easy to turn. about 1 in 20 cars in traffic. picture: plans/tantrum.jpg.

## the jacked up one and the long one

![the jacked up one, and the f409](plans/big-trucks.jpg)

`jacked` ("the overcompensator") and `f409` are in with `pickup` and `lifted` in `web/carkinds.js`. all four trucks come from the pickup's numbers. `A` slides the nose, `T` slides the tailgate, `C` is the back of the cab and `u` is how high up it all is, so to make one longer, change `len` in `VEH`. the f409's bed is twelve feet at `len: 7.8`. `long: 1` keeps it out of parking lots, it doesn't fit in a space. to park one somewhere, put it in a place's own list with `t: "f409"`, like the white one at NotOK (`PARKED` in `web/homes.js`). together they're about 1 in 10 in traffic. no make, no badge, just the name across the tailgate.

## the june bug

![june bugs](plans/june-bug.jpg)

the round old one with the motor in the back, because ryan asked for one. type `junebug`, about 1 in 30 in traffic, in the old colors. slow, light, turns on a dime. no make, no badge, no number on the side, keep it that way. about 14,000 triangles up close and 3,300 far off.

- the body in carkinds.js is a narrow egg with no wheel arches in it. the four `fender`s are their own shapes bolted on the outside, `ridge` is how tall one is as it goes over the wheel and `out` is how far it sticks out. `floor: 0` skips the regular floor, since the wheels are outside of the body.
- `rear: 1` in `VEH` means the motor's in the back, so that's the end it smokes from.
- the windshield stands almost straight up. if you move it, move the driver too (`eye` and `wheel` in `CABIN`), or the dash comes out through the hood.

## the rat rod

it's the car you start in, there's one of it, and traffic never spawns it. it's ryan's real car, measured off his photos, so the shape isn't up for grabs. how it drives is `VEH.ratrod` in models.js, what it looks like is `web/ratrod.js`. about 21,000 triangles up close, 4,000 far off.

`skin` is the body: `STOPS` is how wide it is along its length, `SIDE` is how the side bulges in and out at the door, the fender and the tail, `CROWN` is how much the trunk humps up. the doors, quarters and trunk are one sheet stretched over that, and the lamps, handle and panel gaps are laid on top of it so they follow the curve. in front of the doors there's no body, just the cage, what's left of the fenders and the engine, made of bars, sheets and boxes. everything's in meters, z is minus at the nose, 0 is the middle of the car.

it says itself what breaks off: anything made inside `m.piece("front", ...)` leaves with the front, `"stay"` never leaves, and `m.cuts` is where the doors and the trunk lid get sliced. no plate number and no badges on it, keep it that way. picture: plans/rat-rod-before-after.jpg.

`dash` is the inside, ryan's real dash off a photo: a bedliner box, an orange plate with five yellow gauges, the ignition and kill switch panels, five lit switches, his wheel and shifter. cockpit.js calls it instead of its own dash when a car's gauges are `"box"`. the gauges are real (speed, revs, oil goes with revs, water climbs as the car gets beat up, the amber lamp is the blinker or a hurt car). there's no radio in it because he hasn't got one. picture: plans/rat-rod-dash.jpg.

the top comes down. `FOLD` in ratrod.js is one piece of shader that moves the cloth, and it's used three times so they can't disagree: outside (shaders.js), in the shadow (`topDepth`), and from the driver's seat (cockpit.js). corners that move are marked with their seam number when the car's made, `soft` says which. the front half of the roof stays right side up and ends up as the lid on the pile, the side windows go down first, and the windshield frame doesn't move. `v.down` is where it's headed, `v.top` is how far along it is, and `SAVE.top` remembers how you left it. friends see it too. no other car has one. `node tools/topcheck.js` tests it. picture: plans/rat-rod-top.jpg.

## the side by side

ryan's utv, off two photos of the real one. it lives in `web/sxs.js`, and traffic never spawns his. the plain ones you see around town are `creek`, same file with `plain` on: no stripes, no winch, a painted roof. about 12,500 triangles up close. same idea as the rat rod: meters, z is minus at the nose, `both` mirrors the right side to the left. `hood` is the height of the hood anywhere on it, so the stripes laid on top follow it. `cage` is the bent tube, `cab` is a shape nobody sees that the windshield gets cut from and the seats get measured off of. the bumper and the tailgate break off, nothing else does. no names or badges on it, keep it that way.

## the golf cart

green, lifted, light bar, back seat facing the wrong way. it lives in `web/cart.js`, and there's one, parked at methica's lab. traffic never spawns that one. the stock ones you see around town are `earlybird`, same file with `stock` on: not lifted, golf bags on the back. about 11,000 triangles up close. everything but the axles is drawn at the stock height and then moved up by `LIFT`, so that's the number to change if it needs to be more ridiculous. `open` in cockpit.js is how high the floor is, for things with no doors. no badges on this one either. picture: plans/golf-cart.jpg

it's open, so `open: 1` in its `CABIN` line (cockpit.js) means no doors, no roof lining, no wipers, one bench, and the cabin doesn't get hollowed out. from the driver's seat the cage and roof you see are the outside of the thing. the windshield's scratched: seam numbers past 30 on the glass do that in shaders.js, `uOld` does it from the inside.

`dirt: 1` in `VEH` is what makes it an off road rig. grass and mud don't cost it any grip or speed, standing water barely slows it down, and it throws dirt. it does about 63 on the street and on grass, where the rat rod, the sedan and the lifted truck top out around 56. any car can have it.

it's in `KEPT` right next to the rat rod, so it's always in its spot too.

## the grocery getter

ryan's family suv, with everything done to it that a family suv shouldn't have. one of it, parked in his driveway, and traffic never spawns it. type `getter`, built in carkinds.js like the regular cars. about 18,000 triangles up close, 4,300 far off. no badges, no brand's name, no plate number, keep it that way. picture: plans/grocery-getter.jpg

it's the fastest thing in the game, about 278 mph, and it's supposed to be easy anyway. three numbers in `VEH` do that, and any car can have them:

- `press` is the air pushing down on it, like a wing would. it adds grip and brakes the faster it goes. over 90 mph, a car with `press` also reads the road ahead and eases itself back from the edges, so on the loop you can let go of the wheel. past 180 it helps you turn, too, if you're already turning that way.
- `geared` stretches the gears out, so it doesn't run out of them at 160.
- `fire` is where the flames come out: how far back, how far to the side, how high, how big. they pop when it shifts and when you let off.

`node tools/fastcheck.js` drives it around the whole loop flat out, both ways, with somebody a third of a second late on everything. `--hands-off` lets go of the wheel. run both after changing any of those, or the rails. it takes other cars too: `node tools/fastcheck.js ratrod`.

## the dreamsicle

ryan's old orange coupe, matched to his photos and left close to stock: black roof, black wheels, blue brakes, four pipes. type `dreamsicle`, in carkinds.js, one of it, next to the grocery getter in the driveway. about 185 mph. same rule, no badges, no brand, no plate number. picture: plans/dreamsicle.jpg

## the white whale

ryan's old white suv, off his photo. type `whale`, parked on the blacktop behind the house. about 165 mph, which is a lot for something that size, and `loud` in `VEH` is how much louder the motor is than everybody else's. the glass from the back doors on is just black (`"B"` in `wins`, `noR: "B"` for the back window), so nobody sees in. no badges, no plate number. picture: plans/white-whale.jpg

## the blue heeler

sara's, off a photo. type `heeler`, a two door box with a hard top, fat tires and a spare on the gate, parked next to her chair. about 120 mph and it doesn't care if there's a road (`dirt: 1`). no badges, no plate number. picture: plans/blue-heeler.jpg

`solid` in `CABIN` (cockpit.js) is for cars you can't see into the back of. the game hollows out every cabin so you can see the seats, and on a square car that eats the rear corners. `solid` is how many meters at the back it leaves alone.

## 18 wheelers and trailers

![one of each](plans/trailers.jpg)

`web/trailers.js`, after the title's up. the truck is `hauler` and it pulls a box, a tanker, a flatbed with pipe on it or a low boy full of scrap. regular pickups pull a bass boat, two jet skis or somebody's old washers. all the names on them are made up, keep it that way.

- a trailer is its own thing in `cars`, so it gets drawn, hit and driven around like a car. `rig` on the trailer is whatever's pulling it, and `rig` on the truck is the trailer. if one goes away so does the other.
- the wheels only roll the way they're pointed and the front goes where the hitch goes (`bend`). that one rule is the swing, cutting the corner, and jackknifing when you back up. it straightens out a little by itself in reverse, because the real thing isn't fun.
- in traffic rust drives the truck and knows how long it is: they leave room for the tail, turn wider, stay on the big roads and don't stop in the middle of an intersection (`tail` and `boss` in drive.rs, `big` in legs.rs and path.rs). if the trailer would end up in somebody, the truck doesn't get to take that step (`lane`).
- `much` is how many: about 1 in 8 on the interstate, twice that by the refinery and the port, next to none in the neighborhoods. `PULLS` is how often each pickup has something behind it. `env.tows = 0.5` makes it half of traffic, for testing.
- hit a trailer hard and it comes off. back up to one that's sitting there and it hooks on. a tanker burns for a couple seconds first.
- the camera backs up so you can see around it. friends see what you're pulling, their phone does the dragging.
- a new one goes in the list at the end of `models.js` (`pin` is middle to hitch, `axle` is middle to wheels), in `MAKE`, and in `SEMI` or `SMALL`. the order in `KINDS` gets sent to friends, so new ones go on the end.

`node tools/trailercheck.js` drives every kind around, backs it up, wrecks it and hooks it again. `node tools/trailercheck.js traffic` watches a pile of them on the interstate, by the port and downtown. half a minute each.

## motorcycles, scooters, carts and side by sides in traffic

all of them are in `VEH` in models.js. new kinds go at the end, playing with friends sends the number.

![what's on the street](plans/street-rigs.jpg)

- `ODD` in npc.js is how many there are, by what kind of road it is: motorcycles first, then the small slow stuff. about 1 in 5 of what's driving around is a motorcycle. it was 1 in 11 and you could go ten minutes without seeing one.
- `possum` is the big cruiser: tall bars, bags, two chrome pipes, loud. `badidea` is the sport bike: plastic, bright, folded up over the tank, and 4 out of 5 of them go way too fast. `scooter` is a step through moped and `minibike` is a lawnmower motor in a pipe frame. they're all built in bikes.js.
- `KIN` in riders.js is who rides together. cruisers go around 3 to 6 at a time in a club, two wide. sport bikes go in twos and threes. those stay on the road, the dirt bikes don't. there's more of them riding alone in regular traffic.
- `earlybird` is a stock golf cart and `creek` is a plain side by side. `slow: 1` keeps something off the interstate, the ramps and the biggest roads (`choose` in legs.rs), and `cruise` is as fast as they'll go in m/s. `two: 1` means two wheels, so it leans and falls over.
- `paints` is what colors a kind comes in. leave it out and it gets a regular car color.
- `DRESS` in bikes.js is who rides what. `lid` in people.js is how many wear a helmet. this is texas.
- each one has its own sound, `VOICE` in audio.js.

## slabs

![slabs](plans/slabs.jpg)

long square sedan, candy paint, and wire wheels with the spokes sticking half a meter out each side. it's a houston thing and a black car culture thing, and it's done right or not at all: the cars look good and nobody driving one is the joke. no real car or wheel brands. type `slab`, the body's in carkinds.js, the spokes and what they catch on are `web/slab.js`. about 18,000 triangles up close and 4,700 far off, with half the spokes and fatter ones so they don't shimmer. lod.js thins that out again.

- `poke` in `VEH` is how far the spokes stick out, `axles` is where the wheels are. the car's own box is still just the car, so traffic and parking work like always. `BUMP.pokes` is the four little boxes for the wheels.
- light stuff they touch gets knocked down. a pole, a tree or a wall throws sparks and pulls you toward it. the car next to you gets scratched, and it goes both ways: drive up on one in traffic and yours gets it. two traffic cars leave each other alone, or it'd jam up.
- `sway` is how far it drifts side to side in its lane with nobody in front of it (`swang` in drive.rs). `cruise` is about 25 mph, `slow` keeps it off the interstate, and `SLABS` in npc.js is how many.
- there's always a red one parked across from suds & duds, `HOME` in slab.js.
- `node tools/slabcheck.js` checks all of that, about half a minute.

## dirt bikes and quads

ryan heard some go by outside, so now the town has them. the machines and whoever's on them are `web/bikes.js`, where they ride is `web/riders.js`. anything with `bike: 1` in `VEH` goes through both.

**who's riding.** groups of two to five, up to a couple groups at once, more of them late at night. one leads, the rest follow the trail it leaves (`trip = "tail"`). on the street the leader drives like traffic with `wild: 1`: faster, rolls stop signs, runs a red if nobody's coming, stays off the interstate. when there's open grass it leaves the road (`plan`), does loops, stops and revs, then finds a street again. they come and go where you can't see, same rule as traffic (`NPC.hiddenSpot`). they aren't counted as traffic. now and then there's one parked with nobody on it.

**riding one.** walk up and take it like a car. floor it from slow and the front end comes up. hit something hard and you come off (`spill`), so do they, and it takes less if a car did the hitting.

![coming off](plans/bike-crash.jpg)

**coming off.** `web/flop.js`. there's no clip for it. the person turns into 13 dots tied together (`BONE` is how far apart, `APART` is no closer than this) and the dots fall, bounce off cars, walls and poles, and drag till they stop. then `pose` points every bone where the dots are. they keep the speed they had, the bike doesn't, so they go over the bars, or backwards if they got hit from behind. so no two are the same.

- `spill` in riders.js is how hard a hit it takes, in m/s: 5.5 for them, 9.5 for you, more on a quad. over 17 and they don't get up.
- while it's going they have `flop` and `limp`, and npc.js leaves them alone. after that it's the getting up from `fists.js`, hands and knees first if they landed on their face. you're down 2 or 3 seconds, they lie there longer.
- a friend sees you go down with the regular fall, not this one.
- `node tools/flopcheck.js` wrecks one of everything and runs over a bunch of people, about 15 seconds.

![before and after](plans/hit-by-cars.jpg)

**getting hit.** same dots. `FLOP.struck(person, car)` stands them up and hits them: whatever's lower than the hood goes with the car, the rest doesn't, so a car takes their legs out and a flat truck throws all of them. the side of a car spins you more than it throws you. after that it's the same falling and bouncing as above.

- anything that runs people over goes through `GAME.ram(person, car, how much it hurts, who did it)` (it lives in flop.js): cars, trains, excavator arms. use that, not `hurt`, for anything new with wheels.
- under 9 mph they get shoved, 11 for you. what a hit takes off you didn't change.
- bands, mission people and the crew hold their spot unless it kills them. a lot of code thinks `down` means dead.
- any way you die plays at 70% speed, so you land before the hospital. getting busted is still 30%.
- spade gets the plain fall. he doesn't go flying.

![shot and blown up](plans/shot-and-blown-up.jpg)

**shot and blown up.** `GAME.hurt` goes through flop.js, which hands anybody it kills to `dropped`: a push up high and the knees quit. it doesn't matter what did it, so new ways to die get this for free. `thrown` is explosions: up and away, end over end, harder the closer they were, and the ones it doesn't kill get thrown too (same rule about bands and mission people).

**the rider.** nobody's animated. `pose` works out every joint each frame: hands go to the grips wherever the bars are pointed, feet to the pegs, the back bends till the arms reach. so any person model fits. if somebody's arms are never going to reach, they sit up straight and hope. `lean`, `wh` (the wheelie), `stand` and `tuck` get figured out from how it's moving, so a friend's bike does it too with nothing extra sent. in first person your head and chest shrink to nothing so you can see your hands.

**parts that turn.** `whl.w` on the model is 1 for a wheel. 2 turns with the bars, 3 turns and spins. they go around a slanted line, `RAKE`, the way real forks do.

**the sound.** `hear` in audio.js. the four closest ones get a voice, up to 460 m off, louder at night. the dirt bike's a two stroke, the quad's a thumper, the cruiser's a big lazy twin and the sport bike screams. far away you only get the low end.

to add one: a line in `VEH` with `bike: 1`, its measurements in `KIND` (bikes.js), and a function that builds it.

## in the driver's seat

`web/cockpit.js`. it's `env.camMode` 4. every car has an inside: dash, wheel, hands, gauges that read right, mirrors that show what's behind you, visors, seats, wipers. each one gets built the first time you sit in it, 21,000 to 35,000 triangles.

the pillars, roof and window openings come from the same `cab()` numbers as the outside, so they line up on their own. the rest is one line a car in `CABIN`: where your eyes are, the wheel, which gauges, colors, and the junk hanging off the mirror. a new car without a line gets the sedan's.

your arms are `web/hands.json` and `web/p/hand.webp`, one whole makehuman arm used twice, shoulder to fingertips. `tools/people/hands.py` turns it to face the wheel, closes every finger and the thumb until they touch the rim, and saves how shaded each spot is and how far up the arm it is (0 the wrist, 1 the elbow, 2 the shoulder). it's never cut anywhere. the hand's stuck to the rim, the shoulder's stuck to you, `limbs` in cockpit.js works out where that puts the elbow, and the shader bends the skin and the sleeve together off those three pieces. `comfy` picks the easiest way to hold on for 25 wheel positions, once a car, so it works in a new one with nothing to set.

`ARMS` in cockpit.js is one line a person: skin, sleeve color, where the sleeve stops, how loose it is. somebody new needs a line. tattoos show too: the ones from the shops get drawn right on, ryan's own are `web/p/ryan-ink.webp` (`tools/crew/arms.py` makes it, `RYANS` says where each one goes). `node tools/armcheck.js` turns the wheel both ways in every car and makes sure nothing comes off, stretches or jumps. about 20 seconds.

it draws after everything else with its own depth, so a dash 40 cm away and a tower a mile off can share a picture. the sun comes in through the windows by math (`open` in the shader), not the shadow map. trees and buildings shade it, street lights pass over it.

all the mirrors share one small picture of what's behind you. `mir` in `Q` (main.js) is how many frames go by between new ones. 0 is off, and that's what the lowest graphics level does. your own car's glass and wipers don't draw while you're in it, cockpit.js has its own with the rain on them.

## the people

18 of them, in `tools/people/cast.py` (body, clothes, hair, hat). `bake.py` shapes the makehuman body (`shape` is where the bellies and the faces come from), fits the clothes, paints one picture each and carries the quaternius moves over to 24 bones. `pack.mjs` thins them out to about 4,500 triangles close up and 1,500 far away. paths to the source repos are arguments, the repos are in CREDITS.md. run bake.py with a name or two to redo only those, but pack.mjs needs everybody. bake.py wants numpy, scipy, pillow, trimesh and embreex.

`light.py` paints the shading into those pictures: how much sky each spot can see, wrinkles where cloth really bunches up (armpits, elbows, belly, knees, ankles), red noses, stubble. it's all in the picture, so it costs the phone nothing.

none of the ones on the street are from there anymore. six of them (skirt, dad, gym, polo, jeans, tank) ryan made in meshy. they kept the old names so saves and missions don't notice. the order is `tools/crew/pull.js` with `SIZE=2048`, `locals.py`, `pack.mjs`, `swap.py`. in meshy, ask for a plain white shirt and light gray pants. `locals.py` works out which is which and puts it in the picture's alpha, and the shader dyes it (`dye` in shaders.js). it also paints over real logos, meshy puts them on shoes, so look at the feet and the hats every time. if you rebake everybody, run `swap.py` again after.

the other ten (tee, long, suit, stripes, overall, plant, shorts, track, dress, sunday) came out of magica: one picture each, then its meshy t2 makes the model at 6,000 triangles. same steps, with near 6600, far 1600, face 4, uv 8 in odd.json, then `seams.py` and `eyes.py`. of the files you get back, take the one with no animation in it.

the ten makehuman bodies those replaced are still here, because people made characters out of them and those have to look the same forever. they're `web/crew/oldtee.json` and so on, and nobody on the street uses them. `looks.js` has both: the old ones kept their spot in `BODY`, which is what's in everybody's sixteen letters, and the new ones are at the end, and those are the ones in the character maker. the old ones are `hidden`: whoever's already got one keeps it, nobody else gets offered it. an old one comes down when somebody's wearing it and goes away after, and the new one in the same clothes covers till it's here (`sub`). so an exact look for a mission wants `oldtee`, and plain `tee` is the new guy. guests.js keeps two of them around at a time. after touching any of that, take everybody's picture before and after with `tools/portraits.js` and compare.

getting a magica body ready for the character maker takes a few more, in this order, on what's in `web/`: `dyed.py` so the clothes take a color, `gutter.py` for light slivers down dark clothes, `hemline.py` for shirts that end in teeth or white dashes (`dyed.py` makes those worse, so this goes after). `back.py` was for the plain dress only, her hair's shadow was painted on it. then it needs a line in `LOCK` (which corners are hair and which are hat) and one in `NAPE` (the middle of their neck, their bones sit ahead of it).

their own heads have hair, hats and beards built in, and those don't come off. so they keep their own head only if you leave it alone. pick a haircut, a hat, a beard or skin a lot lighter than theirs and `LOOKS.settle` gives them one of the twelve faces, same race. `LOOKS.free` is what they could have after that. `faces.js` and `crop.js` both check `NAPE` to know it's one of these.

the boss, the oils lady, the hoa president, the crawfish guy, corky and ron are too big to have around all the time. `FOLK.lend(name, stand in, where)` gets them when you're within 170 m and throws them out past 260, and the stand in covers till they show up.

the four cops are ryan's too, out of meshy: the mustache, the bun, the kid and the belly. they came dressed, so it's `pull.js` with `SIZE=2048`, `locals.py`, `pack.mjs`, then `tools/crew/cop.py web cop=<pack.mjs out dir>`, which cleans off the badge and patches meshy made up and puts ours on. near 4800, far 1500, face 4, uv 8 in odd.json, `tall` 1.8, 1.73, 1.77 and 1.79, `palms` .6 for cop2 and 1.3 for cop3. do them one at a time. swat's still the gym guy with a uniform painted on: `cop.py web swat`. "cop" and "swat" are always loaded. `cop2`, `cop3` and `cop4` sit in `web/crew/`, and `police` in people.js gets them when there's a cop around and throws them out after. a phone holds one extra at a time, a computer all three. `env.police = 1` loads everybody, for pictures. a new one is a file in `web/crew/` with `many: 24` in it and its name in `FORCE`. the badge says 409 and it isn't anybody's real one, keep it that way. `node tools/copcheck.js` gets itself chased and looks at who shows up.

parts carry a color group: 1 shirt, 2 pants, 3 hair, 4 hat, 5 the old gun (never drawn now), 0 keeps its own color. gray cloth in the picture gets the person's own shirt and pants color. standing around is made up in people.js (`stand`), because the stock idle looks like a fight stance. they lean on one leg and switch every so often, and some cross their arms or put a hand on a hip. `build` measures each body's waist and chest, so the hands land on the outside of a belly and not in it. how tall they stand comes from their own legs, so the one they're leaning on is straight. the running clips are hunched way over, `PERK` straightens them up. if people.json doesn't load, the old drawn ones come back.

carrying the gator is `cradle` in people.js. it measures whoever's got it, puts the gator against their belly a bit under the shoulders, and sends both arms under it. missions.js reads where that is off `player.held`. don't go back to one fixed height, everybody's built different and it floats.

guns are `web/guns.js`, hung on the right hand's bone. `p.gun` is which one ("pistol", "smg", "shotgun") or 0. the crew's hands are all different sizes, so `GRIP` says where the grip goes for each of them. add somebody to the crew and check theirs from both sides, or it ends up inside the hand like ryan's did. `wield` in people.js puts both hands on it: `HOLD` is where the grip goes from the shoulder and where the other hand grabs. it points at the ground till somebody aims.

## what people on the sidewalk say

ryan: "the overwhelming sentiment of the town is god i can't wait to get out of boomont". so walk up to somebody, or roll up slow, and they'll tell you. it's all in `web/gripes.js`, and it comes down after the title.

- ten voices, and which one somebody gets goes by which body they've got (`VOICE`, and `PAINTED` for the same body with a different paint job). a new body in the crowd needs a line in there or they don't talk.
- one person at a time, then nobody for 22 to 45 seconds. nobody says it twice. some lines are only for rain, night, or a hot afternoon. run into somebody and there's a couple for that, unless you've got a gun out.
- they're quiet on a job, with cops on you, and while monica or anybody else is talking. out in the other towns nobody says boomont.
- the sound comes from where they are and moves with them (`place`). it's under the radio on purpose.
- the recordings are `web/voices/town/<voice>-<line>.mp3`, counted from 0. h1 and h2 are the ones for running into them. change a line and it needs a new recording. put new ones on the end, or every number after it is wrong.
- it's the regular crowd. people with names, family, corky and ron aren't in it.
- characters people made say their own lines out loud too (`read`). those are `web/voices/folks/`, named by a hash of who it is and what the line says, and `list.json` says which ones exist. one with no recording just gets the words on screen, same as before. who reads for who is in `tools/voices/folks.json`, and `node tools/voices/jobs.js` prints every line that still needs recording. if ryan changes a line on his page, the old recording quits matching, so it's never the wrong words.

`node tools/gripecheck.js` checks every recording and when they talk, about 20 seconds.

## making yourself

![make yourself](plans/make.jpg)

`boomont.com/make`, "make your own" where you pick who you are, or "change your character" in the pause menu. pick male or female, a build, a race, a height, what they're wearing, skin, hair, glasses, a hat, a beard, a top and colors, and play as them right then. "put them in the game" sends it to ryan, and if he says yes they walk around in everybody's town.

a look is sixteen letters, one for each thing you pick (it was ten before tank tops, eleven before sizes and fifteen before race, and those still work), so there's nothing to download and nothing to upload. `looks.js` has the lists. they're in people's saves and on the server, so only add to the end, and count it in `SIZES` in `server/folks.js` too.

- **build** (`shape.js`) is a real body under the clothes: a belly that hangs, love handles, a chest and lats, thighs, thick arms, thin ones. `shapes.json` says how far the skin moves for each build, all the way around the trunk, the neck and every piece of an arm and a leg, plus one flat picture each for boobs and butts. it's makehuman's own weight, muscle, cup and butt shapes, made by `tools/people/shapes.py`, with more belly on top (`FAT`) because makehuman's stop at a little chubby. `geo` looks every corner of whatever they're wearing up on that map and moves it, once, so it works on any outfit, the sewn tops, necks and tattoos, and a new body needs nothing but its `build` in `looks.js`. cloth goes straight across between boobs, skin (the bikini) doesn't. where a corner is decides what it's part of, not its bones, or cut off sleeves come apart from the arm. it's 76 kb and only comes down when somebody needs it. till then, and in costumes, the bones just get wider (`GIRTH` in `looks.js`, `form` in `people.js`) and boobs and butts are a soft bump in the shader, three extra texels at the end of each person's row (`W` in `people.js`, `suit.js` and `ink.js` read the same rows). `form` still moves arms and legs out to make room. to change how a build looks, change `BUILDS` or `FAT` and run `shapes.py` again.
- **height** (`EYE` in `looks.js`) is five of them, and it stretches the whole body. the first choice in each list is "however they came", which is what an old look gets. picking different clothes keeps the size (`sized`), and `kin` is what they'd wear if you switch male and female.
- **race** (`faces.js`) puts another head on whatever body you picked. every body came with one face, so clothes used to pick your race for you. there's twelve faces, six kinds, men and women, made from makehuman by `tools/people/faces.py` (it wants the same repos as `bake.py`) and packed by `faces.mjs`. they all share one set of corners in `faces.json` and get a picture each, `p/face-*.webp`. nothing downloads till somebody's got one on, and till it gets here they've got the face they came with. the shader throws away the body's own head from the chin up (`vCut` in `looks.js`), and `fit` builds a neck to go in between. the new heads stop right under the jaw, so a skirt grows down off that edge to the neck that's already there, and a plain wrap lays over both and fades out at each end (`veil`, it drops more and more dots). don't let two necks cross each other, that's a ragged line every time. picking a race sets a skin and hair color too (`RACE` in `looks.js`), and you can change those after. 0 is the face the clothes came with, and `race` on each body says which kind that is. a new body needs one.
- **skin and hair** are painted into everybody's picture. `looks.js` works out which corners of a body are skin and which are hair the first time somebody needs it, and the shader slides those from the color they were to the color you want. no new pictures. on the meshy bodies hair gets picked by where it is on the head and how bright it is (`LOCK`), so a new meshy body needs a line there.
- **parts** (`parts.js`) sit on the head bone, the way the motorcycle helmets do. the ball cap, hard hat and square glasses got cut off of three of the old bodies, and they're `hats` in people.json. the rest is built in code. everything's measured from between the eyes, and `head` in `looks.js` says where that is on each body. under a hat the hair lays down flat on that one head, up to where the hat starts (`BRIM`).
- **hair** (`locks.js`) is a few hundred locks, each one a skinny ribbon with a picture of strands on it, over a thin layer that hides the scalp. each lock starts at a root, gets combed whichever way that haircut goes, falls when it runs out of head and lays on whatever it lands on. a haircut is one entry in `HAIR`: `crop` is short, `hang` is long, `pull` is tied back, `curl` is a corkscrew. `edge` is the hairline, and everybody shares it. `shine` is how it takes light. 3,500 to 26,000 triangles close and 2,300 at most far away. short hair cut out of solid pieces looks like a helmet, that's what was here before. look at a new one from the front, side and back, light hair and dark, with a hat on, on a few different heads.
- **beards** (`grow.js`) get grown on each person, and so does the hair. it feels around their head for where the skin is and builds out from there, so a beard fits the face it's on. one shape for everybody is how you get a face sticking out of a beard. every haircut works on anybody, except a meshy body that's got its own hair modeled in, and `grow` says which ones do there. tank came with a ponytail modeled in, so `tools/crew/shorn.py` cut it loose (kind 6) and patched the back of the head and shirt, and it goes away when they get another haircut. run that again if tank ever gets redone. `FACE` says where the mouth is on those. the chin it finds by itself, because a guess put beards on people's necks.
- **the bikini** isn't in the first download. `sub` in `BODY` (looks.js) is what they wear till it gets here, and people.js goes and gets it the second anybody's got one on (`want`). it leaves again a few seconds after nobody does. clothes added later should work the same way, the first download's full. after a new bake of that body, `python3 tools/crew/navel.py web` once, or the belly button's too faint to see.
- **tank tops and crop tops** (`crop.js`) are cut out of the shirt they've already got. it takes the scissors to it, then builds the shoulders, arms and stomach that were never there. no new pictures. `relief` is what's on a stomach: the belly button (a real dent, the corners are packed in tight there), the line up the middle, the spine. `lean` is how much of that somebody's got. the top of the pants is new too, waistband and all, because under the shirt there either wasn't one or it was a mess. a corner's last `gk` number is how bright it is (128 is regular), that's how a seam or a belly button gets dark with no picture. the new skin has to bend with whatever it touches, so an arm copies the bones and the light off of the corners at both ends. look at it on the skinniest and biggest builds, that's where one thing comes through another. it's a few hundred ms of work, so for people in town it's done a piece per frame and they don't show up till it's ready. `tops` in `looks.js` says who can wear what.
- **the good version** (`fine.js`) is for one person at a time, whoever's being made, and you while you play as them. it cuts their triangles up small and rounds them off, about 30 to 70 thousand instead of 5, and a phone loads their picture full size. heads keep their shape because hair and beards are fitted to them, but the edge of the hair gets cleaner. somebody with tattoos gets the regular body, the ink's fitted to that one. nobody being looked at up close ever gets the far away version, even on the lowest graphics level. that's how elbows turned into spikes.
- **the screen** is `make.js`, in the same lot as the lineup. it turns the graphics up while it's open (`MAIN.pose`), since it's one person standing still, and turns them back down if the phone can't take it. people you make don't cross their arms, it bunches up at the shoulder.
- **sending one in** goes to `/folk/me` (`Folks` in `server/folks.js`). one per browser, by a secret in your save. a name is one word, lines are plain words, up to three, 70 letters each. no links, no phone numbers. changing one that's already in puts the new one in line, and the old one stays till it's looked at.
- **ryan's page** is `play.boomont.com/#door=` and a long secret. his browser remembers it, and his title screen says how many are waiting. he can type over the name or any line, or cut a line, before he says yes. it goes in his way, and the same rules get checked on the server. only a scrambled copy of the secret is in here. to change it, put a new sha-256 in `DOOR`.
- **in town** (`guests.js`) about one in six people on the sidewalk is somebody's, never two of the same one at once and never more than five, and they say something when you get close. they take a regular person's spot, so it doesn't add people. everybody's game asks for the list every ten minutes.
- **friends** in the same town see how yours looks right away. they don't get its name or its lines.

`node tools/makecheck.js` does all of it start to finish on a local server, about a minute.

## tacos and car washes

`web/perks.js`. an orange t on the map is tacos (hyena's and both taco smells), famished hamish's, an awful house or a bumholds, a blue w is a car wash. they work with cops on or off. off, it's free. on, it's $12 and $10.

- the crawfish guy (`web/crawdad.js`) is a food place with a person. he's on 11th hour from 8 in the morning to 9:30 at night, and if you run him off nobody's selling. same $12, same two minutes. he's made up, no name. his signs are in the picture of tall signs, and they're painted `[1.02, 1.02, 1.02]` because anything over 1 on a sign means don't light it up at night. he's in `PAINT` and not `LOOK` (places.js) on purpose: the picture of tall signs is full, and one more in `LOOK` knocks out every small sign, the hoops ones too. new food place: push one into `GAME.places` with `go: PERKS.eat`, `what` and `said`.
- tacos: full health, and for two minutes you run about half again as fast and hits take 40% less. pull up in the car or walk up.
- a wash: the car's 18% quicker for two minutes, less if you drive it through the grass. it doesn't fix anything, that's olson's.
- HELL on wheels is one you drive through. the map had it as a solid building, so `sortOut` in builds.js opens it up. suds & duds you just stop at.

a place with a `go` in `GAME.places` runs that when you're on it, and whatever text it gives back is the hint. `node tools/perkcheck.js` tests all of it in about ten seconds.

## bumholds

`web/bumholds.js`. the onion ring place. there's 17, about where the real map has that kind of place, and how many there are is the joke. ryan named it, and the burger (mackydeeznutz). the name's in one spot, `NAME`, and every sign, the map and the food text come from there. the big letters shrink to fit.

- keep it looking like nobody else. purple and cream, square letters, an onion ring on a pole. no arches, no red with yellow, no clown, no real menu names. the jokes aren't about who works there.
- it's one building drawn 17 times (`shapes`), and one 512 by 384 picture for all the little signs. the big letters and the rings are shapes, so they don't cost a picture.
- `SITES` is where they go, which way each one looks, and how the others say where it is. `old` means the real map had a building there with its own lot, so that one gets swapped. the rest get a lot, a lane all the way around and a driveway to the closest street. the spots on cardinger, minor, mlk, conked out and in most of the towns are ours, that part of the real street isn't in the game.
- one with a `town` goes up when the town does (`arrive` in towns.js).
- eating is the same deal as tacos. the ice cream machine only works at one of them (`works`), and half the time the others tell you which. that one lasts four minutes, then it breaks and it's a different one.
- the names and markers aren't on the big map till you zoom in, or 17 of them would push everybody else off.

`node tools/bumcheck.js` goes to all 17, makes sure nothing's in the way, and eats. about 40 seconds. picture: `plans/bumholds.jpg`.

## the shack

`web/shack.js`. it's on the west side of fine print road, north of town, past the last house and nowhere near anybody's family. on the map it's "go away", which is also what it says on the roof if you're looking straight down.

aaron lives there. he's in `web/crew/list.json` with `"at": "shack"`, and he stands out in front of the step (`POST`), because on the porch the roof hides him from straight above. play as him, or have a friend be him, and nobody's in the yard yelling. if his model hasn't loaded yet it comes "from inside". what he yells depends on how far in you've come: the road, the yard, the porch. it's different again late at night, if you knock something of his over, and if you're him and you're home. the lines are `SAY`. keep them under 90 letters or they don't fit on a phone. he's grumpy and that's the joke. nothing about being broke, the service or anybody's head.

the walls are `solid`, so you can't knock the place down. everything in the yard falls over. the signs are one 512 by 256 picture, 1024 on a computer. `node tools/shackcheck.js` walks up, tries the door and drives over his signs. pictures: `plans/shack.jpg` and `plans/aaron.jpg`.

## the green thing

![the green thing](plans/green-thing.jpg)

a big fuzzy green costume with lips, two eyes that don't agree, a mane, a pocket with its own face and a comb that's way too big. you get it for winning "bad hair day", then it's "costume" in the pause menu. it goes over whoever you're playing as, and that's their own face in the mouth. stand still in it and you comb your beard, whether you have one or not. friends see it.

the mission starts on 11th hour south of colder. chase the thing down colder in animal control's truck (you can't hurt it, it bounces), comb out whoever's in there (tap punch), and then you're the one everybody's calling in.

it's all `web/suit.js`, built out of numbers and no model file. `sew` makes one to fit somebody's bones the first time they put it on. `body` is what's left of them inside: face, hands, shins and feet. everything else gets left out so a cape or a belly can't poke through. everybody's own hand is stuck open, so whoever's holding the comb gets a different one, `fist` in guns.js, in the color of their own (off their picture), and theirs gets folded away. `p.suit = 1` puts it on anybody. `node tools/suitcheck.js` checks all of it in 20 seconds, everybody we've got included.

## tattoo shops

`web/ink.js`. four of them, made up names, in buildings that were already on the map with nothing in them: **spell chek tatoos** on felon, **hold still tattoo** on libre in old town, **that's permanent** on newish orleans downtown, **regretomania** on no parkin' at fanny pack, downtown. walk up to the door on foot and it asks. left and right picks the drawing, up and down (or the buttons) picks where. $60 with cops and missions on, free without. the laser's $40.

- what you get goes in `SAVE.ink`, one list for each person you can be, and friends see it.
- the drawings are in `ART`, drawn by code, 100 tall. to add one: draw it there and put its name in a shop's `what`. the sheet has room for 12 square and 8 wide. it's got 10 and 8, so for another wide one make it bigger in `sheet`, `CELL` and `iCell` first.
- a tattoo is a thin piece of that person's own skin with the drawing on it, cut out the first time it's needed. so it bends with them, works on everybody, and nobody's picture gets touched. on dark skin the black lines go light so you can read them.
- it only offers spots that are bare skin. it looks at their picture to tell, and at the model for hair or a skirt hanging over it. `TAKEN` is for people who already have real ones there. ryan does, those don't get inked over.
- arm, shoulder and hand ones show from the driver's seat too (`tats` in cockpit.js). none of them show past about 34 meters.
- the names over the doors are in the wall sign picture with everybody else's. the drawings in the windows, the boards and the roof signs are on their own small one (`signs`), because the big one only holds 96 and it was full. anything past 96 just doesn't show up. on a phone there's no memory for a second picture, so they go in the last few empty rows of the big one at half size (`PACK`), and only get their own if those run out.
- on the map they're a heart that says mom (`mom` in hud.js). the word shows up when there's room to read it. the website map gets a plain heart. the sheet of drawings doesn't get made till somebody's got one.
- `node tools/inkcheck.js`, 15 seconds. pictures: plans/tattoos.jpg, plans/regretomania.jpg

## essential oils

`web/oils.js`. she's out front of HELL, marked casket, wahblues or one open register, whichever you're closest to, letting the cart guy have it. there's only ever one of her. walk up or pull up slow and you hear it. ryan got the first line off the tv, the rest is ours.

- she always opens with `QUOTE`, then the store's own `bit` the first time you're there, then one of `BITS`. `her:` and `him:` say who's talking. keep it short, it has to fit on a phone.
- to add a store, add a line to `SPOTS`: where they stand, `a` is which way the store is.
- cars, guns and fists send them running, then they walk back and pick it up again. they keep quiet on a mission or with cops on you, and go home at 10:30.
- it's captions only, nobody's recorded it.

`node tools/oilcheck.js` goes to all four and listens, about 20 seconds. picture: `plans/oils.jpg`.

## the wrong house

`web/grandmas.js`. three grandmas ring a doorbell, walk right in, find out it's not the house they wanted, hurry back out and say sorry to the camera. something like it happened around here and millions of people watched the video. the three of them, the houses and every word are made up, so keep real names and faces out. the joke's the situation, never them.

- they turn up in the daytime when it's dry, at a front door up ahead of you on a regular street. first one's a bit over a minute in, then every twelve to eighteen minutes. they wait till you're close to go for it.
- the doorbell has two buttons. "go see it" (t, d-pad up) parks you out front looking at the house and starts it over, so you never get there late. "no thanks" (n, hold d-pad right) and there's no grandmas for a day, even if you close the game. `visit` and `nope`.
- you see it from the street and on the doorbell, up in the corner. then whoever lives there posts it and the views go up. it's the real scene from a second camera, 10 times a second (`peek` in render3d.js), and only while it's on the screen.
- `BITS` is what happens in the house, one line each: ring, in, out, sorry, post. `TOP` is the comments, `TALK` is them arguing on the sidewalk after.
- the door that opens is `b.door`, from `house` in builds.js. anything else that needs a front door can use it.
- never within 110 meters of a house on the map that belongs to somebody (`KEEPOUT`).
- come at them with a car and they scatter. they can't get hurt. no show on a job or with cops on you.
- captions only, nobody's recorded it.

`node tools/grandmacheck.js` watches it all over town and scares them once, about a minute. `--pictures folder` takes eight, from a car and on foot. picture: `plans/grandmas.jpg`.

## pretty flat skate plaza

`web/plaza.js`. a round concrete skate plaza downtown, on laurel and hardly where magnolia comes in. there's a plaza like that downtown for real. the round shape, the star and the seven stairs come from what's been written about it. the name, the rules on the sign, the banks and everything lying around in it are ours.

- the ground really goes up. `high(x, y)` in there is how high it is, and `mounds` in core.js is the list groundAt() looks through, so cars, people and the camera all go by the same number. want another hill somewhere, push one of those.
- the bank's a curve you can roll up, five feet tall. a car at 30 mph or so leaves the lip. the grass on the outside has the same shape as the slopes beside the interstate.
- `foot(x, y)` is the same thing with the seats and stairs in it, so feet land on the steps. cars ride the slope under them.
- the ledge, the flat bar, the walls by the stairs, the handrail, the boards, the can and the signs all fall over.
- its sign goes in the picture of tall signs. that picture had filled up, and raunchy park's and the crawfish guy's signs were coming out blank. `SMALL` in places.js is who gets a small spot now so there's room for them. if a hand made sign ever goes blank again, that's the first place to look.

## L

`web/goth.js`. somebody in all black out front of the skate plaza, 10 in the morning till 10 at night, in this heat. walk up or pull up slow and you hear about it. the name's just L.

- `SPOT` is where L stands, `WHO` is whose body it is, `NAME` is what the captions say. change any of them and nothing else has to move.
- `BITS` is what L says. the first one's always first, then it's a shuffle. `DARK` and `WET` are for night and rain. keep it short, it has to fit on a phone. the jokes are the heat, the hill and the band, never anybody's looks.
- standing there, running from a car and walking back is `work` in oils.js, same as the oils lady and the crawfish guy.
- the body comes out of `tools/people/` like the first 18, with the line at the end of `cast.py`. `bake.py ... goth`, `pack.mjs ... goth`, then the one person in out.json is `web/crew/goth.json` and the picture's `web/crew/goth.webp`. the band shirt, tights, striped sleeves, makeup, thick soles and buckles are all made in `bake.py`. if somebody makes a better one in meshy, it goes through `tools/crew/` like the skater's did and keeps the same name.

`node tools/gothcheck.js` walks up, listens, runs at L with a car, comes back at 3 in the morning, then takes the stairs, jumps the lip and knocks the whole plaza over. about 20 seconds. pictures: `plans/goth.jpg`, `plans/plaza.jpg`.

## the guitar player on downleaux

somebody really does stand in that median and play for whoever's stuck at the light, so ours does too. made up face, no name, no logo on the jacket. the jokes are about the light, never about him, and he's not asking anybody for money, so there's no cup and no sign. keep it that way.

- he's the work shirt guy (`polo`) with a canvas jacket, a ball cap and a beard. `cd tools/crew && python3 picker.py` builds him (numpy, scipy, pillow). the sleeves and the waist are the old shirt let out, the cap and the waistband are new pieces.
- everything else is `web/picker.js`. `SPOT` is where he stands, `F.bits` is what he says, and `wood` is the guitar. `on(u, v, w)` is a spot on it: along the neck, across the strings, out the front.
- his songs are recordings, `web/sounds/busk-*.mp3`, about half a mb each. the one he's playing comes down when you get close. they're a real steel string guitar, one note at a time, put together by `tools/busker/make.py`. they're all ours, so nobody else's songs in there.
- what he plays is in `tools/busker/songs.js`, and running it prints the tabs. one person can really play all of it. the chords and the speed are in `SONGS` in picker.js, because his hands need those too. change either one and run `make.py` again.
- his hands go by where the recording is, so they can't drift apart.
- pull up next to him and your radio turns itself down. honk and he says thanks. he goes home at 9:30 and when it rains.
- `calm: 1` is why he doesn't run every time a car comes around the curve. it's for anybody who stands next to traffic (`work` in oils.js).
- `FANS.add(name, who)` is how somebody in their own late file gets on the list in fans.js.

`node tools/fanscheck.js picker`, a minute and a half.

![the guitar player](plans/picker.jpg)

## the ex

somebody on facebook asked for an ex who's nice to you some days and tries to kill you on the others. made up, and no name, only "the ex". the joke's that you never know which one you're getting. it's not about what's wrong with them, so keep words like crazy out of it. it's coke, and it doesn't hide it: powder under the nose (`BUILT.powder` in ex.js), a cloud of it off the car, and most of the lines. ryan asked for it that way ("a little more on the nose"). they never say any of it to spade, and spade doesn't see the powder.

- everything's in `web/ex.js`. a couple of seconds into a job they might call, and the orange button says "let the ex help. it's a risk". stop, tap it (or t, or d-pad up) and you find out. leave it alone and they hang up.
- `NICE` and `MEAN` are the odds. 45 in 100 it's a good day, 40 it's a bad one, and the rest they don't know who you are and nothing happens.
- good day: every drive over 300 m gets cut in half. you land in your lane, halfway down the line, still rolling. the clock isn't touched.
- bad day: they come up behind you and ram you till they forget why, 36 to 50 seconds. park and take it and you're about done for. keep driving and you're fine. lose them, wreck them or take their car and it's over. no stars for hitting them back.
- `JOBS` is which ones they'll help with, the ones with a real drive. the first call's a sure thing once you've finished a job, after that it's half the time. never on your first job.
- they leave spade alone. `CREW.no()`.
- it's always up to you. nothing happens unless you say yes, and "the ex" in the pause menu blocks them: no calls, and they're not at the snow cones either. that's `SAVE.noex`.
- off the job they stand at the snow cone truck and talk. that's all they do there.
- play as a guy and the ex is a woman (`HER`). play as a woman and it's a guy (`HIM`). `HERS` is which of the crew are women, so add anybody new who is. switch characters and the ex switches too.
- `BAD`, `GOOD`, `MAD` and the rest are what they say.

`node tools/excheck.js`, about a minute. `--jobs` does a good day on all nine jobs, another minute. `node tools/fanscheck.js ex` checks them standing around.

## four people who asked

`web/fans.js`. they said put me in the game, so they're in the game. nobody's name is in here and neither are their pictures. all four are bodies we already had, changed by `tools/crew/fans.py`, so nothing new got made in meshy.

- the temp has every job in town. he's at whichever of his 12 spots is closest to you, in a different shirt, 7 in the morning till 11:30 at night. red eyes, and a red cloud on his back that never changes. the cloud's ours. see him somewhere new and he says something about it.
- the one with the bangs is getting a picture with hot flash. the one in plaid pants is waiting on a tattoo outside that's permanent. the one with the locs is by the welcome to port anger sign, counting ones.
- `ALL` is everybody. a new person is one more entry: `as` is the body and clothes, `spots` is where, `bits` is what they say. another job for the temp is one more line in his `spots`, with a shirt, a hat if you want one and two lines to say.
- `MAKE` is the hats and the money, and which bone they're stuck to. `gear: ["cap", "#1b1c20"]` puts one on.
- standing there, running from a car and walking back is `work` in oils.js, same as L.
- they only load when you're close, so the front door doesn't get any heavier.

`cd tools/crew && python3 fans.py` makes the bodies (numpy, scipy, pillow). name one to do just that one. `glasses`, `shell` (a head of hair), `lock` (one piece of it), `ring`, `boot` and `bald` (old hair off) work on anybody. skin color's in `paint`: take the skin's own light and dark, throw out its color, and run that through a dark color and a light color for the new skin. the shading and the face stay, and there's no line at the neck because it goes by where the skin is, not where it is in the picture. `strays` cleans up the odd triangles that were pointing at the wrong part of the picture.

`node tools/fanscheck.js` walks up to every spot, listens, runs at them with a car, shows up at 3 in the morning. about 30 seconds. picture: `plans/fans.jpg`.

## the dancing guy

`web/groove.js`. he's in a santa suit on the sidewalk on college dropout, out front of sofa king good, 9 in the morning till 11 at night, all year, rain or not. somebody asked for him. he's made up, he isn't anybody real, and he's having the best day of anybody in town, so no jokes about him.

- `LOOK` is his moves: side to side, disco, running in place, the wave, the twist, the lawn mower, the sprinkler, a spin. each one gets the beat and says where the hips, feet and arms go, same numbers as the skater's. `ROUTINE` is the order.
- everything goes by one beat, so his feet land when the kick does. change `BPM` and he keeps up. the song's made up as it goes, there's no file.
- honk within 34 meters and he spins, points at you and does one for you.
- run over the boombox and the song quits. he doesn't. he's got a new one next time you come around.
- pull up next to him and your radio turns off so you can hear it.
- the body's the suit guy who's already in town, so there's nothing new to download. the santa suit is `web/santa.js`, and `p.santa = 1` puts it on. it's cut from his own clothes: every corner pushed out a bit and painted, with the fur, the belt, the boots and the hat wrapped around him wherever he's that wide.
- the store is `STORE`, `LOT` and `OUT` (the couches on the sidewalk) in groove.js. the name's in `SIGNS` in places.js.
- where he stands and what he says is `groove` in `ALL`, in fans.js.

`node tools/fanscheck.js groove` watches him do all of it, and drives past him to make sure you'd see him. under a minute. picture: `plans/dancing-guy.jpg`.

## the guy who named the hospital

`web/namer.js`. there was a contest to name it, he won, so he stands out front of it, 8 in the morning till 9:30 at night. he asked to bust out in song at random, so he does, every half a minute or so, right in the middle of a sentence if he has to. then he acts like it didn't happen. he said yes to all of it and nobody's name is in here. the jokes are on the place and the bill, never on him, and never on anybody who's hurt.

- `SONGS` is what he sings, two lines each, all ours. write them like a person who can't help it. `TUNES` is the notes, and it's a kazoo kind of sound, not a fake voice. everything goes by `BPM`.
- `LOOK` is his moves: the step touch, raise the roof, the cabbage patch and finger guns. same numbers as the dancing guy's, but worse on purpose. his arms are late.
- he quits if the cops are after you, if you're on a job, or if you knock him over.
- he's nothing new to download. the body, the hair and the clothes are off the make page, the chin's in grow.js and the cap and earring are `flatcap` in fans.js.

`node tools/fanscheck.js namer`, about a minute. picture: `plans/namer.jpg`.


## the lumber yards

EMPTY DEEZ on the north side of college dropout, SUFFERLAKES right across from it. ryan's idea and ryan's names. they shoot at each other over the traffic with nail guns, two by fours out of a bazooka, and potato cannons. they're both open 24 hours, out of spite.

- where it all is, `web/lumber.js`. that one's small on purpose, it comes down before you can play. the looks, the signs, the fight and your side of it are `web/lumberwar.js`, after the title.
- four guys a side behind piles of lumber and concrete. `XS` is where, `SIDE` is who. they duck, pop up, shoot, duck. nobody dies and it's never a crime, they get knocked over (`FLOP`) and walk back. it only runs when you're around.
- `GUNS_` is how fast everything flies, how hard it falls and how bad their aim is. nails take three to put somebody down, the other two take one. potatoes come down from above, so the lumber doesn't help.
- stand in the circle behind the lumber to pick a side. works with cops and missions off. first to 9 (`GOAL`). let go of the button behind the lumber and you duck. winning pays $40, plus $10 for each one you got, up to $120. they can't get you under 20 health.
- your car gets dinged, never under half. anybody walking by can catch a board.
- a real gunshot shuts everybody up for 8 seconds.
- what they yell is `BITS`. 0 is EMPTY DEEZ, 1 is SUFFERLAKES.
- the signs are letters made of shapes, no pictures.
- friends don't see the same fight yet. everybody's got their own.
- `node tools/lumbercheck.js` checks all of it, half a minute.

## tempted'ish

the last one of those in town, all of it in `web/ish.js`. you only ever see the outside, because there's no insides in this game yet. it's a strip club, so the jokes are dirty. they're about the building, the buffet, the guy at the door and whoever's trying to get in. never who works there or who owns the real one, and nobody's drawn on it.

- it's on the north side of college, just east of downleaux, same as the real one. the shape's off a street photo: white metal, a low roof with the point facing the road, block posts, yellow pipe rails, one tall sign. a map online says the real one's a taco truck, so there's that.
- there's no picture file for it. every sign is letters made of shapes (`LETTERING`), because pictures are out of room. numbers over 3 in a color glow at night. `dead` is which letters burned out.
- everything but the building falls over. that's `raise`.
- the guy at the door is `bouncer` in `ALL`, in fans.js. he's there 11 am to 2 am. each pair of lines is one way of saying no. he says the first one first, then mixes them up and doesn't repeat till he's out. `kid` is what he says if you're playing as the kid, and it stays clean. keep a line under 56 characters or it won't fit on a phone.
- `to` can go past 24 now, so 26 is 2 am.
- roxy, dee and jo are out front from noon to 2 am on a smoke break, also in `ALL`. they're made up, they're grown, and they're in bikinis like you'd wear to the lake. they stand there and talk trash about customers, rent and their feet. that's all they do. everybody with the same `turns` waits for the last one to finish.
- they're one body with three faces. it's `bikini` in `looks.js`, so skin, hair, face and both colors work like they do on the make page. it's on that page too, for women, and not in tiny (`grown`).
- the body comes out of `tools/people/` like L did, with the last line of `cast.py`. `bikini` in `bake.py` says where the cloth goes. it's real cloth: cut out of their own shape, lifted off, smoothed flat, and there's nothing under it in the model or the picture.
- there's a taco truck in the lot, because the real one's got one. it's in `trucks.js`, "the other cuñado".
- check: `node tools/fanscheck.js bouncer`, then the same with `roxy dee jo`. picture: `plans/tempted.jpg`

## 13 break

the pool hall, on the south side of college dropout between avalanche and glenfail. it used to be ditches, and the old letters are still on the wall. `web/pool.js` is the building and the door, `web/rack.js` is the table.

walk up to the door and you're in. eight ball, bar rules: the break doesn't pick your side, the next one you make does. miss everything, hit theirs first or scratch and the other one puts the cue ball anywhere. the eight on the break comes back up. sink it early, or scratch on it, and you lose. there's three people to play, easy to mean, plus somebody next to you, or just you and a shot count. with cops and missions on they pay up when you beat them ($13, $49, $130, each one every five minutes) and losing is $13 for the table.

- phone: drag to aim, pull the cue on the right back and let go. push it back up if you changed your mind. tap the white ball for spin. the fine aim strip moves it a hair, and tapping either end moves it less than that. look (or two fingers) walks you around the table without touching your aim.
- keyboard: left and right aim, shift goes slow, hold space and let go. comma and period move it a hair. i j k l is spin, c looks around, v is the view, esc quits. the mouse works like a finger, and the right button looks around.
- controller: left stick aims, hold rt (or a) and let go. d-pad left and right move it a hair. right stick is spin, x looks around with the right stick, y is the view, b backs out.

the balls are real enough: they slide till they roll, so low comes back and high follows, and side spin matters off a rail. nobody cheats. the other guy tries every shot in its head with the same table you've got, and then `shake` in `WHO` is how bad its hands are.

you can play somebody on their own phone too. get in the same town (pause menu, play with a friend), both walk in, and tap their name. they get asked, they rack, whoever asked breaks. you see them line it up, and everything they hit. no money on it, so a dead phone doesn't cost anybody. if somebody's signal drops the table waits a minute for them, and they catch up when they're back.

how it works: each phone rolls every shot by itself from the same numbers, so don't put anything in `tick` that browsers don't agree on (`Math.hypot`, sines). then whoever shot says where it all stopped, and that's what counts. it's `follow` and the stuff around it in rack.js, the messages are `t: "pool"`, and the server only passes them along. `node tools/poolfriends.js` plays two phones against each other on a good connection and a slow one, about two minutes.

nothing in the top part of `rack.js` knows about the screen, so `node tools/poolcheck.js` can play games by itself. it does the door, the money, touch, keyboard and controller too. about a minute.

## no loitering

an empty lot on the east side of 11th, and everybody people made is in it, loitering. ryan asked for it: "Make an area that has all of the UGC characters just hanging out." the name, the spot, the signs and the furniture are ours.

- it's the same list the sidewalks use (`guests.js`), so one he says yes to shows up in ten minutes or so and one he pulls is gone. nobody has to deploy anything.
- he also said "Ya, they should still be NPC bystanders too". so they only come over while you're within 120 meters, and when you leave they go back to walking around. it's never two of the same person at once. if yours is out on the sidewalk where you can see them, their spot's empty till you look away.
- everybody gets a spot and keeps it. `GROUPS` in `web/loiter.js` is all of them in the order they fill up: couches, tables, the dance floor, the wall, the line for the porta potty. there's 89. for more, add to the end of it.
- get close and they say what they came with, a different one every few seconds. if somebody didn't send any lines they just nod. we don't make up words for real people.
- hit one, shoot, or drive at them and the ones close by run off down 11th. they're regular people on the sidewalk after that, and somebody's back in the spot in under a minute, once you're not looking.
- only the closest 4 get the good body on a phone, 12 on a computer. everybody else gets the far away one (`p.rough`). 28 people is about 150,000 triangles behind the car, 84 is about 290,000.
- anybody sitting gets measured against the seat the first time they sit (`measure`), because every body's a different size: butt and thighs on top, shins out in front, feet on the ground if they reach. a new seat only needs how high it is and where its front and back are.
- the name's on the big map without zooming in. on a phone held sideways that took room from marked casket, went broke high af school, johnson's deli and butch llamas football center, so those four are just dots there till you zoom in. bottom of `loiter.js`.
- the number on the big sign is how many are standing there right now.
- all of it loads after the title, so it doesn't count against the download. on your own machine put `?guests` on the address or the lot's empty.

`node tools/loitercheck.js` checks it, about a minute. `plans/no-loitering.jpg` is what it looks like.

## queen mary's

the pub at the top of 11th hour, north of i-10, just before fine print. ryan asked for it and picked the name. the building, the lot, the sign on a pole and the red barn next door are laid out like the real ones. the crown, what the signs say, the moat and the cue in the rock are ours. all of it's `web/queen.js`, no map tool to run and no pictures, the letters are shapes.

- `at(u, n)` is meters from the middle of the building. u goes up the street, n goes out toward 11th. move it with `C`.
- `MOAT` is the holes in the lot. they're flat, you drive right over them.
- lunch works like the tacos (perks.js), 10 in the morning to 2 at night.
- `PULL` is the cue in the rock. stand by it on foot and you try every few seconds, one in nine it comes out, $49 with cops on, once each time you play.
- everything but the two buildings falls over.

`node tools/queencheck.js` checks it, under a minute. `plans/queen-marys.jpg` is what it looks like.

## everybody talks

the boss, the green thing, the hoa, the guy with the bees, all of them out loud, in all the missions. you too.

- the words are still in `missions.js` and `hoops.js`. `SAID` in `web/spoken.js` is a copy, sorted by job and who's talking. when something comes up on the screen and it's in there, it plays. change a line in a mission and it goes quiet till you change it in `SAID` and record it again. the words still show up.
- the recordings are `web/voices/jobs/`, named job, who, which line, counting from 0 (`clean-boss-2.mp3`). yours come twice, `m` and `f`, and you get the one that fits who you're playing. they load when the job starts.
- porch gator, good boy, under the limit, copper season and pop the wheel don't have anybody standing around talking, so it's somebody on the phone reading you what to do. you hear each one once a try, not every time you get out of the car.
- one at a time. if somebody's still talking the next one waits, and after 5 seconds it gives up. monica waits too.
- made on magica, elevenlabs v4, everything on default, all library voices: the boss is wyatt, the phone guy is jedediah, animal control is cat, the photo booth is ed, the treasurer is hey its brad, the secretary is juniper, the president is zeus epic, the volunteer is eryn, the crowd's mark (american)_1, the green thing is jason (american), the bee truck driver is cletus hillbilly, the beekeeper is jon, the motel clerk is jessa, the bee cop is mike, the guys at the strip mall are hobbs, jw and locke, the ones in the water are finn, adam baruch, chelsea and kw smith, and the ones on the roofs are peter, dakota h, cowboy bob and clara (american)_2. you're young jamal or kayla.
- `node tools/spokencheck.js` makes sure every line's recorded, the words match, and a robot playing it hears them one at a time.

## 30 minutes or less

`web/pizza.js`, loaded after the title. big brutus's car is parked in the hole with fourteen pizzas on the roof and nothing holding them down. four houses, then no HOA gets whatever's left. every pizza that makes it is $110 on top of the $400.

- the stack leans with the car. `TIP` is how hard you have to turn or brake to lose one, `JOLT` is how fast is too fast for a pothole, `GAP` is how far apart the potholes are. a tap from another car only rocks it.
- the potholes aren't the ones in the pavement picture, those are paint. these are real spots on the road, picked off the street map so they're always in the same places, and they only show up while you're on the clock. you can put one between your wheels.
- `ORDERS` is who ordered, where and what they say. `n` is how many.
- once you've beat it there's a marker out front for delivering for cash, as many times as you want, with cops and missions on or off. eight pizzas at a time, three houses, back for more. every stop buys time and it runs out eventually. you keep what you made.
- `MISSIONS.side({ id, name, at, open, run })` is how you make another job like that one. it runs on the same steps as a mission but it doesn't count toward winning, and running out of time is clocking out, not failing.
- nobody in this one's recorded. it's all words on the screen.
- `node tools/pizzacheck.js` does the cash job. `node tools/missioncheck.js pizza --with behind --seeds 1,2,3` does the mission.

## boudin & backroads

ryan wrote it, story and lines both. unc's out, ray won't open the gate without hot boudin, and there's a train on the shortcut. names, pay and everything else that isn't dialogue is ours.

- the places are `web/reup.js`, all built from shapes. `T` is the trap house on hella big road (a dead end off conked out that isn't on the real map), `G` is the link in bio store on 90, `W` is ray's. `CUT` is the cut-through the train's sitting on, `BACK` is the dirt road around it. roads with `dirt` on them get no sidewalks and no traffic.
- the mission's `web/boudin.js`, loaded after the title. `TALK` is every line. `["unc", "what he says"]`, one pair a popup. an empty one just holds the shot.
- every line's recorded, `web/voices/boudin/`, named for where it is in `TALK` (`porch-4.mp3` is the fifth thing in the porch, counting from 0). yours come twice, `m` and `f`, and you get the one that fits who you're playing. change the words or the order and the file has to change too. no file, no sound, the words still show up.
- who's who: unc is road dawg, ray is berto jolliffe, the clerk is jamahal, the local dude is austin, you're young jamal or kayla. all elevenlabs library voices, model eleven_v4, stability 0.5, similarity 0.75. `node tools/boudincheck.js` makes sure they're all there and nobody gets cut off.
- `scene(name, camera, options)` is people standing around talking. the map and the buttons go away, and tap, space or a moves it along.
- `TRAINS.park(s)` stalls a train with its nose s meters down the line till you call it with 0. a road with `shut` on it drops out of the gps.
- who chases you is a coin flip, cops or the two dudes in the suv. it remembers which if you go back to a checkpoint.
- the boudin gets cold by itself and faster if you hit stuff. on hella big, keep the headlights off and stay under about 40 or the neighbors call it in.
- the lights get their own big button (`#douse`) on that stretch. ryan missed the hint, drove past the house and ended up in the bayou.
- it's meant to be easy. the robot gets everywhere with 2 and a half minutes or more left on the clock, and the chase ends by itself in under a minute if you never lose them. ryan played the first version and it was too hard, so keep it loose. nobody gets busted during a `scene`.

`node tools/missioncheck.js boudin --talk` plays it and prints every line. `plans/boudin.jpg` is what it looks like.

## the power company

somebody'd been running over power poles all morning and figured the crew on call would have something to say about it. `web/linemen.js`. they're lights out power & light, which is ours. no real power company on any of it, and don't add one.

- knock a pole down and every street light within 85 m goes out till it's fixed (`l.off = 2`. 1 is still somebody hitting the light itself). a bucket truck gets sent, the same way the ambulance does (`RESCUE.send`), no siren.
- two of them get out. one cusses at you and walks the pole back up, the other one rides the bucket up and hooks the wires. then the lights come on and they leave. usually 10 to 40 seconds to get there and about 15 to fix it. drive more than 260 m off and it's just fixed.
- `heat` is how mad they are. one for every pole, and they forget one about every 75 seconds. at `FED_UP` (4), or if you knock one down right in front of them, they quit on the pole and come after you in the truck. the chasing is rage.js, with their own things to yell.
- the truck's made in linemen.js too, not models.js, so nobody waits on it. the arm is its own few boxes that get bent every frame: `aim` works out how to get the bucket next to the top of a pole, `bent` is where it is right now.
- take their truck and that's stealing. shoot near them and they pack up. they don't show up during a mission or when the cops are on you.
- how many poles, how long they stay mad and everything they say is our guess.

`node tools/linemencheck.js` does all of it, two parts at a time. about a minute and a half. picture: `plans/linemen.jpg`.

## ambulances and fire trucks

somebody asked for them running around all the time. `web/rescue.js`, shapes in carkinds.js, driving in `rust/logic`.

- one's always on the way past you, siren on, then the other kind. `route` works out how far every corner is from where they're going, and they take the shortest way at each one.
- somebody goes down within 95 m, the ambulance comes. two medics get out, get them back on their feet, and there's a bill. a car burns up, engine 409 comes and hoses it. if nobody can get there in under two minutes they give up.
- on a scene it's lights and no siren (`hush`). shoot at them and they run back to the truck.
- take one and the horn button (h) runs the siren. people pull over for you too. taking it while the crew's working is a star, if you've got crime on. there's some health in the back of the ambulance, one time.
- the ambulances live at the hospital, more on that right below. a fire truck parks by the old fire station (`HOME`).
- they leave you alone in missions and when you've got stars.
- it's downloaded after the title's up (main.js), because the download before you can play is full. so it's `window.RESCUE?.` from other files. whoever's driving is a plain person till they get out, a dressed up one costs draw calls.
- the names, the jokes and the paint are ours. no real department and no real company on either one, keep it like that.

`node tools/rescuecheck.js` does all of that in five parts of town. two or three minutes. picture: `plans/rescue.jpg`.

## the hospital

lack of medical center. it's both of the town's real hospitals mashed into one, brown brick on one half and white with a red stripe on the other, and it kept going after it ran out of block. it runs from mlk and cheddar over marinara and out to 11th, eight buildings, with a skybridge over the street. somebody in the middle wouldn't sell, so there's a little old house in there. all of it's in `web/hospital.js`, no map tool to run.

- `at(u, v)` is meters from the corner of mlk and cheddar. u goes along mlk, v goes toward 11th, and every number in the file is in those.
- the streets inside are one road called "billing cycle", tied into mlk, cheddar, marinara and 11th. they're marked `x: "place"`, so no road work and no power poles land on them.
- it's where the ambulances live. six bays by the er, four usually full. two medics walk out, get in and leave, and one comes home, parks, and they walk in. `hub` in rescue.js runs that when you're within 210 m. somebody goes down close by, one comes out of a bay for them. `PARK` (parking.js) works out getting in and out, same as anybody's parking spot.
- walk in the er hurt and it's $49. if you die in town you wake up out front.
- beds, wheelchairs, signs and the covered walk all go over when you hit them.
- roofs get their own paint (`roof`), because a flat roof picks up grass from the ground picture.
- jokes are about the bill, never about whoever's sick. no real hospital's name, colors as a logo, or anything religious. the name came from somebody on facebook and ryan picked it.

`node tools/hospitalcheck.js` does all of that, about a minute. add a number, 0 to 3, for one part of it. picture: `plans/hospital.jpg`.

## the big sign

the big letters you see coming in from houston, in front of a visitors center that says MISINFORMATION. it's right across the street from fraud park, on the town side, same as the real one. the way in is off convenience fee road.

- `web/bigsign.js` is all of it. the letters are outlines in `LETTERS`, where 1 is as tall as a big one, and `TALL` is how many meters that is.
- `LETTERING.carve` in `web/lettering.js` cuts them out. the BOO at raunchy park uses the same thing. give it an outline and any holes and it makes a thick letter, no picture.
- every letter's its own `loose` on its own cart, so only the one you hit goes over.

![the big sign](plans/bigsign.jpg)

## boomont unhinged high af

somebody asked for the high school, and the name's ryan's. it sits where the real one does, on fuhgett about it right where it comes off may the 4th, and it's got the real one's teal roofs, long wings, red track and tennis courts. half the doors are off. it's unhinged.

- `tools/unhinged.py` draws the streets and runs on map.json after `fraud.py`, then `ties.py` and `squeeze.py`: the start of fuhgett about it, tardy slip road around the back, the drop off out front and the road through the parking lot.
- `web/unhinged.js` is what stands there. u runs up the street toward town, v runs away from it, and `O` and `D` have to match the ones in `unhinged.py`.
- `LAID` is every building. a roof has to be steeper than about one in three or it gets the picture from the plane instead of its paint, so the wings are all 0.35, and the gym's teal is laid on top.
- the timber wolf, the tall sign, the boards, the bleachers and the doors in the grass all fall over. the six buses are parked with `autoSpots`.
- the jokes are on the doors, the money and the district. never the kids, the teachers or the neighborhood, and no fights or guns there.
- `node tools/unhingedcheck.js` looks at the walls and the roads, finds the buses and runs over the wolf. under a minute.

the other high school's went broke high af school now. it used to be westbroke.

![boomont unhinged high af](plans/unhinged.jpg)

## badmonth

the tire plant out on i-10 headed to houston, one exit past fraud park. the jokes are on the tires and the company. never on who works there, and nobody gets hurt on the job. no blimps, and none of the signs are copies.

- `tools/badmonth.py` draws the roads and runs on map.json after `ends.py`. `dip.py` goes after it. a street under i-10 with a ramp on every corner, a road around the plant and one through the middle. the two exits work like the one at washyursister: `aux`, `x: "hook"`, and a line each in `HOOKS` in `web/gantry.js`.
- `web/badmonth.js` is what stands there. it has its own directions: u runs along i-10 toward town, v runs away from it. `tools/fraud.py` moved it farther out than `badmonth.py` put it, so `O` and `D` have to match `BO` and `BD` in that.
- the pipes, stacks, ball tanks and cooling towers come out of `web/refinery.js`. it calls `BADMONTH.plan()` with its box of parts after it's done with its own, so the real refinery doesn't move.
- the name's on one roof and a calendar's on the other, for anybody looking straight down. it's all `LETTERING`, no pictures.
- the stacks of tires fall over. the big one doesn't.

![the badmonth plant](plans/badmonth.jpg)

## shameless plugs

`web/plug.js`. ryan opened a real shop, https://shop.boomont.com, and wanted it in the game. his words: "shameless plugs". so there's a giant orange one, the kind on an extension cord, laying next to a giant outlet on no parkin' street downtown. the spot, the jokes and the lines are ours.

- stop next to it and there's a button that opens the shop in a new tab. it's also on the title and in the menu.
- two of the message boards over the interstate are ads. `ADS` says which ones and what's on them, 16 letters a line at most. corky doesn't post about those two.
- get wasted or busted and there's a line about it the first time, then every third time. `LINES`.
- nothing in the game costs real money, and nobody has to look at any of it to play.
- no pictures, it's all shapes, and it comes down after the title so nobody waits on it.

`node tools/plugcheck.js` checks the links, the button, the boards and that it all falls over. about 20 seconds. picture: `plans/plug.jpg`.

## hot flash

`web/hydrant.js`. a 24 foot leopard print fire hydrant on the corner of wall nut and mumbleberry, by the old fire station. there's a big spotted one on that corner of downtown for real. the leopard's ryan's idea. the name and the plaque are ours.

- `turn` makes every round part of it. no color means spots, and the spots are one small picture that repeats, with the plaque in the leftover half.
- it falls over like everything else, but it takes about 15 mph or leaning on it. `away` picks which way, so it never goes through the store behind it. anything you make with `loose` can have one of those, for something tall next to a wall.
- the water when it breaks is the same as a little hydrant's, twice as much. that's `smash` in game.js.

`node tools/hydrantcheck.js` bumps it slow, hits it fast, and knocks it over from 24 directions. about 15 seconds. picture: `plans/hydrant.jpg`.

## the gun ranges

`web/range.js`. family fun range, three of them, in the parks. somebody online said we forgot them, and ryan said great idea. the city put each one right next to somebody who was already there: a birthday party, a yoga class and a bird watching club. where they went is the joke. the name, the signs, the neighbors and what they say are all ours.

- stand still on the yellow line and it's 30 seconds with the city's pistol, 12 shots and then a second to reload. on a phone you tap what you want to shoot, or drag anywhere to aim and hit shoot. a mouse, either stick, or the arrows work too.
- `KIND` is what there is to shoot and what it's worth. the paper ones pay 5 to 25 by how close you are to the middle, the flying one's 49. 409's the score to beat, and with missions on it pays $49, once every five minutes. your best is `SAVE.range`.
- bullseyes and junk only. no people, no pictures of people, and nobody next door can get hurt. they hop when you shoot and say something about it. no kids over there either.
- it works with missions off, and shooting downrange is never a crime (`fine`). your own gun knocks the targets over too.
- what's drawn is what gets hit: it checks where the target is on the screen, so there's a little extra room around it for a thumb.
- `SITES` is where they are and which way you shoot. a new one needs 28 by 42 meters of flat grass with no road in it. `under` keeps the trees out.

`node tools/rangecheck.js` goes to all three, plays rounds with thumbs, a mouse and a controller, and drives a car through it. about a minute. not tried on a real phone. picture: `plans/range.jpg`.

## the skater

`web/skates.js`. a woman on roller skates who goes around and around the block. there's one of her, on whichever of the seven routes you're closest to, 7 in the morning till 11 at night, never in the rain. she's made up, she isn't anybody real.

- a route in `LOOPS` is the sidewalk around one block, so she never has to cross a street. she can go over a driveway. to add one, list the corners and run the check. keep them away from people's houses.
- `LOOK` is every move: pushing, gliding, backwards, spinning, one leg out behind, down low, stopped, and running for it. each one just says where the hips, the feet and the arms go, and `bend` works out the rest from how long their legs are. so the skates fit anybody with the regular skeleton.
- to put somebody else on skates, change `WHO`. the skates and knee pads get drawn right over whatever shoes they've got on, so give them small shoes or none.
- she looks up the sidewalk eight times a second and picks a side to go by on. a car that's moving, she looks at where it's going to be. guns and cars coming at her send her off fast. hit her and she's back once you've been gone a bit.
- the wheels light up at night.
- her body's one ryan made in meshy. to rebuild her it's `pull.js` with `SIZE=2048`, `skater.py`, `locals.py`, `pack.mjs`, all in `tools/crew/`, with near 8000, far 2000, face 2.5, uv 8 in odd.json. `skater.py` takes her feet off at the ankle, since the skates cover all that, and makes the ponytail swing.

`node tools/skatecheck.js` looks at every route, rides along on each one, then parks cars in her way, scares her and knocks her down. about 40 seconds. picture: `plans/skater.jpg`.

## corky crankface and mayor ron south

![corky filming, the mayor at a ribbon, the mayor in his truck, and a message board](plans/corky.jpg)

`web/corky.js`. corky's on the city council. big hat, big mustache, likes everybody, can't stand a pothole. break something and a few seconds later there's a post about it, with the street you did it on. he also stands around at the road work filming holes. walk up or pull up slow and he'll tell you about it.

`web/ron.js`. ron's the mayor. he films himself in his parked truck in a full suit, and he cuts ribbons on things nobody else would. when corky posts about a problem, a lot of the time the mayor answers that it's going great.

- `POSTS` in each file is what they say, by what happened. `{st}` is the street, `{car}` is what you're in, `{mph}` is how fast, `{sign}` is the last message board you went under. keep it short, it has to fit on a phone held sideways.
- `BACK` in ron.js is his answers to corky's, by the same names. he answers about 6 in 10.
- `KIND` in corky.js says which broken thing gets which posts. when two things happen at once, `RANK` picks.
- anything else in the game can set them off: `CORKY.post("train")`, or `CORKY.post("truck", "ron")`. the name has to be in that one's `POSTS`.
- one post every 38 seconds at most (the mayor's answer comes right after and doesn't count), five minutes before the same thing gets another one, and none on a job. on a phone only one thing's up at a time, so they never stack up.
- corky picks his own spots off the road work list, one every 420 meters or so, never on the interstate. the ribbons do the same, farther apart and never by corky. you can't hurt either one, they run and come back.
- `PARK` in ron.js is where he parks. he takes the closest parking spot. you can have the truck, he's fine with it. drive through the ribbon, he's fine with that too.
- city problems only. streets, ditches, lights, water, trash. no parties, no elections, no national anything, and nobody's crooked or bad at their job.
- both bodies are ryan's, out of meshy, in `web/crew/`. they come down when you get close and go away after, same as the boss (`FOLK.lend`). it's pull.js, locals.py, pack.mjs in `tools/crew/`, with near 8000, far 2000, face 2, uv 8 in odd.json, and palms 1.4 for ron.
- `talk` in ron.js is him waving his hands around, `selfie` is the same thing in the truck.
- `safe` on a person means they can't get hurt, and `prop` is something in their hand that isn't a gun.

the orange message boards over the interstate are `web/boards.js`. `RHYMES` is what they say, three lines, 16 letters each at most. the spots come off the map, never near one of the green signs.

`node tools/corkycheck.js` does all of it, about a minute.

## the tamale truck

`web/tamale.js`. a beat up pickup with fifteen flags on it that don't agree with each other, and a guy selling tamales out of the back. $12 with cops and missions on, free without, and they do what the tacos do. he's there from 7 in the morning to 9 at night.

- a town parks it with a line in its town.json: `"tamales": [[x, y, which way the road goes]]`. it wants a flat dry spot about 10 by 6 m next to a street. there's only one truck, so one town at a time.
- it's a regular pickup with a mesh bolted on, so you can steal it, wreck it or drive it off a bridge and the flags come along. leave it somewhere and it's back in its spot once you're gone. the paint (`PAINT`) isn't on any other car, and that's how a friend's game knows to put the flags on.
- the flags are in `ART`, 128 by 64 each, and what's on which pole is `POLES`. they wave the same way the ones in `flags.js` do. each one's got a back you can read, which a real one wouldn't. it's full at twelve flags, so to add one take one out. the picture doesn't get made till you're close to the truck.
- **every flag's made up.** nothing off a real flag, no army, no police, no real candidates. the joke's on the guy with all the flags. it's never on tamales or whoever makes them.

`node tools/tamalecheck.js` eats, scares him off, steals the truck and brings it back, in about 20 seconds. picture: `plans/tamale-truck.jpg`.

## the food trucks

`web/trucks.js`. six trailers parked around town: tacos el cuñado on conked out, boil advisory (gumbo) on foul, meat sweats on washyursister, cold front (snow cones) at raunchy park, on dela-what, the wurst idea downtown by crockpot street, open till 3 in the morning, and the other cuñado in the lot at tempted'ish. pull up and eat, same deal as the tacos (`perks.js`), $12 with cops and missions on.

- they're all one trailer with different paint. `KIND` is everything about each one: name, spot, which way the window looks (`N`), hours, colors, menu and what gets said. to add one, copy an entry, then make room for it on the picture. there's six places on it, five trailers and the van, so it's full. `cell` borrows somebody else's, `lot` means it's parked on pavement that's already there. it wants a dry spot about 12 by 9 m next to a street.
- `trailer` builds it, inside `loose`, so it falls over in one piece if you hit it with something big. after that nobody's selling.
- one crew at a time, whichever trailer's closest: somebody in the window, two in line, one by the table. shoot, crash or cut the line and they run. they're back in a minute.
- the green van next to the taco trailer is what they used to work out of. it's a `stepvan` with a mesh bolted over the delivery company's paint, same idea as the tamale truck, so you can take it. the green (`PAINT`) isn't on any other car, and that's how a friend's game knows.
- on a phone held sideways they're not on the big map till you zoom in a little. it's full, and the big places need the room.
- every name's made up. the jokes are on the menus, never on who's cooking.

`node tools/truckcheck.js` goes to all five, eats, takes the van and tips one over. about 20 seconds. picture: `plans/food-trucks.jpg`.

## sinkholes

![a car nose down in a sinkhole, and the wrecker pulling a pickup out of one](plans/sinkholes.jpg)

`web/sinkhole.js`. beaumont's had real ones eat real trucks, so here they are. seven big ones and four little ones are already around town, in lanes the road work has closed. the rest open up while you're driving, every few minutes (`WAIT`), up ahead of you or under somebody in front of you. you get a couple seconds first (`WARN`): it rumbles, the screen shakes, and cracks spread where it's going to go. brake or swerve and it misses you. never on mlk, never by the houses somebody built by hand, never on a job, never by a bridge. the last five stay open.

- whoever drives in goes down nose first. it costs the car a little, nobody gets hurt. traffic's drivers climb out and stand there looking at it. one car to a hole, and everybody else goes around it like any other car stuck in the road.
- you: hold reverse for a couple seconds and it climbs out, or get out and walk. the rat rod comes back by itself like always. over 50 or so (`CLEAR`) you jump it.
- drawing it: nothing cuts the road. the ground by a hole draws first, `punch` wipes the depth inside the edge, then the walls, pipes and water draw where the road was. `lid` keeps paint from floating over it. four draw calls each, and only close up. it only works on flat ground.
- `v.pit` is a car that's in one. `drive` in game.js hands it to `SINK.hold` till it's out.
- friends don't see the same ones you do yet.
- `node tools/sinkcheck.js`, about two minutes. it drives eight kinds of cars in and gets them back out.

## the ad (spoilers)

the whole game's an ad for texas beard co. nobody finds out till they win.

before that there are only hints: five orange billboards that say "itchy?" and won't say why, the cart guy telling the oils lady that some guy with a beard bought all of it, a 13 meter bottle by the interstate with a mustache and a question mark on it, orange yard signs, beards on about one car in seven, mustaches on half the police, and an "itchy?" shirt. win, close the "you win" screen, and `web/beard.js` plays the reveal. after that the billboards, the yard signs and the bottle own up to it, and there's a texas beard co shirt to wear.

it's ryan's real company, so it's the one real business name in the game. what the last card says is off the real site. don't add claims that aren't on there. the link only opens if you press it.

- `?ad` on the end of the address plays it without winning.
- the billboards are `AT` in `beard.js`: x, y, and which way the road goes there. they fall over like everything else.
- the bottle is `BIG`. yard signs place themselves (`yard`), never on mlk. `FACE` is how high the beard goes on each kind of car, and a kind that isn't in there doesn't get one.
- signs, bottle and billboards share one picture (`mats.beard`).
- it starts from `hooks.won`, which runs when the win screen closes.
- `node tools/beardcheck.js` tests it, about 20 seconds. pictures: `plans/beard.jpg` and `plans/beard-town.jpg`.

## getting the rat rod back

it comes out of the water by itself and waits on the road you left. you swim to it. "bring here" in the pause menu parks it next to you from anywhere, fixed (`bringCar` in game.js). the grocery getter has a button too. it says no while cops are after you.

any other time it isn't with you, it's parked in its spot, fixed, ready to take. that goes for after a mission, a wreck, getting busted, or leaving it somewhere. it stays where you parked it until you're 250 meters off (60 for a wreck), and it never moves while you're looking at it or at the spot. there's only ever one.

`KEPT` in game.js is the list of cars that do this: `[type, color, { x, y, a }]`, one line each. color 0 is the car's usual one. `node tools/keptcheck.js` tests all of them.

## streets that end

cutting the city up left about 300 streets and lot lanes ending in the middle of nothing. shrink.py ("no street just stops") hooks each one to the street it points at, or runs a street along the edge of the neighborhood, or trims it back to the last corner. it also drops pieces nobody could drive to. real dead ends stay, and residential ones get drawn with a round to turn around in (buildChunk in world.js). after changing layout.py, run `python3 tools/shrink.py FULL WORK web map` for the map alone, the photo and trees don't need it.

anything that still can't reach a street straight ahead takes the closest clear way there, with one bend if it has to. scraps under 140 m left out in the country get dropped.

## the interstate and jumping it

elevate() in core.js lifts every freeway point to RISE (1.4 m, about four and a half feet) and grades the ramps down from there. anything raised less than BANK gets grass slopes (banks() works out how far each one can run, bank() in world.js draws it), anything higher keeps its walls and rails. groundAt() knows about the slopes, and drive() in game.js keeps whatever climb you had when you run out of slope. 45 mph lands you on the freeway, 65 or so clears the whole thing.

## no corners in the ground

everything that goes up or down is a curve. three pieces, all in core.js:

- `round()` takes the straight ramps elevate() makes and rounds off the top and the bottom over about `ROUND` meters each way. anything that has to be a certain height stays level for `FLAT` meters past it first, so the rounding doesn't eat the headroom under a bridge. `tidy()` then drops the points that didn't end up mattering, so there's no more road to draw than before.
- `hill()` is the shape of every grass slope, level at the top and level at the bottom. groundAt() and bank() in world.js both use it, so change it there and nowhere else. past BANK the grass doesn't just stop, it sinks away along the wall (`t` and `on` in `r.bank`), and the wall comes up out of the road the same way.
- the walks, the grass behind them and the ramps at driveways go through the same curve at the end of `kerbAt()`. the curb itself is still a curb.

a car leaves the ground when the slope drops away a good bit faster than it would fall, so jumps still work off a round hill.

## water

you sink where the water is drawn and nowhere else. inWater() in core.js uses the same corners strip() in world.js draws the canals with, so change them together. sinksAt() is the one to ask if something should go under. it says no on a street, a sidewalk, a footpath or the train tracks. anything under 10 m wide is a ditch and only looks wet.

nothing in the water hurts you. on foot you swim as long as you want: `S.swim` in game.js is how many seconds you've been in, and run and sprint work the same as on land. no guns while you're in it, unless you're on a pet. a car goes down and lets you out on top after a second or so, or sooner with the get out button (`swimOut`). any car but the rat rod is gone for good. the crawl and the treading water are `swim` in people.js, made up in code like `ride`, and `p.wade` turns it on for anybody, friends and cops too. `node tools/swimcheck.js` tests all of it in about 20 seconds.

the river past downtown used to be a big fake lake, left over from cutting the city up. `tools/river.py` runs after `eleventh.py` and turns it back into a river, with woods where the lake was: on the aerial photo, and real trees standing on it. `RIVER` in there is the middle of the river and how wide it is, `KEEP` is the old water that's really there. rebuild with shrink.py and you have to run it again.

## merges, splits and crossings

elevate() decides three things. where two roads cross without a corner, one goes over: the freeway, unless only the street is a real bridge. where pavement overlaps because two roads merge or split, they're glued to the same height. then everything runs downhill from the high spots at GRADE. a road with `up: 1` in map.json is a high spot the whole way. railsOf() draws a wall only where there's no other pavement at that height, so merges stay open.

shrink.py can't tell when a hand made freeway link ends up on the wrong side of the road, so `tools/interchange.py` redraws those (i-10 at eastex, i-10 by mlk, cardinal, pine) and spreads the two sides of the freeway apart. run it after shrink.py.

`node tools/drivecheck.js` drives every lane in town the legal way, about 550 km in 8 seconds, and lists walls, steps, low bridges and anything stacked too high. it should say 0 bad spots. run it after any change to the map or to core.js.

## guard rails

every wall on a raised road stops the whole car, not just the middle of it. railWalls() in core.js turns what railsOf() draws into boxes, and hitRails() in game.js does the hitting. come in at an angle and it turns the nose down the road and you slide along. fly over one and nothing stops you. where a wall's still coming up out of the road (under 25 cm) you can hop it.

- the ground up high stops at the outside of the wall. it used to reach 70 cm past, so two highways side by side had a floor between them that you couldn't see, and a car that missed a jump sat there in midair.
- the point where a ramp splits off kicks you over to whichever road you're mostly on. aim right between them and it stops you.
- come down sideways on a ramp skinnier than the car is long, and the walls swing it around till it fits.

`node tools/railcheck.js` crashes into rails all over the map about 850 times, then drops 1,200 cars around them like they missed a jump and tries to drive off. `--part 1/3` (and 2/3 and 3/3, at the same time) does a third of it, about a minute each. run it after touching drive(), groundAt() or the rails.

## places that got added by hand

`tools/places.py` runs after `interchange.py` and puts in what the small city had no room for: 11th hour (it took 13th street's spot, i-10 to past washington), went broke high af school out on felon, the district office, NotOK, the plantation house, and three houses on streets we made up or finished. the spots aren't the real ones, except the district office, which `tools/spots.py` moves to where the real one is, by i-10 and long story. it ties every new street into whatever it crosses and knocks down what's in the way, then run `node tools/drivecheck.js`.

what stands there is in `web/homes.js`: the buildings, the yards (`YARDS` is one long list of plants and junk), the buses that are always parked and the alarm at the fortress. a building in map.json with `lm` gets drawn by the function with that name. areas with `own` get painted over the aerial photo, `clear` ones only keep fake parking lots off somebody's grass.

the skeleton yard is in `web/yard.js`. everything in it is sculpted in code with `web/bones.js`: bent sheets and tubes with smooth normals, no model files. every loose thing is its own prop, so you can run it over, and its lights go out with it. the bulbs are real little bulbs. a color made with `E()` is plain plastic by day and lights up at night, and one made with `C()` is just a color. it's about 250k triangles, so it gets built a piece at a time behind the title screen, and past 70 meters (50 on a phone, 38 on low) the big ones swap for the old blocky versions in `FAR` and the small ones aren't drawn. the carport has no walls, so you can park in it. `getMonth()` picks the outfit: december, october, or neither. the trees stand where the real ones do (`plans/yard-trees.jpg`), and `pear` in models.js is the round kind that's out front.

the giant, his skull carport and the sand worm are in `web/colossus.js`. each one is one big model, made twice: the second has half the points and takes over when you're down the block (`Rough`). `SOLID` is what a car runs into, `GLOW` is what lights up at night. keep the driveway, the inside of the skull and the ground behind the house open, cars live back there.

to start the game in one spot, put `?at=x,y` on the end of the address, in map meters. good for showing somebody one thing.

big mama's plants are in `web/jungle.js`. the trees all share one gray leaf sheet and get colored in later, but these have their own sheet in color, painted at load, so a banana leaf can have a rib and brown edges. each plant is bent strips of it. they're props, so a car flattens them. the oaks still stop you. the whole yard is about 80,000 triangles. `plans/big-mamas-before-after.jpg` is the difference.

the house is purple, with string lights and an eight foot fence around the back, because she asked. that's `GLAM` in `web/homes.js`: where the fence runs, where the light poles stand, and every string of lights. knock a pole over and its lights go with it. `twinkle` in there is the little lights wrapped around the plants and along the fence. they've got no wire or bulb, so you only see them at night, and they go out when whatever they're on gets hit. picture: plans/big-mamas-lights.jpg

gator dance co is in the empty country south of washyursister, on tutu much lane. `tools/gators.py` puts it on the map, it runs after `places.py`. everything else is `web/dance.js`: the gator you walk into, the stage, the pit, the signs (`SAYS` is every joke, they share one picture) and the show. the gators come from `gator.js`. `dress()` stands one up and puts a tutu on it, twice, and the dancers swap between the two on the beat, so nothing bends while the game's running. get in the pit and they bite. the boardwalk's safe. knock down a piece of the fence and they get out, and they go home once you're 190 meters off. hit one with a car and it's on its back for a few seconds. the music's swan lake off a music box, it's in `TUNE`. `plans/gator-dance-co.jpg` is what it looks like.

book 'em stan is on felon, about where the real comic shop is. `tools/bookem.py` puts the lot and the footprint on the map, it runs after `pinch.py`. everything else is `web/bookem.js`: the building, the plank fence (nine pieces, so you only lose the ones you hit), and every sign. the hero's drawn in code and he's ours. all the signs, posters, planks and rust are one picture, `sheet`, drawn 4096 across on a computer and 1536 on a phone. a new sign needs a spot in `CELL`. the tall one by the road is `marquee`, change the two bottom lines there when there's a new joke. he's on the roof too (`statue`), and everything out front falls over. `plans/bookem.jpg` is what it looks like.

dudd's is on felon a little west of downleaux, in the same strip the real liquor store's in. that strip was already on the map, so `tools/dudds.py` only cuts the end store off to be its own building. it runs after `bookem.py`. everything else is `web/dudds.js`. the whole strip got the real one's look: brick posts, arches, and a shingle roof that comes down over the walk (`arcade` runs one along any walls you give it and turns the corners). the tall sign is off the older store across town. the name on it is drawn by hand in `SCRIPT`, because not every phone has the same cursive. every sign and poster is one picture, `sheet`, 2048 across on a computer and 640 on a phone, and a new one needs a spot in `CELL`. the green bottle's on the roof so you can find it from straight above. `plans/dudds.jpg` is what it looks like.

dr. lockedup is the other end of that same strip, the store on the east corner and the long wing behind it. `tools/lockedup.py` cuts it loose, it runs after `dudds.py`. everything else is `web/lockedup.js`, and it borrows the walk and the brick from `dudds.js`. it was a walk in clinic, now it's closed and he's the one inside. every joke's on the doctor and none are on a patient, so keep it that way. the padlock on the roof is how you find it from straight above. phones have no room left for pictures, so there its signs go in the big picture of tall signs, in three spots nothing was using: its own, dudd's and book 'em stan's (`spare`). a computer gets its own sheet, 3072 across. the whole strip's colors, the lamp posts and the trees in the grass islands come from a photo ryan sent of the real place. the islands are holes in the parking lot, so `lockedup.py` and `ISLANDS` have to say the same thing. `plans/lockedup.jpg` is what it looks like.

big brutus is the pizza place in the corner between them. somebody drove a car through the front of the real one in december 2026 and it made the news, so ours has a hole you can drive into. `tools/brutus.py` cuts the hole in the map, it runs after `lockedup.py`, and `HOLE` in there and in `web/brutus.js` have to say the same thing. people went to the hospital over the real one, so the jokes are on the store and the hole, never on a driver, and nobody's hurt in ours. the car in there is a parked car like any other (`CAR`), beat up on purpose with `as`, and you can have it. on a phone its signs go in its own spot in the big picture of tall signs, so it doesn't cost any picture memory. the pizza's on the roof so you can find it from straight above. `plans/brutus.jpg` is what it looks like.

lil' woozy's is on the end of a strip on felon, and poor decisions is a two story bar on the east side of mullet creek, with its own lot. after 8:45 at night there's a circle in the lot with 13 people around it and two of them fighting. stand there and watch, or walk in the circle (or hit somebody in it) and you're in. it's fists only, five of them in a row, each one tougher, and it pays $25 up to $250. they swing with a windup, so back up when you see it. hit them two or three times quick and they cover up, and hitting that just makes the next one hurt. lose and you wake up by the curb with 55 health and up to $20 lighter. it works with cops and missions off, and it's never a crime. a gunshot, a car in the circle or cops on you and everybody runs for about a minute. they go home at 3.

all of it's `web/brawl.js`. who you fight and how hard they hit is `FOES`, the spots are `BARS`. anybody in the lot has `p.brawl`, and `hurt` in game.js turns them back into a regular person first, so guns and cars work like always. it's only on your screen, friends don't see your fight. `node tools/brawlcheck.js` watches one at both bars, wins five, loses one on purpose and scares everybody off, in under a minute. picture: `plans/bar-fights.jpg`.

how it looks is `web/fists.js`, all worked out, no clips. put `stance` on somebody and they square up: one foot forward, hands by their chin, and each foot stays where it is on the ground till it's time to step. `blow` picks the punch (0 jab, 1 cross, 2 hook, 3 uppercut) and `BLOWS` is what each one does to the hips, chest and knees. `mark` is who they're fighting, that's how the fist knows where to go. getting hit is a spring, `took` is which punch it was, so the head goes the right way. your punches land when your fist gets there, not when you hit the button. a character with a ponytail gave their left fingers' bone to it, so `spare` in people.js gives those fingers the left toes' one, or they can't make a fist. that's only for the split second before the real ones show up: everybody's hands are stuck open, so once they're squared up `HELD.fists` in guns.js folds them away and puts a modeled fist on each wrist, in their own color.

knocked out is `floor`, in there too. `ko` is the punch that did it: a hook spins them, an uppercut picks them up. they land flat, and getting back up is three poses (sit up, feet under you, stand) that take `UP` seconds.

calder west of old town (it's "colder" in the game) is built to look like the real one: one skinny lane each way, no curb, big oaks reaching over from both sides, a wall of vines and brush, then shops, then somebody's back fence, then woods again. `tools/calder.py` makes the road skinny, it runs after `loop.py`. the piece by the light at downleaux stays wide and the curb quits right after it. any road with `back` on it gets this treatment, and the two numbers say how far down calder each end is, in meters from the east. everything growing on it is in `web/calder.js`, in lists that go by that distance: `BRUSH`, `OAKS`, `FENCES`, `MYRTLE`. it stays out of driveways, side streets and lots by itself. the shops with the shingles, the white building with the porches, the red and white tower behind scratch-off city and the barriers on the little bridge are in there too. what's where along it is our guess. picture: `plans/calder.jpg`

danile is the delivery station out on walden ("waldon't" in the game): a big white warehouse, a row of dark vans, and a sign with zero days on it. there wasn't any of walden on the map, so `tools/danile.py` adds it, from a corner on washyursister down to the loop's feeder, and the lot too. it runs last, on whatever map's there. the spot's a guess at where there was room, not the real one. everything else is `web/danile.js`: `build` is the building and the lot, `place` is the lights, pallets and parked vans, and on a phone the signs go in its own spot in the big picture of tall signs, same as big brutus. the van is `stepvan` in models.js and carkinds.js. the throwing is its own thing, next one down. jokes are on the company, never on whoever's driving. `plans/danile.jpg` is what it looks like.

plumber's crack supply has two stores. the first one's out on the feeder and it's the showroom, that's the next one down. the one on the corner of boobie and mlk is all in `web/pipeyard.js`: it takes a long metal building that was already on the map and gives it back its yard. no map tool to run. `build` lays the ground and ties a lane into boobie and jailed doctor, `side` runs a piece of fence, `rack` is one rack and `MIX` is what's on them, `PARK` is where cars go. the sign's LOVE is made of pipe (`LOVE`), the rest is regular letters. everything but the building falls over. where the gates and racks go is our guess. mlk's trees and curb are left alone, so the sign's up high enough to read over them. `node tools/pipecheck.js` checks it, under a minute. picture: `plans/pipeyard.jpg`

the showroom is `web/showroom.js`, and it's only what's out front. the building and its two signs come from the map like any other store. `build` lays concrete and ties a lane from the feeder to the side street, `PARK` is the stalls. in `raise`, `spot` is a place to build one thing, turned and blown up however much you want, `john` is a toilet, and the huge one is the same toilet times `HUGE`. `KIND` is the appliances and `bath` is a bathroom. all of it falls over, and the huge one leaves a fountain behind (`smash` in game.js). what's on display, where it sits and the little signs are our guess. `node tools/showcheck.js` checks it, under a minute. picture: `plans/showroom.jpg`

the sports complex is on the south side of college dropout, between too long road and 23rd and me. three basketball courts, twelve pickleball courts, the last tennis court, three softball fields around a tower, and 409 over golf center. downleaux goes through the middle, so the softball's across washyursister. it's laid out after how the real one looks from the air. the names, the signs and the colors are our guess, and it's a little squeezed to fit.

- `web/sports.js` is everything that stands there. no map tool to run. `at(u, v)` is meters east and south of too long road's corner, and every other number in the file is in those. `build` lays the ground, takes out two old buildings and ties the drives into college and washyursister. `FIELDS` is the softball fields, `PB` is the pickleball, `RINGS` is how far each golf ring is and what it's worth.
- `web/golf.js` is the golf. stand on a mat, aim, hold to fill it up, let go to swing. twelve balls, the ring that lights up is where it'll land, and the cart's worth 49 if you can hit it. 409 wins, and pays $49 every five minutes with cops and missions on. `RANGE.on` says yes while you're playing, so whatever stays quiet for the gun range stays quiet here.
- `web/league.js` is the people. each bunch in `ALL` shows up when you're close and goes home when you leave. `toss` puts a ball in the air and has it get there on time. hurt one, or `scare` near them, and `quit` turns the whole bunch into regular people running off. the next bunch comes in from `ways`, somewhere you can't see, through the gates.
- `web/playball.js` is you in the pickleball and softball games. it takes a spot in a bunch from league.js (`g.taken`), runs the game itself, and gives it back when you leave. pickleball is you and a partner, first to 7. walk to the circle and swing when the big ring closes in on the little one, the stick aims. softball is ten pitches. on time goes a long way, early goes left, late goes right. a single's 1 and a homer's 4, and 20 is good. winning either one pays $49 every five minutes with cops and missions on. `HIT` is how early you have to swing.
- basketball is the middle court. it's `COURTS` in `web/hoops.js`, same game as raunchy park against three different people (`REGULARS`).

`node tools/sportscheck.js` counts it all, drives through it, runs some of it over, watches everybody play and plays all of it with thumbs, keys and a controller. a few minutes. add `yours` for just pickleball and softball. not tried on a real phone. picture: `plans/sports.jpg`.

delivery trucks pull over at a house, the driver gets out in uniform, throws the box, takes the picture, gets back in and leaves. two companies do it: danile, and yourex, which has a terminal on washyursister way out west (six doors, a practice house out back, a sign that says it's not you, it's your address). that one's all in `web/yourex.js`, no map tool to run, and the spot's our guess.

- the thinking is rust, `rust/logic/src/drop.rs`. `Step` is where the driver's at: out, walk, throw, picture, back, in. `pick` finds a house on either side of the street, and if it's across the street the box goes over the truck. `fine` is where a truck can stop, so not by a corner or in road work. `fly` is every box in the air.
- a house gets left alone for two minutes after. about 1 in 8 boxes go out the window without stopping.
- `web/drops.js` is what you see and hear. `FIRMS` is the uniforms and what they say. a regular made up person drives every truck.
- stand within 24 meters where they can see you and about half the time it's coming at you. 4 health, and a box can't kill you.
- shoot nearby, hit the driver or bump the truck and they quit and get out of there. take the truck while they're out and it's yours, same as any other stolen car.
- run a box over and it breaks, `BROKE` is what was in it. it all stays quiet in missions and with cops on you. it's only on your screen, friends see their own boxes.
- `node tools/dropcheck.js` tries all of that, about a minute. picture: `plans/delivery-trucks.jpg`

11th hour north of i-10 has whispering overpass, the apartments right by the interstate, and famished hamish's, a bar and grill up the street. people asked for them. both places are made up, and so are the names. `tools/eleventh.py` first put them on the corner south of i-10, it runs after `brutus.py`. `tools/north.py` moves them (below). everything else is `web/eleventh.js`: `hamish` is the bar, `wing` is one apartment building (doors off a walk, stairs in the middle, and `bad` is the one door that doesn't match) and `pool` is the pool. nobody cleans it. the buildings are 1, 2 and 4. on a phone the signs go in the bar's own spot in the big picture of tall signs, same as big brutus. the clean plate on the roof is how you find the bar from straight above, and eating there works like the tacos do. jokes are on the pool, the landlord and the trucks, not on whoever lives there. `plans/eleventh.jpg` is what it looks like.

`tools/north.py` is what's up there. it takes 11th under i-10 and up to fine print, with the real side streets, buildings, trees and photo between, cut out of the full size map and slid over (`SHIFT`). the real 11th bends off to the northwest, but eastex is in the way here, so ours goes straight. the old corner south of i-10 gets its two stores back. it runs on map.json and real.json last, after `stack.py`: `python3 tools/north.py FULL PACKS`, with the full size map.json and real.json in one and its photo squares in the other. if somebody else's map change lands first, take main's map.json, real.json, far.webp and p/ and run it again. hamish's and the apartments have their spots written into `eleventh.js`, so moving them means both files. `plans/north.jpg` is what it looks like.

all your bad sides is a 360 photo booth on laurel by the interstate. it's made up, and so's the name. stop on the round platform, in a car or on foot, and time slows down, the camera goes around you twice and the arm shoots fake money at you. it works with missions off. there's no map tool to run, `web/booth.js` builds all of it, and its signs use their own spot in the big picture of tall signs. the arm always stays on the far side from you so you can't run into it. `plans/booth.jpg` is what it looks like.

the camera part works anywhere: `BOOTH.shoot({ secs, turns, slow, r, up, done })` goes around whatever you're in and calls `done` when it's over. it says no if you're dead, busted or it's already going. action shots uses it in mid air.

the colonoscopy is the l shaped strip on felon at downleaux with hyena's in it, and aspartame's is the old three story place downtown at boobie and no parkin'. both buildings were already on the map, so there's no tool to run. `web/colon.js` puts up the columns and the walk roof, the table out front, the big sax and the signs. the columns come down if you hit them. clean getaway goes to both. on the big map their names wait till you zoom in a little (`late` in world.js), there's no room for them all the way out. `plans/clean-getaway.jpg` is what it looks like.

the boomont crowbar club is a protest club across pearl clutcher from the courthouse. every day from 7 to 8:30 at night they walk a circle around a gold statue effoff put up of its own boss. honk and they love you. drive at them, shoot or hit somebody and they're gone before you get there, back in about a minute. nobody gets run over at the protest, that's on purpose. the jokes are on the refinery, the county and the roads, not on them. the club, the statue and the mission are made up, and nobody real is in it.

the mission is leverage: give six people a ride, climb the scaffold, pry the crown off (hold, let go in the green, five times) and drop it in the biggest pothole on libre. win it and the crown stays in the road for good, and the statue gets a traffic cone.

all of it is `web/crowbar.js`, no map tool to run. what the signs say is `SIGNS`, how hard the prying is is `green`. everything with words on it is one panel in the tall signs picture, and all the signs people carry are one mesh, so it costs next to nothing. anybody in the line has `p.picket`. `mend` in world.js puts a block back together, so the mission works even if you just ran the statue over. `plans/crowbar.jpg` is what it looks like.

a place like that has two halves. `place(c)` runs once and does the lights, strings and parking. `raise(c, { loose, box, bucket })` runs every time the block gets built and does anything with a shape. put a `loose` in `place` and it's too late: it won't fall over, and it gets built into some other block.

raunchy park is a basketball court on the southwest corner of downleaux and dela-what, and the hoa thinks it's theirs. park and hoa are both made up. walk onto the ball and you can shoot around. stand still in the middle and you play them one at a time, the treasurer to 3, the secretary to 4, the president to 5. inside is 1, past the arc is 2. any action button shoots: hold it, let go in the green. close to the rim it's a dunk. on defense the same buttons steal, and jump blocks. new ball means taking it back out past the line first. walk off and that's a forfeit. it works with missions off, and past due is the same three games plus getting out of there after.

all of it is `web/hoops.js`, no map tool to run. how good each one is lives in `CREW` and what they say is in `SAID`. whether a shot goes in gets decided when you let go, and the ball just flies there. `doing` picks the move (dribble, shot, dunk, guard) and `web/ballin.js` works out the arms and legs from where the ball is, so hands stay on it on anybody, any size. everything falls over, hoops too, and nobody plays till the block comes back if you run over the north one. `raise` builds what can fall over every time the block gets built, `place` only does the lights. `plans/hoops.jpg` is what it looks like.

the big concrete letters on the corner are `letters` in the same file, and `N1` is which way they look (at the light). they say BOO, they used to say BMT. each one is an outline in `LETTERS` that `LETTERING.carve` cuts out and makes thick. every letter, every piece of the brick wall and every bunch of flowers is its own `loose`, so only what you hit goes over. the dirt stays. `plans/letters.jpg` is what it looks like.

awful house is the diner that never closes. there's three. two are right across i-10 from each other south of the plazas, and each one's sign says the good one's across the highway. the third's on downleaux by colder, where the real one is, and its sign says there's two more and they're worse. it's got a red wood fence down its south side, like the real one, and it comes apart. all of it is `web/awful.js`, no map tool to run. `SITES` is where they are and which way they face, and `build` puts the building, the lot and a driveway off the frontage road on the map when the game loads, so another one is one more line there, one in `LOT` and one in `POLE` for the tall sign. the third one already had a drive around it, so it doesn't get a driveway. there's a real room behind the glass, with two people working. the big yellow letters are shapes and not a picture (`ABC`), so they're sharp from any distance and cost no picture memory. the little signs are one 512 by 320 picture of their own, because the big picture of tall signs is full. eating there is `PERKS.eat` with its own lines, and different ones late at night or with water in the street. the fight in the lot at the southbound one is the third bar in `web/brawl.js`, and it goes from 11 at night to 5. the jokes are on the place and the hour, not on who works there. the waffle on the roof is how you find it from straight above. the one in avoider is only a sign on a regular store, in its `town.json`, but the food works. `plans/awful.jpg` is what it looks like.

the tornado is a little music place on 11th hour north of i-10, up past hamish's, with a stage out in the lot. all of it is `web/tornado.js`, no map tool to run. `C` is where it is, and `build` puts the building, the lot and the driveway on the map when the game loads. there's a band from 8 at night till 2, unless it's raining, and you can hear it down the street. stop in the blue circle and your horn shoves whatever's in front of you out of the way for two minutes. it doesn't hurt anybody or dent anything. it's $10 with cops on and free with them off. shoot, or drive at them, and everybody runs. what they play is a real local song when there's one on the carport (see "local bands"). if not, the four bands in `BANDS` are made up and the game plays every note itself, a different one each night. the top of the sign and the spiral on the roof turn (`cone` and `swirl`), and if you knock the sign over the top comes off and keeps spinning. on the map it's a purple m, once you zoom in. `node tools/tornadocheck.js` tests all of it in about 15 seconds. `plans/tornado.jpg` is what it looks like.

fraud park is the arena and the fairgrounds on i-10 southwest of town, and the name's ryan's. going out it's the big sign, fraud park, then badmonth. what stands there is `web/fraud.js`. `tools/fraud.py` put it there: it used to be up in the northwest corner on a leftover piece of i-10, so that picks up the real parking lots, buildings, trees and ground, turns them to line up with i-10 and sets them down, moves badmonth out, and puts grass where the leftover interstate was. it runs last on map.json, then ties.py and squeeze.py. `was` in fraud.js turns a spot on the full size map into where it ended up. `build` changes the map when the game loads: it cuts the parking lot roads out of the way (`PLAZA`), adds the arena and the hall, and gives the pavilion and the barns that were already there something to say. the arena's where the real one is, the loop's not in the way out here. the hall's roof is a ticket. out back there's a fair that never packs up: the ring toss is $5 and one throw in 41 pays $409, about one in five pays you $4, and the box office always has a reason you can't get in. fried butter works like tacos do. hit the ferris wheel's legs hard and it comes off, rolls and falls over (`off`, `roll`), and it's back once you've gone about 400 m. everything but the buildings knocks down.

the butch llamas football center is the school district's stadium, `web/butch.js`. it's across i-10 from fraud park, and where it sits is our guess. the llamas play the alpacas, seven a side and a ref, and it never ends. `state` goes set, run, pile, and party when somebody scores. they get out of your way, and if they don't they get back up. start at midfield and drive it into either end zone and it's a touchdown, $49 with cops on, once every five minutes. the joke is the llamas. it's never the person the real one's named after, and it's never the students. the scoreboard's a real one, it's the only thing in there with its own picture (256 by 128).

both of those: buildings have to go around the same way the map's do or the walls only show from the inside. `node tools/fraudcheck.js` plays both in about half a minute. picture: `plans/fraud-park.jpg`.

crockpot street is the bar block downtown, between pearl clutcher and mainge, set up like it was when it opened as an entertainment district in 2002 and not how it sits now. all of it is `web/crockpot.js`, no map tool to run. it's one block of red brick with no cars on it, a lit arch at each end, and five old brick buildings down the north side with eight doors in them. `ROW` is the buildings, `DOORS` is the doors, `STAGE` is the stage. it's open from 7 at night till 2. there's a band and a crowd unless it's raining. they play the carport's songs like the tornado does, and `BANDS` are the made up ones for when there aren't any. walking in a door the first time each night gets you a $10 wristband (free with cops off), every door gets you a little health, and all eight gets you full health, $80 with cops on, and beads. the kids can only go in the deli and the mexican place. shoot, or drive down it, and everybody takes off. the names on the doors are ours. the arches, the bricks, the balconies and the train in the deli come from what's been written about the real one. which building had what in it is a guess. `node tools/crockpotcheck.js` tests it in about a minute. picture: `plans/crockpot.jpg`.

11th hour drag is the car show, for the one that used to line up on 11th street. it's in the big empty lot on the west side of 11th hour between i-10 and calder, 7 at night to 1, unless it's raining. the spot, the hours and the cars are our guess. it's a show, nobody races. `web/drag.js` is the lot (chairs, lights, signs, they're out all day and they all fall over) and loads with the game. `web/dragshow.js` is the cars, the people, the two regulars and the judge, and it loads once you're playing, because the download's at its limit. `CARS` is what's parked. hoods are `v.popped`: it's the hole a wreck leaves, with the lid drawn on its hinge. the two in `LOUD` pull out of the lot, do a burnout and some donuts, make a u-turn up the road and come home. they both go at 11. they don't do it with a cop around, or while you're on a job. the judge scores out of 409 and the golf cart always wins.

a burnout is `burn` in `drive()` (game.js), and it works in any car, anywhere. nearly stopped, on the gas, holding slide: the front stays put, the back tires spin, and steering swings the tail around it. on a phone, holding slide from a stop is enough, that's `touch.cook`. `v.roast` is how cooked the tires are, 0 to 1. do one in front of the crowd and they tip, four times a night. `node tools/dragcheck.js` tries all of it in under a minute. picture: `plans/drag.jpg`.

the movie theaters are in `web/flicks.js`, no map tool to run. bollywood theatres is the old theater building by the mall. somebody put up a B and the H is still sitting by the front door, and that's the only joke it gets, so keep it that way. twinkletoe flix is the big one you see from i-10. its spot is ours, that stretch of the real road isn't in the small city. stop in the blue circle and you see a movie: two hours go by, it's $12 with cops on, and you feel fine after. they're open 10 in the morning to 1 at night. `SHOWS` is the list of movies. they're all made up, so look up a new one first and make sure it isn't real. picture: `plans/flicks.jpg`.

badisons is the bar and grill on downleaux at foul, all of it in `web/badisons.js`. what the building looks like is a guess. the big covered patio with an upstairs, the swings and live music are what the real one's known for. you eat there like you do at the taco places. from 6 at night till 2 there's a guy with a guitar who knows four songs (`SONGS`), unless it's raining. every number on the roof clock is a 5. `node tools/flickscheck.js` goes to all three places and tries everything, about 25 seconds.

buttskin brewing is in the corner of the strip on felon, between hyena's and lil' woozy's, all of it in `web/buttskin.js`. that's the real one's corner. what it looks like is a guess. `build` cuts the strip into three pieces when the game loads, and `face` on a piece says which wall is the front (builds.js), because without it the cut off end put its doors in the alley. pizza works like the taco places, from 11 to midnight. kids get root beer. there's a deer stuck in the roof, and the barrels, kegs and grain silo all fall over. picture: `plans/buttskin.jpg`. `node tools/buttskincheck.js` tries all of it.

real local songs go on that stage too. `SONGS` is one line each: the file, who it's by and what it's called. with any in there the made up bands stay home. use the address of a song that's already on the carport (`/song/play/id.mp3`), so there's still no songs in the repo. ask the band first.

pinch-my-ass road is `tools/pinch.py`, which runs after `gators.py`. it goes from colder over the tracks to washyursister like the real one, with the real buildings slid over to it, and the stub of wall street comes along so there's a corner of pinch-my-ass and balls. the gps is in love with it. `web/detour.js` sits between the gps and `findRoute`: any spot you pick where it's not too far out of the way (`FAR`), it sends you down that road and tells you how much longer it is. skip it three times and it gives up. missions get the real way, because they're timed.

### college dropout

it's the main road through town, but squeezing the city cut it off right past downtown and bent it back into a loop. `tools/college.py` puts it back: out of downtown on the diagonal, over mlk, past 4th and 11th hour, under i-10, over downleaux and minor, under the loop and out the west side. it runs after `exits.py`, on whatever map's there, and `ties.py` goes after it.

`python3 tools/college.py FULL PACKS`, same two folders as `north.py`. put `map` on the end to skip the photo and trees.

- `LINE` is where it goes, `WIDE` is how wide it is by how far east.
- the stores are the real ones, four stretches slid over with their lots, trees and photo (`SLOTS`). names still come from names.js.
- i-10 has real exits there now, both ways. it's the only way off between calder and the loop going south.
- by mlk it's two ways and goes down under it. see "college under mlk".
- the plantation house moved out to the far west end of it. `HX`, `HY` in there and `AT.plantation` in `web/homes.js` have to say the same thing.
- payday loan places don't come over, because those sell guns in the game and there'd be four on one block.

### college under mlk

mlk used to be the one that ducked. `python3 tools/dip.py` flips it like the real one: college goes down 2.6 m, mlk goes over it and the train tracks on a bridge, and there's a feeder with a light on each side. it runs on map.json after ends.py, then run ties.py.

- on the map, `r.dip` on a road is `[middle x, y, direction x, y, half the flat part, one ramp, how deep]`, and core.js bends the road down with it (`dipZ`). a number over 1 in `up` is how many meters up a road goes, instead of the usual bridge.
- `web/dip.js` is everything around the road. the ground's one flat sheet, so it cuts a hole in it (`hole`) and puts walls, columns and signs in.
- it fills up. `env.pool` is how deep it is at the bottom, in meters. hard rain gets it to `RAIN`, which slows you down and that's it. a mission sets `env.poolTo` for more than that. flood.js draws the water, only in the hole.
- cars quit pulling past 85 cm, trucks past 1.35 m. on foot you swim. `DIP.deep(x, y, z)` is how deep it is anywhere.
- nobody does road work on that piece.
- the slopes are the end of the bridge. past them it's a solid wall of dirt under mlk (`FILL`), north till mlk's low, south till the train goes under.
- `python3 tools/squeeze.py` packs map.json and real.json tighter without changing what's in them. run it last after any map script. `pip install zopfli` first.
- `python3 tools/canopy.py` goes after that if the photo or the trees changed. the scanned trees are packed in real.json, so if a script has to read them, run `python3 tools/canopy.py open` first and plain `canopy.py` when it's done.

picture: `plans/college-under-mlk.jpg`.

### the bridge on downleaux

the tracks go under downleaux. the map had it down as a bridge the whole time, but when the city got squeezed it landed flat, with crossing arms on it. `python3 tools/downleaux.py` fixes that on map.json. it runs after everything else but `tools/spots.py` and `tools/alltheway.py`, then ties.py and squeeze.py.

`python3 tools/spots.py` goes after that. it moves the school district office, takes out the old far left's gravel and the diner the awful house on downleaux replaced, and names "not that minor drive" up northwest, "kief road" around the west side, and "90 to nothin", which is college west of minor. all three names are ryan's.

- two halves, two lanes each, `HALF` meters off the middle, from up by felon all the way to a light at college, and then on to i-10 (next section). it used to turn into washyursister and run on down to 23rd and me, and that piece is gone.
- it's 13.2 m up and about 250 m long, ramps and all. the level part over the tracks is marked `up`, and all of it's marked `steep`, which is how `elevate()` knows these ramps can climb faster than everybody else's (0.165 where the rest of town gets 0.06). change `HIGH`, `STEEP` or `TOP` in the script and run it again, it only redoes the height. no road crosses the tracks there anymore, so there's no arms either.
- the storage units on the west side were coming out as a strip mall. they're `t: 3` now, so they get roll up doors, and the skinny one that was right against the ramp is gone (`STORES`).
- vaseline (marceline on the map) hooked onto the middle of it. now it goes under, next to the tracks, and comes out in the storage lot on the other side.
- two more tracks quit right before the bridge. they go under it too and get on the main one. trains only run on the main one.
- power lines don't get strung across a bridge (`overBridge` in world.js), here or anywhere else.

![the bridge on downleaux](plans/downleaux.jpg)

### downleaux all the way to i-10

it used to quit at college. people who live here want the real one to keep going, and the city's not going to do it, so `python3 tools/alltheway.py` does. it runs on map.json after everything else, then ties.py and squeeze.py. running it twice changes nothing.

- same two halves, down through where the softball fields were, a light at washyursister, southeast through the empty country, and under the loop. `LINE` in there is the middle of it.
- the ramp from i-10 south to the loop comes down to a light on it, right before the loop. so that's the exit for downleaux too, and the sign says so (`UPTO` in gantry.js).
- past the loop the halves come together (`REST`), and it runs along the west side of i-10 to the street under i-10 by fraud park. that one already had a ramp on every corner, so that's how you get on and off in any direction. a short ramp (`GETON`) gets you on i-10 south without going that far.
- waldon't used to come out in the middle of that ramp. it comes out on downleaux now.
- the softball fields are on the south side of washyursister, with their own parking lot. `F` in sports.js is the middle of them.

![downleaux to i-10](plans/alltheway.jpg)

### roads that just end

`python3 tools/ends.py` is why they don't anymore. it runs on map.json after college.py, then run ties.py. mlk goes down to cardinal and gets on and off there, and up north it's both ways. four downtown streets cross the tracks. streets that quit a block short meet the next one. "edge of town road" (it's keith road now, "kief road" in the game, `tools/spots.py`) and "end of the world road" tie the big roads together where the map stops, and the interstate has a place to turn around at each end. it prints whatever still ends. eleven streets in town do, and they're cul-de-sacs or the joke's that they end (no outlet, breaking bend).

### fuhgett about it

it used to be up in the northwest corner. the real one starts by washington and 4th and heads southwest out of town, so `python3 tools/fannett.py` puts it there: it picks up where `tools/unhinged.py` leaves it at the school, goes under the loop and the stack, past noperland and behind fraud park, down to the bottom of the map. a piece of kief road ties it to the street behind fraud park. the one in the corner's still there, it's just more of kief road now. run it after `tools/unhinged.py`, then ties.py and squeeze.py. picture: `plans/fuhgett.jpg`.

terrible park road comes off of it, like the real one. `python3 tools/tyrrell.py` runs right after `tools/fannett.py`. it was up at the top of the map by the shack, and that one's fine print road now. the park itself is still up there, it doesn't fit inside the fence.

### the quarantine

there's a five meter chain link fence with razor wire around all of southeast texas, about 34 km of it. i-10 ends at a gate on both sides, houston's closed and so is louisiana, and there are guard towers the whole way around with one bored guy in each. nobody ever says what it's for. keep it that way.

it's all in `web/border.js`. nobody can see it from downtown, so it loads after the title's up and doesn't count against the download. ask for `window.BORDER?.` from anywhere else.

- `EDGE` is the fence, corner to corner. if you add a road, a building or a town and it lands outside, move the corners. the two sides with gates in them stay put.
- every panel, tower, sign and wall is its own `loose()`, so it all breaks. a slow bump doesn't get you out, a fast one does. with cops on that's a crime. coming back in isn't, and they'll open the gate for you.
- soldiers only exist when you're close. knock the tower over and he rides it down, he's fine.
- the words are on the pavement too, because straight down you can't read a sign.
- it's a dashed red line on both maps.

`node tools/bordercheck.js` makes sure everything's inside the fence and nothing's standing in a road, then drives out through houston and knocks a tower over. about 15 seconds. picture: `plans/quarantine.jpg`.

### you can't leave

ryan: "Beaumont is fuckin fromville". get past the fence and it's woods, and if you keep going you come out of the woods on the other side of town. nobody thinks it's weird and nothing in the game explains it. keep it that way too. `web/roam.js`, border.js loads it. ask for `window.ROAM?.`.

- there's no cut. you and everything within 265 meters slide over by a whole number of 250 meter blocks, same speed, pointed the same way. if you can tell when it happened, that's a bug.
- i-10 keeps going past both gates and it's one road, in the world twice (`LINK`, `OVER`). go out houston, come in louisiana. it isn't in the map's roads, so nobody else drives on it and directions never use it.
- there's a tree down across it right in the middle (`LOG`), ryan's idea. it's in both copies, and if you roll one the other's rolled too. nothing grows in `gap()`, so there's always room around the ends. it's back once you've been to town.
- houston's closed too, and austin (it's round rock). ryan's idea: everybody that left only made it that far, and now they want out of there. the sign and the cardboard ones are in `closed()`, the five people behind the tree and what they say are `STUCK` and `THEM`. anything you put out here goes in both copies, go through `SIDES`. no real people or bands in the jokes.
- anywhere else, `landing()` goes back along the way you're headed, clear through town and out the other side, and slides over if there's water there.
- it gets built before you're in it (`WORLD.ahead`) and the trees from around you get planted in it. if it isn't ready yet you just keep driving till it is.
- anything painted on the ground by where it is (dirt, grass, leaves, clouds) has to add `uRoam`, or it jumps. `uWild` is how deep in the woods you are, 0 to 1.
- something new that remembers a spot near you? if it's in `cars`, `people` or `env.pets` it comes along. if it keeps its own list, move it in `slide()`.
- a friend's phone says where they really are. `seen()` draws them where you'd see them if it was all one woods.
- the little map says no signal out there.

`node tools/roamcheck.js` drives out every which way, with a trailer, on a job, on foot, and makes sure you end up back in town. about a minute.

## the towns

each town is a folder in `web/towns/` made by `tools/town.py`, and `web/towns/list.json` says which are in the game. boomont's map.json, layout.py, shrink.py and places.py don't know about them. how to make one is in CONTRIBUTING.md.

a town only gets loaded when you're within 2000 m of it, and it's let go once you're 2700 m away (`COME` and `GO` in `web/towns.js`). till then all the game knows is `town.json` and `near.json`, which is where it is and what it's called. it goes in a few milliseconds a frame so you don't feel it, and faster if you're about to drive off the end of the road. a piece doesn't have to be a town. a stretch of highway between two of them works the same way.

roads only connect where they share the exact same point, and boomont's roads get bent smooth before any town's loaded. so `near.json` has `ties`, every point a town's streets share with a road that's already there, and those stay put. `tools/ties.py` writes them. run it after anything that moves roads on `web/map.json`, `tools/town.py` does it by itself. `node tools/towncheck.js` tells you if one's come loose. when they do, it looks fine and you can drive it, but no traffic turns there and the directions go all the way around the loop.

- a town never goes in `MAP`. that's boomont and only boomont. a town has its own roads, buildings, pois and so on in the same shape. `hooks.arrive` gets that when it shows up and `hooks.leave` gets it when it's gone. **if you add something that gets built once out of `MAP.roads` or `MAP.pois`, do it in a function that takes a map**, run it on `MAP` when the game starts, push it on `hooks.arrive`, and undo it in `hooks.leave`. `game.js` and `perks.js` are short ones to copy. if it's slow, make it a generator and `yield`.
- boomont doesn't move for anybody. where a town hooks on, its road bends to match ours and makes up any difference in height over 60 m (`settle` and `level` in core.js). the spots in `hooks` are kept as they are even when the town isn't there. the points where 69 leaves the map are `-2580, -2900` and `-2608, -2900`. if those move, rebuild the towns.
- a freeway in boomont's map that goes over a town needs `"up": 1` on that stretch in map.json. it's built at bridge height (`DECK`, 6.6 m) from the start, so the town's streets go under it. without it a freeway only gets high where one of boomont's own streets crosses it, and it's 1.4 m off the ground everywhere else. a ramp coming off it needs about 130 m after it splits away to get back down, and the town hooks on at the bottom. don't put a town street under the low half of a ramp, or a building under any of it. nothing checks for the building.
- every town has its own signs. boomont's store sign sheet is full, 96 names, so a new name in boomont pushes one out and the console says so. if a town has a store boomont already has, it uses boomont's picture of the sign. the rest are on `sign@lumberton`, `blade@lumberton` and so on, packed as tight as they'll go, and they go when it goes. up to nine towns can be loaded at once in the middle of boomont, so an empty corner in one of those costs you nine times.
- a town's street names carry a tag in `MAP.names` ("North Main Street@lumberton"), so its jokes and ours stay apart. those stay after it's gone, and so does its spot on the big map. it's blank on there till you've been close to it once.
- the big map has two pictures. `mini` in hud.js is the whole world drawn once, about 6 million pixels at most so phones have room for it. zoomed in past that it'd go soft, so `drawNear` draws just what's on the screen and 96 pixels around it from the real lines (`sheets`), slides that while you drag, and lets go of it when the map closes. the little corner map draws its own lines and doesn't use either one.
- picking a spot in a town that isn't loaded waits for it (`TOWNS.bring`), then puts you there.
- `PHOTO.has(x, y)` says if the aerial photo covers a spot. where it doesn't, the ground, trees and lots are the made up kind.

**loop 409** goes around boomont and through the middle of every town, 12.3 miles. it's in boomont's own map because a town can't build a bridge over a boomont street. `tools/loop.py` draws it, it runs on map.json after `river.py`. `LOOP` in there is the line it follows and `FEEDERS` says where it's got frontage roads and exits. it moves 69 and cardinal over to join it, and takes out what was in the way. the whole thing is `"up": 1`. the exits on the west side don't go to a town, those are just for getting on and off.

- `tools/town.py` knows about it. a street that runs into a feeder ends at the feeder, the big ones go under and get a light on each side, and nothing gets built under it or where one of boomont's roads or buildings is. so a town can sit inside boomont's edges now, as long as the spot's empty.
- `tar` on a road is what it's paved with: 1 is new dark asphalt, 2 is pinkish. 69 goes dark on the way out of boomont and pinkish at slumbertown, same as the real one.
- the green signs over it are `web/gantry.js`. it walks the loop both ways when the game starts, finds the ramps and the towns, and puts up signs ahead of them. `EXITS` is what each ramp says, `SAYS` is what each town's welcome sign says. a new ramp needs a line in `EXITS`. every exit is 409. they're twice as big as real ones so you can read them on a phone, and they aren't hung right behind another bridge. all the letters are one small one-color picture, 0.17 mb.
- **the exits** are `tools/exits.py`, and it runs last on map.json, after everything else. it gives every exit its own lane up to 230 m before the split, gives every on ramp a longer one to get up to speed in, and bends the ramps easier. `aux: [from, to]` on a ramp is how many meters of it are one more lane of the loop. bottoms of ramps don't move, so towns don't care. to change it: get map.json and real.json from before it, then run it again. on its own output it does nothing.
- the box under the street name is `nextExit` in `web/hud.js`, off `GANTRY.next`: which exit's coming, where it goes, how far. yellow means the exit lane's right there. the exit's also on the little map, and the gps says "exit 409d".
- on a phone the car used to hold itself on the loop so well that a little push right did nothing. now when the box is yellow, a push right takes the exit (`takeExit` in `web/main.js`) and a push left calls it off. if the directions say stay on the loop it takes a real push, so a nudge in the right lane doesn't pull you off. hands off, it also gets over for road work.
- road work by an exit always shuts the left lanes (`exit` in `web/works.js`), and road work on a ramp leaves its left lane open, so there's always a way off.
- `node tools/exitcheck.js` takes every exit at 100 mph from all three lanes, and every on ramp. nobody's allowed to miss one, wreck, or hit a machine. `--part 1/4` does a quarter of it, run four at once and it's half a minute.
- **i-10 south has an exit for washyursister** right past the bridge, and it goes around behind twinkletoe flix. there used to be no way off between calder and the loop. `tools/hook.py` draws it, it goes after `exits.py` and nothing it does touches the loop. it works like the loop's exits: `aux`, the yellow sign, the green box, and a little push right takes it. it's 409 k. another one like it needs `x: "hook"` on the ramp and a line in `HOOKS` in `web/gantry.js`.
- **the stack** is where i-10, 69 and the loop all meet, on the southwest side. `tools/stack.py` draws it, it runs on map.json after `danile.py`. it swings i-10 over so it crosses the loop close to square, 69 rides along with i-10 down to there, and there's a ramp from any of them to any other, eight in all. `I10` in there is the line i-10 follows, and every `ramp` line says where one gets off, where it turns and where it gets on. the game works the heights out by itself. 69 south is on top, 72 feet up. a ramp needs room beside its road before it turns over it, or the game thinks they're one road and the whole thing climbs. no road work on the ramps. its signs are `UPTO` in `web/gantry.js`.
- `tools/tie.py` runs after `loop.py`. it ends 69 in port anger instead of off the edge of the map, and puts i-10 up on stilts through ernge.
- the other eight are noperland, port nachos, gropes, port anger, grudge city, ernge and avoider (avoider's two folders, one on each side of i-10). they sit inside boomont's edges, so `tools/ground.py` puts the real aerial photo under them, plus their own trees and pavement. it says what it's done in real.json and won't do one twice. to do one over, put `web/p`, `web/far.webp` and `web/real.json` back first.
- **every town has its own crowd.** `mix` in its town.json is how much of the town is black, white, hispanic and asian, off the 2020 census for the real one. boomont's is `HOME` in `people.js`, and so is `PILE`, which bodies go in which pile. it's whoever's walking, and whoever's driving when the car shows up there. it doesn't touch characters with a name, missions, or the people folks made. where the census page only had white with hispanic people counted in, white is what was left over (port anger, port nachos, noperland, gropes, grudge city, ernge). people who are more than one race are spread over the four.
- a `places` name in town.json that lands on a building and has the same name as something in `LANDMARKS` gets that built there: the nope mill, the big nacho, the big nut, the big ernge. the loop's two cable towers over the river are "the grudge bridge".
- `straight` in town.json is streets that shouldn't bend right before they hit a feeder. traffic slides sideways through a kink there.
- `tamales` in town.json is where the tamale truck parks, x, y and which way it faces.
- slumbertown (`lumberton`, so the old link still works) has the snoredome and the white water tower, both in `landmarks.js`. the any day now is open. the sign out front says coming soon.
- hilsbilee is past slumbertown, 300 m up 5th from the end of main street. it isn't on the loop. the real one's flat, so the overpass on the way in is "mount hilsbilee", elevation 22 feet, and that's the only hill they've got. it goes over the tracks. the old ice house is `ice ice maybe` in `landmarks.js`, the boxcars in the switchyard are `parked freight`, and they're in `buildings` in its town.json like anything else made by hand. nothing runs on those tracks, the trains are all in boomont.
- `up` on a hook is which of its points stay at bridge height, first and last, counting from 0. leave about 130 m on each end for the ramps. `rails` is extra track, one flat list of x and y for each piece. `towers` is water towers, same as the list in `tall.js`.

![hilsbilee](plans/hilsbilee.jpg)

`node tools/towncheck.js lumberton` goes there and back a few times and makes sure boomont comes out the way it went in, with nothing left over. about 4 minutes.

## how it drives

like a go kart, on purpose. LAT in drive() is how hard the tires hold in a turn, about 3.7 g, and gas or brakes don't take any of it away. raise it for tighter turns. the steering bites right away (the 24 on the v.av line), lifting off the gas slows you down (the 2.6), and the brakes (BR) stop you from 60 in about 13 m, a little more on grass or in the rain.

two things keep it from feeling like a boat, so don't undo them. the car turns around its back axle (`tail`), not its middle. and the body leans to the outside of the turn, two degrees or so. it used to lean into the turn, five degrees, like a speedboat. traffic in npc.js follows the same lean.

steering calms down as you speed up, your car only: full go kart under 30 mph, half as sharp by 80 (`calm`), and the wheel takes longer to wind up (`fast`). let go of the wheel while you're pointed nearly down the road and follow() straightens you out to match it. any real steering, a drift, or being off the road turns that off. leaning on another car gives you all your steering back for a bit (`v.rub`), so you can still run people off the road. it was tuned with a pretend driver who's a quarter to a third of a second late on everything: before, that one spent 15% of the time off the street at 50 to 70, now none.

on a slope the car rides on both axles (`axles` in game.js, the same idea in wheel.rs), and groundAt() in core.js picks the piece of road you're on over the end of the last one. get that wrong and an overpass turns into stairs, tires in the concrete. on a flat road nothing shakes the car on purpose, so if it bounces, look for something switching on and off every frame. curbs move the wheels and the body follows, see "curbs".

drifting is your car only (`v.drift`, 0 to 1). a tap of the handbrake, or a stomp on the brake while you're turning, kicks the back out. gas and steering keep it out for about a second after you let go (the 1.1), and holding the handbrake on the gas keeps it out as long as you want, around 40 degrees (the 1.05). hold the handbrake off the gas and after 0.45 s in a turn, 0.08 going straight, it quits drifting and stops you. a brake you keep holding is back to full after 0.25 s. what you lose sideways goes out the front, so a drift doesn't cost you speed. cops still slide the old way.

`v.knock` is seconds where the tires let go of the spin, for after a hard hit.

## running people off the road

everybody else's tires hold as well as yours until you touch them. a hit sets `v.slick`, seconds where that car's grip drops to about 0.6 g. your car never gets it. `bump` in game.js decides what happens:

- lean on their door and they keep sliding the way you pushed, and the driver yanks the wheel away from you (`jerk`).
- tap a back corner while they're doing over about 13 mph and the tail comes around. that's the pit.
- `k` is your weight against theirs. cars and pickups go easy, a bus or a box truck mostly doesn't care.

a slick car doesn't get its grip back till it's done sliding. then `shaken` puts it back in its lane if it's on the road and pointed the right way. if not, it brakes, sits a couple seconds and drives back slow. if there's a building in the way or the car's too beat up, the driver gets out and leaves it there. chasing cops spin the same way.

`node tools/shovecheck.js` shoves, taps and rear ends one of each on a straight street and says what broke. `--all` does every kind of car.

## popups

`web/pops.js`. on a phone nothing's allowed on you, your car or what you're riding, the road in front of you, a button, the clock or your money. it knows where all of those are on the screen, tries every spot, and takes the closest clear one. so a new button or a new phone size doesn't need its own rule.

- one at a time: whatever you just did, then a post, then the radio. a new instruction gets four seconds to itself first. on a job the instruction can share.
- they go away up to 1.7 times faster the faster you're going, except on a job. one that's too long for a short screen shows three lines, then the rest.
- tap one and it's gone. steering or looking around from on top of one still works.
- `HUD.toast` is for things you need to know. `HUD.chat` is for people talking and place names. chat never knocks out a toast. it says true if it got said, so anybody with more than one line waits for that instead of losing one (`HUD.cut` means a toast knocked it out early, so say it again). it's off with popups on "just what matters" in the pause menu. so are the posts, the radio captions (you still hear them) and people calling with jobs.
- a shop, hoops, the crowbar and a computer screen keep everything where it always was.

`node tools/popupcheck.js`, nine phone sizes, about three minutes. `node tools/popupcheck.js 393x660` for one.

## the missions

turn on "cops and missions" in the pause menu and the orange letters on the map are jobs. stop at one, or tap it on the map and jump there, and it asks: "start", or "do it again" if you've finished it (t, d-pad up, or tap it). nothing ever starts by itself. blow it and you get 25 seconds of "try again" (t, d-pad up, or tap it), and it stays in the pause menu after that. get past a checkpoint and it says "pick it back up" and puts you there instead, in the car with your stuff loaded. "start over" in the pause menu, while you're on one, goes from the top. checkpoints don't survive closing the game.

they're in the `DEFS` list in missions.js. each one is a start (`at`) and a list of steps, and `getIn`, `goTo`, `grab` and `putIn` make most of the steps.

- **the line under the name:** `story` if it really happened, and it says "true story" in front of it. `tale` if we made it up.
- **places:** never type in a spot and hope. `street`, `tail`, `house`, `flats` and `poi` find real ones, `road` puts it on the street, and cars and things slide over by themselves if there's a building in the way.
- **on foot:** a mission doesn't need a `m.vital`. without one, checkpoints put you back on foot where you were standing. past due does that till you take the president's car.
- **clocks:** `drivetime(from, to, speed)` is how long the real route takes. add slack to that.
- **checkpoints:** wrap a step in `save(...)`. coming back runs the mission's setup again, then moves `m.vital`, reloads it, and restores every number on `m`. so keep the mission's numbers on `m`, not in a `let`, and don't pick random places in the setup. the second argument goes easy on the numbers, so nobody comes back with 2 seconds on the clock. the third is for the button, `["the vet run", "gator's already loaded"]` says "try the vet run again. gator's already loaded".
- **clocks:** count down with `tock(m, dt, v)`. it holds `m.t` still while `TRAINS.stuck` says a train's got `v` stopped: arms down, sitting still, facing it, within 45 m, and the gps line goes over it. it never adds time.
- **hints:** a step can have a `hint()`, one line on what to do right now. it beats "get in the" whatever's parked there. `grab` and `putIn` come with one.
- **things that hop in the truck:** give an item `fly = { t: 0, x, y, z, into: v }` and it lands in the next slot in the bed, even if the truck's moving. `gone: 1` and it disappears at the other end. set `m.draw` for anything a mission has to light up every frame. not my barrels uses all of it.
- **talking to people:** clean getaway does it. `env.cine` is the camera, `p.chat = 1` makes somebody talk with their hands, and the lines are plain messages on a clock. keep it under 15 seconds, nobody drives to boomont to read.
- **what it says on screen:** on a phone the clock and the meter share a line up top, and the radio, the job and little messages stack under them. the radio is one line at a time there, like subtitles, in step with the recording (`oneLine` in hud.js). a computer gets the whole call at once. a job over 45 letters goes away after ten seconds of driving (`objFade` in hud.js). stop, or open the menu, and it's back.
- **cops:** `S.cap` is the most stars you can get, `S.copK` how many show up, `S.slip` how long it takes to get busted in a car, `armorK` how much the car can take. 2 stars is a chase you can win. 3 is guns and roadblocks. `S.lockHeat` means they always know where you are and never get tired of it. under 3 they come up behind you, not head on. `cleanup` puts it all back.

`node tools/missioncheck.js` has a robot play all sixteen start to finish in a couple of minutes. `--with pad,keys,touch,behind,chase` tries every kind of control. touch is from straight down, chase is a controller from behind the car and behind is a thumb on the screen from behind the car, which is how it mostly gets played, so run that one, `--seeds 1,2,3` rolls different traffic, `--talk` prints what it was told to do. `--flop` blows it on purpose after every checkpoint and picks it back up. it's an ok driver, not a good one, so losing one now and then is normal. never winning isn't. setup is the same as the budget check.

### it ain't that deep

college's under water under mlk and people keep driving in anyway. you've got the big truck with a chain on it. nose up to one, back it up the hill, get the next one. five of them, and the last one's the first guy again. the joke's on the driver, and everybody always gets out.

- `run(m)` is in missions.js. the drivers are `DIP.drive` and `DIP.step`: go, stuck, tow, dry, home. they steer around you, and if you're parked in the hole in the barricade they make their own.
- `m.w` is the water. it's about four and a half minutes till it's over their roofs, and every one you pull out buys you a little.
- too deep for the truck for five seconds and you lose too.
- a stuck car backs up toward the street when the water comes up, so you can always reach it.

### beeline

the one out past town. a truck full of hives tipped over in grudge city, you pick up the four that fell off and take them the long way around 409 to a beekeeper in slumbertown with two million bees behind you. `run(m)` is in missions.js, the swarm is `web/bees.js`: about 240 bees strung out along where you just drove, closer the madder they get. picture: `plans/beeline.jpg`.

- it says 55. the bees really start catching you a little under that (`LOOP`, meters a second), and a lot slower on ramps and in town. `m.need` is how fast you've got to go right now, `m.sting` is the meter. slower than that and it fills, faster and it drains quick.
- traffic's thinned way down for it (`thin`). with normal traffic two trucks side by side at 40 is a loss and there's nothing you can do about it.
- the robot follows the orange line on this one instead of the middle of the route, since the loop's got a lot of road work in the way.
- there's one cop. he doesn't last.

### getting called, and winning

`web/nudge.js` pushes you at the jobs one at a time, in the order they're in `DEFS`. drive around for 45 seconds and somebody calls (16 if you've never played, right after the saucer leaves): a line on the screen and a "take the job" button that turns on cops and missions if they're off and puts you right on it. t and d-pad up work too. you have to be stopped to take it. while you're rolling the button's only a sign, and on a phone a thumb goes right through it. parked, it stays out of the steering side (`walls` in pops.js). same for "try again" and "start". `node tools/startcheck.js` taps all of it on four phone sizes, about a minute. say yes while you're rolling and it stays on the line till you stop. swimming counts as stopped (`MISSIONS.rolling`). miss it and there's a small "missed call" for a minute and a half. tap that, or hit t or d-pad up any time after, and it rings again. it never starts the job by itself. nobody answers and it waits 3 minutes, then 6, then 9, up to 10. finish one and the next one calls right away. a job with `ride` on it starts you behind the wheel when you take the call. `curbSpot` gets told where you're headed, so the car's on the right side of the street for it. a call never puts a gps line on the road, that's only for places you picked on the map. blow the same one three times and somebody else calls first. it's in the pause menu too, "next job".

- who's calling is `call` on the mission. every new one needs it.
- do them all and you win: `win()` puts you back in the lot where you started with a crowd and fireworks. `SAVE.won` is how many missions there were when you won, so adding a mission means there's one more to do and then you win again. what you already won stays won. "watch the ending again" is in the pause menu from the first win on.
- `hooks.won` runs when the win screen closes. push a function on it to add something after. it gets true the first time and false on a rewatch.
- the crowd is everybody in the crew plus random townspeople. picture: `plans/you-win.jpg`.

`node tools/nudgecheck.js` starts as somebody new, takes every job and checks the ending. about two minutes. `--past` only checks that finished jobs stay finished. `--gator` is the first job step by step: every prompt, the pets, the clock at a train and the try again button, in 15 seconds. the missions themselves are skipped, missioncheck plays those.

## what's solid and what breaks

buildings, overpasses, their pillars, the columns for the new interchange and the port cranes stay put. everything else comes down if you hit it: trees, poles, signs, signals, fences, trailers, the fortress wall, the derrick. power lines drop with their pole. go too slow to snap something and you lean on it till it gives. it all comes back when you reload.

it's in bump.js. everything is a box that can be turned, and cars check their whole box against it. `KEEP` is how much speed you keep after breaking a thing, `hard` is how fast you have to be going, in meters a second.

- new prop kind: give it a size in `DIM` and it's solid and breakable.
- new thing in a hand made place: draw it inside `loose(kind, x, y, angle, half width, half length, height, draw, options)` and it falls over in one piece.
- something that never moves: `solid(x, y, half width, half length, angle, bottom, top)`. save that for buildings.

the yellow posts down the middle of the wide roads are `sticks` in world.js. any two way road 13 m or wider gets them (not mlk), in rows running back from the corners, `STICK` says how many. on a road with a turn lane they stand between it and the cars coming at you. about one in five is already flat or gone when you get there. they cost you 1% of your speed each and never hurt the car. some snap off and fly, some stay bolted down and lie flat. traffic that cuts a corner too close takes them out too.

people walk around cars and things, and each other. in npc.js: everybody has their own spot on the walk (`lane`) and keeps to their right, `lookOut` picks a side to pass on or slows them down, and `apart` runs last and eases out anybody who's still inside somebody. it only moves people who are on their way somewhere (`walk`, or going to or from a store). anybody standing somewhere on purpose stays put, so put those at least half a meter apart. nobody heads for a store they can't walk straight to (`clearWalk`), and anybody who's stuck against something for a few seconds turns around or gives up on the store. `node tools/peoplecheck.js` watches the busy corners, about a minute.

traffic won't take a step that puts it inside another car. after a while jammed traffic gets let through other traffic so the road doesn't lock up, so you'll still catch one now and then. never through your car. if you're wedged and holding the gas, the game sets you down next to whatever you're stuck in.

### the rust part

there's one rust file in the game, `web/logic.wasm`, built from `rust/logic`. it does three jobs.

driving. all of it: every car in traffic, start to finish (see "how traffic drives"). there's no javascript copy, so the game needs the file, and it comes down with everything else before the title screen.

delivery trucks: where they stop, what the driver does and where the box goes (`drop.rs`, see "delivery trucks pull over"). no javascript copy of that either.

who's near who. cars and people ask that thousands of times a frame, and most of the time the answer's nobody (`near.rs`). here rust mostly doesn't decide anything. it says nobody's there and the javascript skips the work, or it says somebody might be and the same javascript as always runs. the one thing it does all by itself is `shove`, the middle of `around` in bump.js: pushing somebody out of the cars, walls and people they're in.

- every car and person gets a number (`NEAR.number`), and rust keeps what it knows about them under it. `body` and `ride` in near.js are the lists both sides read and write, and they have to match `Body` in near.rs and `Ride` in drive.rs, in the same order. need something new off a car, add it to both.
- `NEAR.moved` tells rust where somebody is, `NEAR.back` brings it back after rust drove them. anything that moves a car or a person inside `step` in npc.js has to call `quick.moved` after.
- what rust can't do itself it asks for: walls, trains, lights, horns. that's `calls` in traffic.js.
- sin, cos and the rest come from the browser and `hypot` copies chrome's, so the numbers come out the same as javascript to the last digit. that's how the driving got moved over: old and new side by side with the same dice, millions of steps, and every car had to be in the same spot.
- if you change how far something looks (`company`, `around` and `hold` in bump.js, `apart` and `lookOut` in npc.js), what counts as touching, or how people get pushed, change it in `near.rs` too. too far is only slow. too short and somebody walks through somebody.
- `node tools/nearcheck.js` checks every one of those answers against the slow way in two jams, then plays 15 seconds with them and without, and both have to come out the same. about a minute. for the driving it's trafficcheck, blockcheck, workcheck and traincheck.
- `tools/logic.sh` builds it, a few seconds. you only need rust if you changed the rust, the built file's in here. send both.

## cars coming apart

`web/wreck.js`. bumpers, hood, trunk and front doors come off when you hit something hard enough, and wheels go too when a car blows up. pieces bounce, slide, and get kicked down the road if somebody drives into them. a car stays stripped until it's fixed (paint shop, or "bring it here" for the rat rod).

`cut` splits every car by its shape when it loads and gives each corner a `zone` number, so a new car in carkinds.js gets this without any work (a car can also say it itself, see the rat rod). each piece is a box, and paint that crosses the edge of the box gets sliced there so the hole has straight edges. a loose piece is the same model drawn again with everything but that zone folded away, so there are no new models. `hit` is how hard is hard enough. 48 pieces at most (`MOST`), oldest goes first.

`v.bent` is how hard the front, back, left and right got hit, 0 to 1. `pack` squeezes that and the missing pieces into one number, and `crush` in shaders.js bends the metal: ends get shorter, lids fold up, doors cave in. it only goes by where a point is, never which way it faces, so trim stays on the body. folds and scraped paint are shading. the engine, the trunk, the seat and the radiator behind the bumper are drawn in the shader too (`under`), so they cost no triangles. picture: plans/car-damage.jpg.

crashes take health off (`hurtCar`), but `dent` in game.js lets little ones go for free, and stuff that breaks barely counts. with cops and missions off your own car never drops under 30%.

## signs and landmarks

HELL's front is the east side, where the lot is. the map puts the nearest road behind it, so `HELL` in landmarks.js picks its own walls instead of asking `frontOf`. two ways in: the mouth with the horns, and one under the long sign. `b.ways` on a building says which walls people can walk in and how far out they head for first, so nobody goes through the glass or sara. the gas station and slumbertown's still get the small front.

there's a second one on the corner of college dropout and 11th hour, same as real life. `python3 tools/hell2.py` puts the building, the lot and the driveway on map.json, after everything else, then ties.py and squeeze.py. there's only room for it between the tracks and the street, so it's smaller than the real one, and there's no gas or car wash. it's the same `HELL` in landmarks.js with the front on the south side (`two`).

everybody who goes through those doors catches fire, `web/burst.js`. it goes by the store's name, which npc.js puts on the door (`d[4]`), so slumbertown's does it too. it's only for looks, they don't get hurt and it's not a crime. somebody comes back out every few seconds so you see it both ways. `node tools/burstcheck.js` after touching it.

poleSigns() in world.js stands a tall two sided sign on the street in front of every named place, and sign() puts one flat on the walls as well as the old one on the roof (that one is for the straight down view). anything in SPOTS.LOOK (places.js) counts as a landmark: bigger sign, its own colors, and a label on the big map and the radar. the map label's jump lands you on the street its tall sign is on, a little short of it. to add a landmark, give it a LOOK. never add a home.

HELL is the one name that isn't type. its two Ls sit one on top of the other, and `TEX.hell` at the bottom of textures.js draws it for the wall sign, the tall sign and the map label. a longer name that starts with HELL, like the car wash, gets the same thing from `TEX.name`. anywhere new that shows a business name should draw it with that.

## flags, water towers and the other stuff you see driving around

![flags and water towers](plans/flags.jpg)

ryan drove around town with the camera on and called out what was missing. it's two files.

`web/flags.js` is everything flat with a picture on it. it's all one small sheet (`CELL` says where each picture is, `ART` draws it) and one material, so a block full of flags is one draw call.

- nobody places the regular ones. police, schools, banks, gas stations and so on get poles out front, about one house in seven flies one off the porch, and a few houses are for sale by ream ass realty. `layout` works that out once, and stays away from the houses somebody built by hand.
- `GIANT` is the two huge ones, `BOARDS` is the billboards, `DEAL` is the pennants at the car lots. those are by hand.
- every car dealership is dogass. one company bought all of them. anything with the kind `shop:car` in map.json gets the name by itself, `tools/dogass.py` put two of the three there. the tall signs are `DOGASS`, by hand too. that name's cut out of the picture of all the wall signs (`named` in world.js), because the picture for tall signs is full.
- the waving is `o.flag` in shaders.js. a corner that moves has 2 plus how many meters it swings for its red and how late it is for its green, so nothing gets worked out in javascript.

`web/tall.js` is the water towers. `TOWERS` is where: x, y, what kind (`legs`, `ball` or `tin`), which way the name faces, and which picture in `CELL` is painted on it if it isn't boomont's. a town gets its own by having the same kind of list called `towers` on its map. far.js draws a cheap one from the same rings, so you can see it from across town. hit a leg hard enough and the whole thing comes down.

`RAMPS` in there is the columns for the new interchange, by i-10 and the eastex. three of them have a road on top. they're solid, and they're not getting finished.

## street names and mlk

the names are in the STREET list at the bottom of web/names.js. real name on the left without the north, south, street or drive, ours on the right. anything not in the list keeps its real name. web/streets.js puts them on the hud, the big map, monica's calls and the green signs on the corners. missions still match roads by their real names, so changing a joke can't break one.

every name is drawn once on one sheet (`sheet()`), as wide as it needs to be, and the console says so if they ever stop fitting. there are three kinds of sign and you never see them all at once. from down low it's a real sized one on a post at the corner (`plate`), and a big one on top of the signal arm with the name of the street you're about to cross (`arms`. `poles` right above it says where every stoplight stands, and render3d.js puts them up from the same list). looking down, an upright sign is just a line, so those hide and a flat one lies along each street instead, always reading left to right (`label`). `see()` swaps them. `plans/street-signs-before-after.jpg` is the difference. a sign over a light has no collision of its own, it falls with the pole (`hang` in world.js). stop and speed limit signs get their words from `letters()` in models.js.

mlk keeps its real name and gets the good stuff: median with palms and azaleas where it's wide enough, live oaks, globe lamps ("finelamp"), fresh blacktop, brick in the walks, no poles, litter or cones. that's `r.nice` and `r.med` on the road, and the rest of web/streets.js.

## gas stations

the roof over the pumps is a building on the real map (type 6). `sortOut` in web/builds.js finds the ones at a gas station and `canopy` builds them open, with pumps. cars drive under them and only the pumps are solid (`c.pumps`). a brand's colors are in PAINT in web/places.js: background, letters, trim, stripe on the canopy.

folsom ("foul drive") is on the map only so there's a corner of foul and odor. it's in LATE in tools/layout.py, which runs after all the loose ends are tied up so it can't move anything else. famous corners (FAMOUS in web/streets.js) get two big signs with both names turned at the driver. rerunning shrink.py can shuffle which bits of freeway count as a bridge, so keep the old freeway roads when only streets changed.

## who you are

![who are you](plans/pick.jpg)

`web/pick.js`. the first time you hit start it asks. it's written for somebody who's never heard of any of these people: it says pick somebody to play as, says who's real and who's made up (`tag` in pick.js, new crew get theirs by themselves), and says you can switch later. keep new lines so they work on a stranger. everybody you can be is lined up in the lot by the start, and the one you're on walks out to you. after that start just starts, and it's behind a button on the title and "playing as" in the pause menu. arrows, a swipe, the names along the bottom, tapping somebody in the picture, or a controller all work.

the crew comes out of `web/crew/list.json`, so somebody new shows up in the line by themselves. the regulars are `TOWN` in pick.js: a body from people.json, a name, a line, and what color everything is. or a `look` instead, spelled out with the names on the make page, and that's somebody with a different face and hair on one of those bodies (no new files). ryan's in the middle, sara's on his left on the screen, and everybody else gets shuffled every time it opens (`deal`). your friends see who you picked (net.js sends the name, or the sixteen letters for a `look`). keep the lineup and the crowd (`ODDS` in people.js) looking like beaumont, which is about half black and under a third white. same goes for any list of bodies you write for a crowd, a band or a mission. the road crews are one body in different skin (`TONE` in works.js). `SAVE.picked` is 2 once you've been asked. until then start always asks, and it starts on ryan (`START`), whatever the save says and however you got there (an update, a friend's link). a 1 is from the first night, when a double tap could pick for you, so those get asked again.

the lot is the real map with the cars moved out of the way. `open` puts everybody and everything nearby in a drawer and `close` puts it back, so nothing about your drive changes. `MAIN.play()` skips the question, which is what the checks use. `node tools/pickcheck.js` goes through all of it.

## the sounds

`web/sounds/` is the recordings, `web/sounds/radio/` is the songs, and `web/audio.js` plays them. who made each one is in CREDITS.md, and every one has to be cc0, public domain or cc by, because anybody can play this and the repo's public.

- **loading.** about 1.2 mb, after you press start, so the title doesn't wait on it. until one's here you get the made up version from before, and if it never shows up you keep that. `hit` plays a one shot and says false if it hasn't got it, which is when the old one gets made.
- **adding one.** put the original in a folder, add a line to `LIST` in `tools/sounds/make.py`, run `python3 tools/sounds/make.py thatfolder name`, then `hit(o, t, "name", volume)` in audio.js. the originals aren't in the repo.
- **how loud.** `make.py` gets every one shot to sound equally loud first, so the numbers in audio.js are the only thing that decides. `LEVEL` is the mix: for each sound, how loud, how much it matters, and how hard it shoves the rest down. that's what makes it move. `din` is how loud it is around you, `bang` is the last big thing that went off, `calm` is how long you've been cruising. little stuff is louder when `din` is low and gets lost when it's high. a `bang` ducks the motor, the weather and the radio for about a second. the same thing over and over gets quieter. add a new sound to `LEVEL` or it plays at 1 and doesn't move.
- **loops** have a little extra on both ends and `list.json` says where the real start and end are. without that you hear a click every time an mp3 goes around.
- **engines** are their own thing, see "engines" right below.
- **the radio** plays off one audio tag, because a whole song unpacked is 60 mb of memory. a station remembers where it was. if two songs in a row won't load, that station goes back to the music the game makes up.
- **local bands** get their own station, the carport 88.1. see "local bands" right below.

## local bands

the carport 88.1 plays real bands from around here. **no song ever goes in this repo.** they sit in a cloudflare bucket (`boomont-songs`), the game streams them from there, and a new one doesn't need an update.

- **putting one on.** people send ryan a file. he opens `play.boomont.com/songs` (`web/songs.html`), picks it, types the title and who it's by, and it's on. same key as his page for people. taking one off is on there too. there's no way for anybody else to send one in.
- **what he can pick.** mp3, wav, whatever the browser opens, up to 15 minutes. `web/songs-mp3.js` turns it into a 128k mp3 about as loud as the rest of the radio, and leaves out anything written in the file, like names and emails.
- **on stage.** the bands at the tornado and on crockpot street play the same songs (`web/gigs.js`), every song once before one comes around again. the band's name comes up when they start. the people on stage are made up, and the made up bands' jokes stay out of it. it counts as a listen if you're within 100 meters. the guy at badisons only knows his four songs.
- **the server** is `server/songs.js`. the list is just what's in the bucket.
- **in the game.** `locals` in audio.js finds out what's on after you press start. nobody on it and the station's not on the dial. the name comes up when a song plays. the car plays the real stream, see "the station" below.
- **before one goes on,** everybody who wrote it or played on it says yes in writing, plus the label if there is one. no covers. they're saying yes to it playing in a free game, streaming online at boomont.com/carport, and being in videos of the game. has to come from them, straight to ryan. if one of the writers is with sesac or gmr, leave it off till that's sorted out, those two usually own that right themselves. it's on the internet, so somebody could save a copy.
- the songs belong to whoever made them, not this repo's license. take one off and it's off the radio in a couple minutes. a browser that already played it can hang on to it for a day.

to try it: `node tools/radiocheck.js`, under a minute. it uses a pretend bucket, so nothing real gets touched.

### the station

the carport's real internet radio. it's one address that never ends, **https://radio.boomont.com/carport.mp3**, and any radio app can play it. the car in the game plays that same stream, and so does `boomont.com/carport`, which is just for when the game's closed.

- **the stream** is `radio/radio.js`, its own cloudflare worker called `boomont-radio`. it's apart from the game because every update restarts a worker, and that would cut everybody off. cloudflare only builds it when something in `radio/` or `server/songs.js` changes.
- **what's on** comes off a clock. `rota` in `server/songs.js` works out the song and how far into it we are from the time and what's in the bucket, a different order every time through. so the stream only runs while somebody's listening, and the next person still lands where it would've been. `/song/now` on the game's server gives the same answer.
- **darlene's the dj.** she's made up, it's her carport. what she says before a song is its own little mp3 next to the song in the bucket (`dj-` and the song's id), and it's part of that song's turn on the clock (`talk` in `rota`), so radio apps, the page and the car all hear her. the stages don't. a song without one just plays.
- **giving her something to say:** a new song gets a plain hello by itself (`new.mp3`), no names in it. her recordings are in `web/voices/darlene`, one a song, named for the song's id, and `lines.json` has the words. to do a better one for a song: record it, put both in there, and once that's live hit "put her on" under it on play.boomont.com/songs. her voice is ruthie jo from the elevenlabs library (`MgqVq3OCTPeVHCEDr4HU`, v4, `[excited]` in front), ryan's pick. they have to be 128k, 44.1, no tags on the front: `ffmpeg -i in.mp3 -af loudnorm=I=-16:TP=-1.5 -ac 2 -ar 44100 -b:a 128k -map_metadata -1 -id3v2_version 0 -write_xing 0 out.mp3`. ryan's rule: no jokes about the music. any joke's about her carport, before the song.
- **it's 128k mp3, all the way through,** songs cut up into pieces and sent out at the speed you hear them, with a hair of silence between. you get 6 seconds up front so it starts right away, so you're about 6 behind the clock. radio apps that ask for it get the band and the song (`StreamTitle`).
- **the game and the page** use `web/air.js`. a stream can't tell a web page what song it's on, so the names come off `/song/now`. if the stream dies or won't play, it goes to the song files at the same spot until you turn it off and on, and tries the stream again after a couple minutes. same if it's playing and nothing's coming out, because some iphones might not run a live stream through the game's mixer.
- **the name stays on the screen** the whole time a song's playing, on all the music stations: `SFX.song` in audio.js says what's on, `song` in hud.js shows it (`#song`). on a phone it's under the street name, and whatever's below that scoots down by `--song`. until it knows the song it says the station.
- putting a song on or taking one off moves everybody to a new spot, after the song they're on.
- how long a song is comes from its size, because songs.html makes them all 128k.
- listens from the game and the page get counted, same rules (see "counting"). radio apps don't, we can't tell who's really listening.
- 500 people at once, then it says it's full and the game and the page go to the song files. that's `MOST`.

to try it: `node tools/stationcheck.js`, under two minutes. it listens the way a radio app does, puts the page and a car on it, then kills it. by hand: `npx wrangler dev -c radio/wrangler.jsonc --port 8798 --local`.

## local art

murals, billboards and painted traffic boxes by people from around here, like the real ones. same deal as the songs: **none of it goes in this repo.** it's in its own cloudflare bucket (`boomont-art`), and new art doesn't need an update.

- **putting it up.** people send ryan a picture. he opens `play.boomont.com/localart` (`web/localart.html`, same key as the songs page), picks it, picks where it goes, types what it's called and who made it. it shows him how it'll fit. the browser makes the picture smaller, and anything written in the file, like where it was taken, gets left out. taking it down is on there too.
- **where it can go** is `web/artspots.js`: six billboards, both sides, 17 walls and 23 boxes. two things on one spot take turns, a day each. a wall on the list stays plain, no windows, doors or lights, even with nothing on it, and no trees grow in front of it. to add a wall: the middle of one side of a store, and which way it faces. never mlk, never a house.
- **painted on the brick.** the jelly rooms front (`JELLY` in `web/localart.js`) fills the wall edge to edge and mixes the picture with the brick under it, so the joints show through. `paint` does it, once, when the picture loads. it draws with the brick's own shader. the other walls still get the picture stuck on flat.
- **the boxes** run the traffic lights. there's one at just about every light, `layout` in `web/localart.js` finds the corner with room. they fall over like everything else.
- **what it costs.** with nothing up, one short list. a picture loads when you're close and gets thrown out when you leave, a phone gets a smaller one, and there's never more than a few at once (`FAR`, `MOST`). it's its own piece stuck on over what's there, so the billboards keep their ads underneath. if the thing it's on gets knocked down it goes with it.
- **the server** is `server/art.js`. the list is just what's in the bucket.
- **before any of it goes up,** whoever made it says yes in writing, to it being in a free game and in videos of the game. their own work only. no real business names or logos, and no real people who didn't say yes.
- it belongs to whoever made it, not this repo's license.

to try it: `node tools/localartcheck.js`, about a minute. pretend bucket again.

## engines

every car's got its own, or close to it: 25 engines for 39 things you can drive. they're not recordings of real cars. they come out of [firing-order](https://github.com/Meenic/firing-order), a program that fakes a whole engine, cylinders and pipes and all. we run that at home and record it. running it live would eat a phone.

- **what's recorded.** for each one: holding steady at ten speeds (five on the gas, five barely on it), one pull from idle to the redline, one coast back down, the pops when you let off, if it pops, and turning the key. one mp3 each in `web/sounds/motors/`, and `motors.json` says what's where. around 200 kb, and it only gets downloaded when you walk up to something that has it.
- **playing it.** `web/motors.js`. speeding up plays the pull, slowing down plays the coast, cruising plays the steady ones. if the car's quicker or slower than the recording, a second copy takes over from the right spot. everything's kept at the same point in the engine's cycle, that's what `turn` is, so none of that clicks or goes hollow.
- **shifting** is `Box` in there. the gears are the game's own (`GR` in game.js). going up, the gas comes off, the revs fall and it pulls again. going down, it gets a blip. how long a shift takes is the third number in `UNDER`. it's only the sound, nothing drives different. the last gear is really long, so to your ears it's three. 0 is no shifting, for golf carts, scooters, minibikes and excavators.
- **starting up.** get in a car nobody was in and it cranks and catches (`start`, `go`). the ones on the `ROAR` list in engines.cpp get a stab of gas right when they catch. take one off somebody and it's already running. `cold` in game.js decides which. get on the gas and it quits showing off and goes.
- **which engine's in what** is `UNDER`: engine, how much faster or slower than recorded, how long a shift takes. a new car needs a line in there or it gets the sedan's.
- **changing one, or adding one.** `MAKES` in `tools/sounds/engines.cpp` is what's under each hood. clone firing-order somewhere, then `python3 tools/sounds/engines.py thatfolder rat` (no name does all of them, about a minute).
- **checking.** `node tools/motorcheck.js` drives every one through a stop light and says if anything's off pitch, cuts out, or doesn't load. `--wav folder` saves it so you can listen.

## the crew, maloo and moon

`web/crew.js` and `web/crew/`. ryan, sara, jessica, mary, monica, hunter, traci, aaron, adam, madi, louis and daryl each have one spot in town and never show up in a crowd. leave `at` out and somebody's only there to play as, like spade. `"town": 1` is the other way around: they stand around town and nobody can play as them. `web/crew/list.json` is who's in and where: a name, and either a spot from `SPOTS.AT` or map meters. (`"chair"` is sara's and `"shack"` is aaron's.) nobody goes in that file until they've said yes themselves. adam, madi, louis and daryl made their own characters and let ryan use them. who owns what is in CREDITS.md. "playing as" in the pause menu picks who you play as (`SAVE.me`), and whoever you are isn't standing around town. "say" is the line under their name when you pick.

maloo (the dog) and moon (the cat) follow you on foot and ride along when you drive. with no car in reach, the get in button gets you on the closest one: e, y on a pad, "get in" on touch. **nothing on screen says so, on purpose.** it's an easter egg, so no prompt and no line in the pause menu. a car or something you're supposed to pick up for a job wins if a pet's standing there too. radio swaps to the other one, horn makes them talk, shift or the right trigger gallops. sizes and leg lengths are in `KIND`. nothing can hurt them.

how they move is `gait` in crew.js, all worked out, no clips. each paw gets a spot on the ground, stays on it while the body goes over, and the leg bends to fit. they walk, trot or run depending on how fast that is for their size, so little maloo keeping up with you is running at a speed big maloo walks. the back folds and stretches at a run and they lean into turns. the flat out run is copied off a video of the real maloo. he also farts every minute or so (`fart` in crew.js, the sound's in audio.js) and people behind him leave. whoever's riding is `ride` in people.js: legs around the ribs, hands on the neck, and the back bends till the hands get there. the pets' bones and what skin goes with which are in `tools/crew/pets.mjs`. the top joint of each leg sits way up in the body like on a real one, so the shoulder and the hip move too. change something in there, run `node tools/crew/pets.mjs` and it redoes the models already in the game. `tools/crew/collar.py` makes maloo's collar orange, run it after pack.mjs. louis can't reach, he just stands there. run `node tools/petcheck.js` after touching any of it.

they're all loaded for the lineup. once you're driving, anybody more than about 260 m off gets put away and comes back when you're close (`FOLK.lend`, same as the made up locals), so one more friend doesn't cost a phone anything. ryan stays, because his clothes change.

jessica and mary are sara's model with different hair, clothes and shape. `python3 tools/crew/kin.py` makes both, and `LOOK` at the top is what's different. redo sara and run it again. spade is `python3 tools/crew/spade.py`, built out of the old "tee", `web/crew/oldtee.json`. his look's made up, and there's no tag under his name on the pick screen on purpose. spade gets turned away at the bars, the tattoo shops and the crowbar club mission (`CREW.no`). anything new like that should ask it too. run `node tools/crewcheck.js` after touching any of this.

louis, daryl, adam and madi came with their pictures cut into a thousand little pieces, and thinning those out cracks the face. `tools/crew/rebake.py` goes in between pull.js and pack.mjs for them: it glues the model back together, thins that, cuts it into bigger pieces and paints a new picture off the full size one, with extra room for the face. it keeps the bones they've got in the game. same number of triangles, same size picture. if anybody else looks shattered up close, it's this.

after somebody new goes in, run two more on what's in `web/`, in this order. `python3 tools/crew/seams.py web name ...` cleans up specks and thin lines on clothes (a triangle that ended up on the wrong piece of the picture gets one plain spot instead). `python3 tools/crew/seams.py web name ... --far` does the same for just the far away version, for everybody else. `python3 tools/crew/eyes.py web name` paints eyes on anybody meshy gave smudges to, numbers for each face are at the top. only once each: they change the files that are there, so to redo somebody put their old files back first. people's pictures also get read with `centroid` in people.js, so the edge of a skinny triangle can't grab color from the piece next door. `python3 tools/crew/dyed.py web name` is for anybody whose shirt gets dyed, it finds the slivers along the seams that stay white. run it once on a fresh body, a second run keeps nibbling at the edges. `python3 tools/crew/hems.py web name` is for jagged shirt colored bits hanging under a meshy shirt, look at it after, it can take a bite out of the hem (it does on dad and jeans, so they skip it). `python3 tools/crew/press.py web name` irons the folds that are painted into the older bodies' clothes, once each. `python3 tools/crew/tuck.py web "name:0>2"` pushes a leg back in when it comes through the pants. `python3 tools/crew/fringe.py web name` is for the older bodies, it fills in the black where their hair used to be see through.

monica's the dispatcher on the radio, out of meshy. pull.js with `SIZE=2048`, locals.py, pack.mjs, with near 8000, far 2000, face 2, uv 8 in odd.json. meshy can't spell, so "Christmas" gets painted on the sweatshirt by `PRINT` in locals.py, straight on from the front. the rig has extra bones halfway down the arms and legs (`Bone_027` and friends), and `skin` in odd.json says which of ours each one goes with. miss one and that piece of arm sticks to the ribs.

hunter and traci are out of meshy too, same steps and same numbers as monica, plus `tall` in odd.json: 1.85 for hunter with the hat on, 1.575 for traci, who's 5'2. the shirts are `PRINT` again, in color this time. traci's only in town, that's the `"town": 1`. names in `SOFT` in locals.py get less shading painted on the face, and their picture gets cleaned up off the full size one so there's no dark streaks.

aaron's the same again: `tall` is 1.8 with the hat, and `skin` is `Bone_025` and `Bone_023` for his forearms, `Bone_018` and `Bone_021` for his shins. he's in `SUN` in locals.py, which takes the face down a notch so it doesn't go white in the sun, and brings his eyes out. his arms are too short to cross over that jacket, so `build` in people.js gives him hands on hips. it works that out for anybody new. look at them in all four poses, from the front and the side.

everybody gets some light bounced back up off the ground in the daytime (`o.folk` in shaders.js). take it out and the whole town has a beard at noon. it's off at night, faces were fine there.

sara's purse is `web/purse.js`. `OWN` says who carries one. punch swings it, slower than a fist, and it gets everybody in front of you. after dark it throws spots of light on the ground. `CHAIR` is where she sits at HELL, `raise` builds the chair and the backup purses, and `lounge` is how she sits. when nobody's playing as her she gets up and hits whoever walks by, and you if you hang around too long. that's `web/swat.js`, how far she'll go and what she says are at the top. run `node tools/pursecheck.js` after touching any of it.

they all load after the game's up, about 7.8 mb, through `FOLK.add` in people.js. to add one or change one, `tools/crew/`: `pull.js` opens the glb in a browser and writes plain numbers and one picture, `pack.mjs` puts people on the same 24 bones as everybody else (so they get the same moves), gives the pets bones of their own, and thins it all out. it takes meshy's old bone names and the newer mixamo ones.

ryan's clothes change in the pause menu: shirt, what's on it, shorts. it's `web/wear.js`, and friends see it. `DYE` and `SHORTS` are the colors, `PRINT` is the designs, one function each that draws on a 512 square, and it goes big on the back and small on the front. anybody with `"wear": 1` in their json gets it, plus a second picture, `<name>-wear.webp`, that says which spots are shirt, print or shorts (`tools/crew/ink.py` makes it). the clothes in the real picture have to be white or light gray or the colors come out muddy. pick is saved in `SAVE.fit`. picture: `plans/ryan.jpg`.

`ink.py` paints his tattoos on too. `tools/crew/ryan/ryan.json` says where each one goes: which two joints, how far down, how far around, how big. the ponytail is `tools/crew/ponytail.py`, and it swings (`tail` in people.js). it borrows the bone for the left fingers, so his left hand doesn't curl. to rebuild him it's pull.js, ponytail.py, pack.mjs, ink.py, in that order. `palms` in odd.json turns somebody's hands in if they were modeled with them facing ahead, he's 1.2.

## the cats

30 of them, all in `web/cats.js`: 4 in the skeleton yard, 20 at big mama's, 6 at methica's lab. picture: `plans/cats.jpg`. moon isn't one of them, moon stays one of a kind.

they sleep, loaf, wash, wander off, climb on things and get out of the rain. cars scare them and nothing can hurt them. stand still on foot and the friendly ones come over. they only exist when you're within about 150 meters, and every player's game runs its own, so a friend sees the same cats in different spots.

`HOMES` is who lives where. add a coat to a house's `coats` and there's one more cat. `spots` are the places they'll sit, in meters from the middle of the house, and a house needs more spots than cats. `COATS` is what they look like: two colors, a pattern, how much white, and the eyes. there's no model file, the shape is grown from `SHAPES` the first time you get close, and `POSE` is every way they can sit.

run `node tools/catcheck.js` after touching them.

## the cows

five of them, in the pen out front of NotOK: a longhorn, a brahman, a hereford, a holstein and a calf. all in `web/cows.js`. picture: `plans/cows.jpg`. they eat, drink, lie down and look at you. every ear tag says 409.

the pen, the hay and the water tank are in `homes.js` (`PEN`, `HAY`, `TANK`). every panel comes down by itself, and once there's a hole they find it. hit one and it falls over, gets back up and moos about it. nothing can hurt them. every player's game runs its own.

`HERD` is who's in there: what kind of hide, two colors, how long the horns are, a hump or not, and how big. add a line and there's one more cow, but five's about what the pen holds. there's no model file, the shape is grown from `SHAPES` the first time you get close, like the cats, and `POSE` is every way they stand.

run `node tools/cowcheck.js` after touching them.

## the dogs

about one in eight people out walking in the daytime has a dog (npc.js decides who). they're all in `web/dogs.js`: lab, shepherd, hound, pit, leopard dog, little one, weenie dog. maloo isn't one of them, there's one maloo.

it's one dog, grown from `SHAPES` while the title screen's up, same trick as the cats and cows. every breed is that dog with its bones stretched (`BREEDS`): how long the legs and the snout are, which ears it gets, how it carries its tail. add a line there and there's a new kind of dog. `odds` is how often you see it, and `coat()` paints it. they trot next to whoever's got the leash, sniff around, sit when it's a wait, and get out of the way of your car. the leash is part of the dog, and the other end follows the real hand (`DOGS.hold` in people.js).

run `node tools/dogcheck.js` after touching them. it walks one of every breed around, and makes sure the paws don't skate.

## the small stuff

grills, shopping carts, hydrants, trash cans, benches, mailboxes, dumpsters, pools, sheds, street lights: 30 things, all in `web/things.js`. no model files, `BUILD` makes each one out of numbers. `Thing` is the toolbox: `bar` is a box with its edges knocked off, `pipe` is a pipe along a line, `spin` is anything round, `cut` is a flat shape. y is up and it faces -z.

`of(color, rough, metal, dirt)` says what everything after it is made of. `hue(0x3a86c8)` is any color, and `COL` is whatever color that one got handed. it all packs down small (24 bytes a corner instead of 36, and corners get shared), and the shade in the cracks gets worked out a little at a time after the game's loaded. older props that are still in models.js go through the same packing.

collisions come off the size of the model (`BUMP.learn`), so if you change how big something is, that's how big it is to drive into. cats sit on the grill, so leave the top where it is. the lamp and the traffic light have to keep their lenses where they are too, the glow's hung at a fixed spot.

## the aliens

all in `web/aliens.js`, missions on or off. picture: `plans/aliens.jpg`.

a saucer comes by after dark, the first time about 20 seconds in, then every few minutes. in daylight it's rare. somebody who's never played gets one a couple of seconds in, day or night (`hello`): it takes one car right in front of them and leaves before the first call. there's a car left at the curb for it in case nobody's driving by. it takes a couple cars or people, keeps some, and drops the rest back in the road. if cops are chasing you it goes for them first. stop out in the open and it comes for you: a couple seconds in the beam and you're gone, then you fall out of the sky over some other street, one to three hours later, with a car that runs better for a minute. drive off and it can't. "call them" in the pause menu gets you one right now.

some nights it's parked at swindletop with four greys standing around looking at the gusher. they leave if you get close. and there's always one or two in a cap and a "100% human" shirt, walking around or driving, who think they're fooling somebody. hitting one gets you no stars. they bleed green and somebody comes for the body.

it stays away during missions, except it's the saucer at the end of "not my barrels" (`ALIENS.draw`). every player's game runs its own, friends don't see yours.

`NEXT` is the wait between visits. `want` is what it goes for. `step` is the saucer, one block per `mode`, and `step1` is a grey on foot. all the lines are right there next to what sets them off. straight down, the middle of the saucer goes see through while the beam's on, or you'd never see what it's taking.

the bodies are sculpted by `tools/aliens/grow.mjs` into `web/crew/grey.json` and `tourist.json`, on the same 24 bones as everybody else, so they get everybody's moves. there's no picture, the skin is worked out in the shader (`HIDE`). `FOLK.add(name, { img, skin })` is how you'd add somebody else that way.

run `node tools/aliencheck.js` after touching them.

## 409

it's the area code, and it was the name of the game for a while, so it's all over town. where they are now:

- painted on ten flat roofs, big enough to read from straight up. `ROOFS` in `web/four.js` is where, they line up with the wall on their own
- 4:09, am and pm. everybody close to you leans on the horn, and the first one pays $409
- a shirt in the pause menu
- on the dash, every car but the rat rod has 409 thousand and something miles. the cruiser is unit 409
- signs: hoops (form 409), the photo booth and the whispering overpass (phone numbers), road work (next 409 miles)
- the comic shop, twice, and the number plate on the dirt bikes

putting a phone number on a sign? 409-555-0100 to 0199. those are set aside for making things up, so nobody real gets called.
