# who's walking around boomont. bodies are makehuman morph weights, clothes and hair are makehuman items (all cc0)
# body: [who, sex, age, muscle -1..1, weight -1..1, height -1..1]. top, bottom: item, tint group ("s" shirt color, "p" pants color, "" keeps its own)
CAST = [
  dict(n="tee",     body=["caucasian", "male", 0.25, .2, .05, .15],  skin="young_caucasian_male",     wear=["male_casualsuit04"], shoes="shoes06", hair="short02", brow="001"),
  dict(n="gym",     body=["african", "male", 0.2, .8, -.05, .35],    skin="young_african_male",       wear=["male_casualsuit04"], shoes="shoes05", hair=None, brow="002"),
  dict(n="overall", body=["caucasian", "male", 0.85, 0, .75, 0],     skin="old_caucasian_male",       wear=["male_worksuit01"], shoes="shoes01", hair="short04", hat="cap", brow="006", beard="beard_short"),
  dict(n="dad",     body=["caucasian", "male", 0.6, .1, .95, .2],    skin="middleage_caucasian_male", wear=["male_casualsuit06"], shoes="shoes05", hair="short04", hat="cap", brow="006", beard="beard_goatee"),
  dict(n="polo",    body=["asian", "male", 0.55, .2, .45, -.25],     skin="middleage_asian_male",     wear=["namuhekam_male_polo_shirt", "toigo_wool_pants"], shoes="shoes01", hair="short01", brow="001"),
  dict(n="long",    body=["asian", "male", 0.25, 0, -.2, -.05],      skin="young_asian_male",         wear=["male_casualsuit02"], shoes="shoes02", hair="culturalibre_hair_05", brow="002"),
  dict(n="suit",    body=["african", "male", 0.55, .3, .2, .3],      skin="middleage_african_male",   wear=["toigo_male_suit_3"], shoes="shoes04", hair=None, brow="002"),
  dict(n="stripes", body=["african", "male", 0.9, 0, .35, 0],        skin="old_african_male",         wear=["male_casualsuit03"], shoes="shoes01", hair="short04", hat="cap", brow="002"),
  dict(n="plant",   body=["caucasian", "male", 0.5, .5, .45, .15],   skin="middleage_caucasian_male", wear=["male_casualsuit02"], shoes="shoes01", hair="short04", hat="hard", brow="001", paint="hivis", beard="beard_short"),
  dict(n="jeans",   body=["caucasian", "female", 0.25, 0, -.05, .1], skin="young_caucasian_female",   wear=["female_casualsuit01"], shoes="shoes06", hair="ponytail01", brow="007"),
  dict(n="shorts",  body=["african", "female", 0.25, .1, .1, .1],    skin="young_african_female",     wear=["female_casualsuit02"], shoes="shoes05", hair="afro01", brow="010"),
  dict(n="track",   body=["caucasian", "female", 0.6, -.1, .55, -.1], skin="middleage_caucasian_female", wear=["female_sportsuit01"], shoes="shoes05", hair="bob02", brow="007"),
  dict(n="skirt",   body=["caucasian", "female", 0.95, -.3, .4, -.35], skin="old_caucasian_female",   wear=["toigo_fisherman_sweater", "toigo_long_full_skirt"], shoes="toigo_mj_cloth_shoes", hair="toigo_curled_under_bob", brow="007"),
  dict(n="dress",   body=["african", "female", 0.6, 0, .55, 0],      skin="middleage_african_female", wear=["shift_dress"], shoes="toigo_mj_cloth_shoes", hair="toigo_inverted_bob_with_bangs", brow="010"),
  dict(n="tank",    body=["asian", "female", 0.3, .1, .1, -.2],      skin="young_asian_female",       wear=["toigo_basic_tucked_t-shirt", "toigo_wool_pants"], shoes="shoes06", hair="long01", brow="010"),
  dict(n="sunday",  body=["caucasian", "female", 0.3, 0, 0, .15],    skin="young_caucasian_female",   wear=["halter_dress_with_fluted_skirt"], shoes="toigo_mj_cloth_shoes", hair="toigo_blunt_bob", brow="007"),
  dict(n="cop",     body=["caucasian", "male", 0.45, .5, .3, .3],    skin="middleage_caucasian_male", wear=["bth_shirtwhite", "toigo_wool_pants"], shoes="shoes04", hair="short04", hat="cop", brow="001", paint="cop"),
  dict(n="swat",    body=["african", "male", 0.4, .8, .2, .4],       skin="young_african_male",       wear=["male_casualsuit02"], shoes="shoes04", hair=None, hat="helmet", brow="002", paint="swat"),
]
