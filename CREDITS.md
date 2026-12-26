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

ryan, sara, maloo and moon are ry4nolson's own art, and so are jessica and mary, who are made from sara's model. spade started as one of the cc0 makehuman people below, and the look is made up. so are the four made up locals in `web/crew/` (boss, oils, hoa, crawdad) and six of the people on the street (`people-skirt`, `dad`, `gym`, `polo`, `jeans` and `tank` in `web/p/`, and their bodies in `web/people.json`), which he made in meshy. nobody real. the way the people move is the same cc0 quaternius set as everybody else. ryan's tattoo drawings in `tools/crew/ryan/` are his too. the cursive one is lettered in yellowtail, sil open font license.

the mit license doesn't cover any of the characters, pets or tattoo drawings above, no matter who made them. all rights reserved by whoever did. ask before you use any of it in anything else. `tools/crew/` shrunk the models to fit the game.

## texas beard co

the logo (`web/beard.svg`), the name and the bottle in `web/beard.js` belong to texas beard company, used with permission, since it's ryan's. the mit license doesn't cover them. if you fork this, take them out.

## the people

`web/people.json` and `web/p/people-*.webp`, made by `tools/people/`. all of it but the six above is cc0, so no credit is needed, but here it is.

- bodies, faces, skeleton, eyes: makehuman (https://github.com/makehumancommunity/makehuman, LICENSE.ASSETS.md). skins are makehuman's, by way of https://github.com/ffunch/vrm-avatar-maker (ASSETS.md), which also made the short beard, the goatee and the t-shirts with the logo covered up.
- clothes, shoes, hair, eyebrows: makehuman community items, by way of https://github.com/lohanidamodar/makehuman-threejs. each item's own file says cc0. from the makehuman team (casual suits, worksuit, sportsuit, shoes01 to 06, short01, short02, short04, bob02, long01, ponytail01, afro01), toigo (suit, t-shirt, sweater, wool pants, long skirt, shift dress, mary janes, bobs), namuhekam (polo), crude (women's t-shirt), spamrakuen (glasses), culturalibre (hair 05). the camisole dress too. that repo also has items marked agpl and cc by. don't use those.
- moves: quaternius universal animation library, cc0 (https://quaternius.com), by way of https://github.com/J-Ponzo/gltf-universal-animation-library.
- the hands on the wheel (`web/hands.json`, `web/p/hand.webp`): makehuman's base body and skin, bent by `tools/people/hands.py`.
- hats, the vest stripes, badge, belt and plate carrier are ours.

the voices on the 911 radio (`web/voices/`, and a few calls in `site/sound/`): made with elevenlabs.io on a paid plan, stock and library voices, never a copy of anybody in the game. mit doesn't cover them. if you want your own, `tools/voices.js` records them.

the singing on the open mic (`web/voices/carolyn-sings-*.mp3`): that's carolyn, really singing amazing grace, recorded for this game. it's hers, mit doesn't cover it, and don't use it anywhere else or to copy her voice.

the other cars, tree shapes, dogs and props are our own code.

map: openstreetmap contributors, overture maps, microsoft (odbl). aerial photos: usda naip and txgio. laser scan: usgs and txgio.

the 3d: three.js r158 by the three.js authors, mit, license in web/lib/three-LICENSE.txt. the letters in the game are barlow condensed, sil open font license 1.1, copy in web/fonts/OFL.txt.

## the website

the letters are barlow and barlow condensed by the barlow project authors (https://github.com/jpt/barlow), sil open font license 1.1, copy in site/fonts/OFL.txt. the concrete is the gravel_concrete_03 scan from the table up top. the pictures and the video are the game, so everything above covers what's in them.
