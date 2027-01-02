# where the outside stuff came from

every texture scan is from poly haven (https://polyhaven.com), license cc0. that's public domain, no credit needed, fine in a public game. evened out, recolored and shrunk to 512 px.

| file in web/m | scan | page |
| --- | --- | --- |
| asphalt.webp | clean_asphalt | https://polyhaven.com/a/clean_asphalt |
| grass.webp | leafy_grass | https://polyhaven.com/a/leafy_grass |
| grass2.webp | sparse_grass | https://polyhaven.com/a/sparse_grass |
| concrete.webp | gravel_concrete_03 | https://polyhaven.com/a/gravel_concrete_03 |
| shingle.webp | grey_roof_01 | https://polyhaven.com/a/grey_roof_01 |
| tar.webp | tarred_gravel | https://polyhaven.com/a/tarred_gravel |
| brick.webp | red_brick | https://polyhaven.com/a/red_brick |
| brick2.webp | factory_brick | https://polyhaven.com/a/factory_brick |
| brick3.webp | brick_wall_006 | https://polyhaven.com/a/brick_wall_006 |
| brick4.webp | whitewashed_brick | https://polyhaven.com/a/whitewashed_brick |
| clad.webp | exterior_wall_cladding | https://polyhaven.com/a/exterior_wall_cladding |
| plaster.webp | painted_plaster_wall | https://polyhaven.com/a/painted_plaster_wall |
| iron.webp | corrugated_iron_02 | https://polyhaven.com/a/corrugated_iron_02 |
| leaves.webp | island_tree_01 (leaves), pine_tree_01 (twigs). the palm frond and the long pine needles are ours | https://polyhaven.com/a/island_tree_01, https://polyhaven.com/a/pine_tree_01 |
| bark.webp | bark_brown_02 | https://polyhaven.com/a/bark_brown_02 |
| turf.webp | grass_medium_02, grass_bermuda_01 | https://polyhaven.com/a/grass_medium_02, https://polyhaven.com/a/grass_bermuda_01 |

## the rat rod

ryan's car. since 2026-12-24 it's built in code like the rest of them (`web/ratrod.js`), measured off his own photos, so there's no credit owed for it in the game.

before that the body shell, top and glass were based on "Honda S2000" (https://sketchfab.com/3d-models/honda-s2000-da3ed72a753f45df908a1e67492fc091) by Waqas Alam (https://sketchfab.com/WaqasAlam), licensed cc by 4.0 (http://creativecommons.org/licenses/by/4.0/). changed: front end and bumpers cut off, badge removed, shrunk, recolored. that one's still in the older pictures in `plans/` and in this repo's history, so this credit stays here. the website's pictures and video were redone with the new one.

## the crew and the pets

adam, madi, louis and daryl each made their own character and let ry4nolson use it in this game. those belong to whoever made them. that ok was for ry4nolson, it doesn't pass on to anybody else. if you fork this, take those four out unless whoever made them says yes.

ryan, sara, maloo and moon are ry4nolson's own art, and so are jessica and mary, who are made from sara's model, and monica, hunter, traci, aaron and the four cops, who he made in meshy. the "Christmas" on monica's sweatshirt is lettered in satisfy, apache license 2.0. the shirt art in `tools/crew/hunter/` is lettered in graduate and rubik wet paint, both under the sil open font license 1.1. spade started as one of the cc0 makehuman people below, and the look is made up. so are the seven made up locals in `web/crew/` (boss, oils, hoa, crawdad, corky, ron, skater) and six of the people on the street (`people-skirt`, `dad`, `gym`, `polo`, `jeans` and `tank` in `web/p/`, and their bodies in `web/people.json`), which he made in meshy. the guitar player (`web/crew/picker`) is the polo one with a jacket and a hat on, by `tools/crew/picker.py`. his songs are ours, and so is his guitar. what it sounds like is under the sounds. nobody real. the way the people move is the same cc0 quaternius set as everybody else. ryan's tattoo drawings in `tools/crew/ryan/` are his too. the cursive one is lettered in yellowtail, sil open font license.

the mit license doesn't cover any of the characters, pets or tattoo drawings above, no matter who made them. all rights reserved by whoever did. ask before you use any of it in anything else. `tools/crew/` shrunk the models to fit the game.

## texas beard co

the logo (`web/beard.svg`), the name and the bottle in `web/beard.js` belong to texas beard company, used with permission, since it's ryan's. the mit license doesn't cover them. if you fork this, take them out.

## the people

`web/people.json` and `web/p/people-*.webp`, made by `tools/people/`. all of it but the six above and the next ten is cc0, so no credit is needed, but here it is.

- bodies, faces, skeleton, eyes: makehuman (https://github.com/makehumancommunity/makehuman, LICENSE.ASSETS.md). skins are makehuman's, by way of https://github.com/ffunch/vrm-avatar-maker (ASSETS.md), which also made the short beard, the goatee and the t-shirts with the logo covered up.
- the ten in tee, long, suit, stripes, overall, plant, shorts, track, dress and sunday: ryan's, made in magica. the makehuman ones they replaced are in `web/crew/old*.json`, still cc0.
- the bikini body (`web/crew/bikini.json`) is makehuman's, cc0, with toigo's ballet flats, cc0. the bikini's ours.
- L (`web/crew/goth.json`) is made out of the same stuff, all cc0: toigo's tucked t-shirt, tiered mini skirt and blunt bob with bangs, culturalibre's heroine boots, spamrakuen's glasses. the shirt art, soles and buckles are ours.
- the four in `web/fans.js` are the young guy, the young woman and the skater, changed by `tools/crew/fans.py`. the hair, clothes, cloud, spider and hats are ours.
- clothes, shoes, hair, eyebrows: makehuman community items, by way of https://github.com/lohanidamodar/makehuman-threejs. each item's own file says cc0. from the makehuman team (casual suits, worksuit, sportsuit, shoes01 to 06, short01, short02, short04, bob02, long01, ponytail01, afro01), toigo (suit, t-shirt, sweater, wool pants, long skirt, shift dress, mary janes, bobs), namuhekam (polo), crude (women's t-shirt), spamrakuen (glasses), culturalibre (hair 05). the camisole dress too. that repo also has items marked agpl and cc by. don't use those.
- moves: quaternius universal animation library, cc0 (https://quaternius.com), by way of https://github.com/J-Ponzo/gltf-universal-animation-library.
- the arms on the wheel (`web/hands.json`, `web/p/hand.webp`): makehuman's base body and skin, bent by `tools/people/hands.py`.
- the twelve faces you can pick (`web/faces.json`, `web/p/face-*.webp`): makehuman's head, face shapes, skins and eyebrows, from the same places, put together by `tools/people/faces.py`.
- the body sizes (`web/shapes.json`): makehuman's weight, muscle, chest and butt shapes, put together by `tools/people/shapes.py`. the bellies are ours.
- hats, the vest stripes, badge, belt and plate carrier are ours.

the voices on the 911 radio (`web/voices/`, and a few calls in `site/sound/`): made with elevenlabs.io on a paid plan, stock and library voices, never a copy of anybody in the game. mit doesn't cover them. if you want your own, `tools/voices.js` records them.

people on the sidewalk and the characters people made (`web/voices/town/` and `web/voices/folks/`): elevenlabs library voices, made on magica.com on a paid plan. never a copy of anybody, whoever made the character included, and mit doesn't cover them.

everybody in boudin & backroads (`web/voices/boudin/`): elevenlabs library voices, made on magica.com on a paid plan. same deal as the radio, never a copy of anybody, and mit doesn't cover them.

everybody else in the missions (`web/voices/jobs/`): elevenlabs library voices, made on magica.com on a paid plan. same deal.

darlene on the carport (`web/voices/darlene/`): an elevenlabs library voice, made on magica.com on a paid plan. same deal.

the singing on the open mic (`web/voices/carolyn-sings-*.mp3`): that's carolyn, really singing amazing grace, recorded for this game. it's hers, mit doesn't cover it, and don't use it anywhere else or to copy her voice.

## the sounds

everything in `web/sounds/`, cut down by `tools/sounds/make.py`. all of it's cc0, public domain or cc by. everything on this list was changed: trimmed, evened out, mixed to one channel, and some of it looped. if you add one, only use those three licenses, and put it on here.

cc by 3.0 is https://creativecommons.org/licenses/by/3.0/ and cc by 4.0 is https://creativecommons.org/licenses/by/4.0/

the radio, all by kevin macleod (https://incompetech.com), cc by 4.0. made quieter or louder so they match, two of them shortened with a fade:

- k-gator 94.1: "river valley breakdown" (shortened), "whiskey on the mississippi", "bama country"
- slab 97.9: "lewis and dekalb", "slow jam" (shortened), "griphop"
- neon refinery 102.5: "newer wave", "laser groove", "voltaic"

the rest:

| file | who made it | license | where it's from |
| --- | --- | --- | --- |
| busk-0 to busk-3, the guitar player's songs | meta recorded the guitar, the songs are ours | cc0 | meta steel guitar, https://github.com/facebookincubator/Meta-open-sound, put together by `tools/busker/make.py` |
| siren, yelp | lezer, a real one in washington dc | public domain | https://commons.wikimedia.org/wiki/File:American_police_siren_i.ogg |
| skid | tom "audible-edge" haigh, iwan "qubodup" gabovitch | cc by 3.0 | supertuxkart, https://freesound.org/people/audible-edge/sounds/71739/ |
| horn | mike koenig, marianne gagnon, magne djupvik | cc by 3.0 | supertuxkart, http://soundbible.com/1048-Horn-Honk.html |
| rain | mike koenig, dawid gan | cc by 3.0 | supertuxkart, soundbible.com |
| thunder | mike koenig, marianne gagnon | cc by 3.0 | supertuxkart, http://soundbible.com/318-Lightning-Strike-Summer-Storm.html |
| clang | daddoit, mike koenig, marianne gagnon | cc by 3.0 | supertuxkart, https://freesound.org/people/dADDoiT/sounds/49977/ |
| cheer | jordiroquer | cc by 3.0 | supertuxkart, https://freesound.org/people/jordiroquer/sounds/148153/ |
| clap | mike koenig | cc by 3.0 | supertuxkart, http://soundbible.com/989-10-Second-Applause.html |
| talk | alcappuccino | cc0 | supertuxkart, https://freesound.org/people/Alcappuccino/sounds/263528/ |
| gravel, crash-0 | kougloff | cc0 | trigger rally |
| crash-1, crash-2, hard | kmoon | cc by 3.0 | c-dogs sdl, https://freesound.org/people/kMoon/sounds/90782/ |
| glass | spookymodem | cc by 3.0 | c-dogs sdl, "breaking bottle" on opengameart |
| pistol | michel baradari | cc by 3.0 | c-dogs sdl, "chaingun, pistol, rifle, shotgun shots" on opengameart |
| shotgun | duesto | cc0 | c-dogs sdl, https://freesound.org/people/duesto/sounds/156904/ |
| pump | paul368 | cc0 | c-dogs sdl, https://freesound.org/people/Paul368/sounds/200966/ |
| ping | rakurka | cc0 | c-dogs sdl, https://freesound.org/people/rakurka/sounds/187533/ |
| boom | readeonly | cc0 | c-dogs sdl, https://freesound.org/people/ReadeOnly/sounds/186951/ |
| hiss | davidou | cc0 | c-dogs sdl, https://freesound.org/people/davidou/sounds/88495/ |
| punch | cgeffex | cc by 4.0 | c-dogs sdl, https://freesound.org/people/CGEffex/sounds/98341/ |
| body | toxicwafflezz | cc by 3.0 | c-dogs sdl, https://freesound.org/people/toxicwafflezz/sounds/150839/ |
| step | swuing | cc by 3.0 | c-dogs sdl, https://freesound.org/people/swuing/sounds/38873/ |
| wade | eminyildirim (cc by 4.0), swuing (cc by 3.0) | both | c-dogs sdl, https://freesound.org/people/EminYILDIRIM/sounds/608663/ |
| bark | scousemousejb | cc0 | c-dogs sdl, https://freesound.org/people/apolloaiello/sounds/276267/ |
| yell | johnsonbrandediting | cc0 | c-dogs sdl, https://freesound.org/people/JohnsonBrandEditing/sounds/173944/ |
| wilhelm | jarredgibb | cc0 | https://freesound.org/people/jarredgibb/sounds/219453/ |
| shriek | tcrocker68, pushkin, archeos | cc0 | c-dogs sdl, https://freesound.org/people/tcrocker68/sounds/235595/ |
| hey | davdud101 (cc0), adam_n (cc0), iceofdoom (cc by 4.0) | see left | c-dogs sdl, https://freesound.org/people/Iceofdoom/sounds/411086/ |
| fart | bassimat | cc0 | https://freesound.org/people/bassimat/sounds/840755/ |
| meow | tuberatanka | cc0 | https://freesound.org/people/tuberatanka/sounds/110011/ |
| moo | cmusounddesign | cc by 4.0 | https://freesound.org/people/cmusounddesign/sounds/84697/ |
| toot | deleted_user_1391979 | cc0 | https://freesound.org/people/deleted_user_1391979/sounds/94989/ |
| alarm | itinerantmonk108 | cc0 | https://freesound.org/people/itinerantmonk108/sounds/733086/ |
| beep | mihacappy | cc0 | https://freesound.org/people/Mihacappy/sounds/878172/ |
| bees | esperar | cc0 | https://freesound.org/people/esperar/sounds/170761/ |
| bugs | mariethompson | cc0 | https://freesound.org/people/mariethompson/sounds/516927/ |
| dribble | zmobie | cc0 | https://freesound.org/people/zmobie/sounds/319785/ |
| crunch | logicogonist | cc0 | https://freesound.org/people/Logicogonist/sounds/807438/ |
| door | blondpanda | cc0 | https://freesound.org/people/BlondPanda/sounds/778421/ |
| flap | gerent | cc0 | https://freesound.org/people/Gerent/sounds/558730/ |
| needle | johndevilman | cc0 | https://freesound.org/people/johndevilman/sounds/221589/ |
| cue, rack | reg7783 | cc0 | https://freesound.org/people/reg7783/sounds/204187/ |
| clack | za-games | cc0 | https://freesound.org/people/Za-Games/sounds/539854/ |
| chomp | princessemilu | cc0 | https://freesound.org/people/princessemilu/sounds/457475/ |
| swish | hann90 | cc0 | https://freesound.org/people/Hann90/sounds/518048/ |

the ones from supertuxkart, trigger rally and c-dogs sdl came out of ubuntu's packages (`supertuxkart-data`, `trigger-rally-data`, `cdogs-sdl-data`). their copyright files say who made each one and under what. plenty of other sounds in those games are sharealike or gpl, so check before you take another.

every engine in `web/sounds/motors/` came out of firing-order by meenic (https://github.com/Meenic/firing-order), mit, copyright (c) 2026 meenic. some of the engines are his as they come, some we changed, and that's all in `tools/sounds/engines.cpp`. his license is in `web/sounds/motors/firing-order-LICENSE.txt`.

`wind` and `fire` are made up too, by `tools/sounds/make.py`. anything not on this list, like the trains, the helicopter, the saucer and the little menu sounds, is made up in `web/audio.js`.

## everything else

the other cars, tree shapes, dogs and props are our own code.

map: openstreetmap contributors, overture maps, microsoft (odbl). aerial photos: usda naip and txgio. laser scan: usgs and txgio.

the 3d: three.js r158 by the three.js authors, mit, license in web/lib/three-LICENSE.txt. the letters in the game are barlow condensed, sil open font license 1.1, copy in web/fonts/OFL.txt.

## the loading screen

the pictures in web/art/ were made with an ai image generator, from our own descriptions and shots of the game. ryan had them made. nobody in them is a real person except the big guy with the beard, that's ryan.

## songs from local bands

they belong to the bands and they aren't in this repo. ryan's page for putting them on makes the mp3 with lame (https://lame.sourceforge.io), lgpl, through wasm-media-encoders 0.7.0 by arseneyr (https://github.com/arseneyr/wasm-media-encoders), mit, license in web/lib/mp3-encoder-LICENSE.txt. both are just how they came, and the source for both is at that second link.

## art from local artists

the art on the billboards, walls and traffic boxes belongs to whoever made it, and it isn't in this repo. their name comes up when you get close to it.

## the website

the letters are barlow and barlow condensed by the barlow project authors (https://github.com/jpt/barlow), sil open font license 1.1, copy in site/fonts/OFL.txt. the concrete is the gravel_concrete_03 scan from the table up top. the pictures and the video are the game, so everything above covers what's in them.
