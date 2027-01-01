# Media pipeline

Every image, heavy logo and ambient film the site references is compressed by
`scripts/optimize-media.mjs` and served from `src/assets/media/` under content-hashed names. The goal
is a portfolio that stays usable on slow networks anywhere, without visibly softening screenshots.

## Adding or replacing media

1. Put the **master** where it has always lived — `src/assets/img/`, `src/assets/logos/` or
   `src/assets/video/` (a video's poster is the `.jpg` with the same name next to it).
2. Reference the master path from code as usual (`project-data.service.ts`, `sceneMeta`, …).
3. Run:

   ```bash
   npm run optimize:media
   ```

4. Commit the master, the new files in `src/assets/media/` and `src/app/core/media/media-manifest.ts`.

`npm test` fails if a flagship preview image has no manifest entry, so a forgotten run
is caught before it ships a multi-MB master to phones. Until the script runs, new media still renders
(the `media` pipe falls back to the master) — it just isn't optimised.

Videos need ffmpeg with the SVT-AV1 encoder: `brew install ffmpeg`, or point `FFMPEG_PATH` at a
binary. `npm run optimize:media -- --skip-video` handles images and logos without it.

## What it produces

| Input | Output | Why |
|---|---|---|
| Screenshots and photos (`.png`, `.jpg`, `.avif`) | AVIF + WebP at 640 / 1280 / 1920 px (never upscaled) and a ≤1280 px JPEG fallback | Phones download a ~20–40 KB file instead of a 0.5–2.3 MB PNG. AVIF keeps 4:4:4 chroma so UI text stays crisp |
| SVG logos over 20 KB | One WebP at 144 px tall (3× the 48 px display) | Traced-bitmap SVGs were 40–211 KB each for a 48 px logo |
| Ambient films (`fp-*.mp4`) | AV1 720p + 480p, H.264 480p, the H.264 master remuxed for fast start, and a 960 px WebP poster | AV1 is roughly half the bytes of H.264 at the same quality |

Only media referenced from `src/app` is processed (`og-default.jpg` is excluded: social crawlers fetch
it by its fixed URL). Unchanged masters are skipped on re-runs, and outputs nothing points at any more
are deleted.

## How the app picks a file

- **Images** — `<picture>` with AVIF and WebP `srcset`s plus a `sizes` hint, through the `media` pipe
  (`shared/pipes/media.pipe.ts`). The browser downloads only the width it needs for the slot and the
  screen density. Off-screen images are `loading="lazy"`.
- **Films** — `pickVideoSource()` (`core/media/media.ts`) chooses AV1 when the browser can decode it,
  H.264 otherwise, and 480p on phones (≤768 px), with Data Saver on, or on a 2G/3G-class connection.
  They play on the Services page, in the "Films made for the product" card, when a visitor taps one.

## Caching

`src/_headers` (copied to the build root) caches `/assets/media/*` and the hashed JS/CSS bundles for a
year as `immutable`; a changed file gets a new name, so visitors never see a stale copy. Un-hashed
masters get a day plus background revalidation. `index.html` keeps Netlify's default (always
revalidate), so a new deploy is picked up straight away.

## Festive scene (`src/assets/season/`)

`hat-*.webp` and `danfo-*.webp` are small page images for the nav and footer. The other nine are WebGL textures, not page images, so they skip the pipeline: the scene needs one
known size of each, with exact cell positions in `digits.webp` (0–9) and `bells.webp` (A K H I G B E R U O).
All but the lagoon are requested only from 29 December to 4 January (Lagos), after the page is idle, and never with Data
Saver on. The Services page adds the hamper (`hamper-*`: ten provisions, basket, bow and cellophane) and the
small ornaments (`bit-*`: ten each for Christmas, New Year and the first day back), the bows in three colours (`hamper-bow`, `-green`, `-blue`) and the cloth flags of the bunting (`bunting.webp`, one strip of six). The dust on the Projects page is drawn in code and has no file. The Contact page adds the five apps as ornaments (`channel-*`, plus `channel-email-open` for its reaction), the ankara-lined `envelope` and `seal` of a sent message, and the `highlighter` of 4 January; its name in lights is drawn in code over `night.webp` and `dawn.webp`. The Home page is one night, from dusk to sunrise, and adds the `moon`, the cat (`cat-asleep`, `cat-awake`, and `cat-leap`, one strip of seven poses in the order of `POSE` in `src/app/season/home-night.ts`), the `drone` with its parcel, the `generator`, the padlocks (`lock`, `lock-open`), the toolbox (`toolbox`, `toolbox-open`) with `tool-roller` and `tool-spanner`, the sky `lantern`, the washing-line `peg`, the train (`engine`, `wagon`, `brake-van`, and `wheel`, which is cut from the wagon and must match it), the cockerel (`cock`, `cock-crow` for 4 January, and the same two wearing each hat, `cock-santa` and so on, all four on one canvas so the feet stay put) and the alarm `clock` (its dial has no hands: the page draws them at the current time). Its four sounds (`cat`, `gen`, `train`, `cock`, all `.m4a`) are fetched only when somebody presses the thing that makes them. So is `train-run.m4a`, the train under way: 9 seconds, of which `src/app/season/engine/steam-loop.ts` repeats .5 to 8.5. The random surprises on hover and press (`src/app/season/tricks/`) reuse these pictures and add `cracker-left`, `cracker-right`, `snowball`, `snow-splat`, `cork` and `banger`; each is fetched the first time its surprise is dealt. **Do not delete the folder after the season.** It comes back every 1 December, and the rest of the year the Home hero keeps its lagoon (`SeasonService.lagoon`): the skies, `skyline`, `moon`, and until 14 January `buoy`, `flag`, `voter-hand` and `thumbprint`. They come from here and from `src/app/season/engine/`. The Resume and Services pages keep a few pictures and helpers too.

The Resume page adds `cv-*`: the rubber stamp and pad, and Christmas versions (snow, bows, fairy lights) of the objects
below. The string of lights under the nav is `nav-bulbs.webp` (8 cells, lit above unlit) on `nav-pine`, `nav-tinsel` or
`nav-cable`.

The footer is the last bus stop and adds `bus-stop` (the page names are written on it in code), `street-lamp`,
`channel-youtube`, and what stands on the "back to top" button: the `skyrocket`, or the `paper-plane` on 4 January.

The sky over the last Home panel is drawn, not filmed: `season/engine/sky.ts` works out the colour of the air for the
visitor's own hour, and only `moon.webp` is a picture. `sun.webp` (generated in ElevenLabs, cut out with its corona as
transparency) is the companion in the right-hand margin and in the time chip by day; `moon.webp` takes over after dark.
Preview any hour with `?season=2026-12-30T17:30`.

The season returns by itself every year. `season/season-days.ts` works out the chapters: 1 to 23 December the tree gains one ornament a day, then
Christmas, the last bus (27 to 30), New Year, and the first working day of January. No other file may write a date by hand, except the election of
2027. `tree-bare.webp` and `tree-bare-day.webp` (158 and 145 kB) are the tree without its ornaments: its own glass beads were copied over them by a
script, so they line up with `tree.webp` to the pixel. `season/engine/ornaments.ts` holds the outline of each ornament in `tree.webp` and the order
they go up. **If `tree.webp` is ever replaced, all of these must be made again.** They are fetched from 1 to 23 December only. `raft`, `raft-day` and
`danfo-loaded` have 2027 printed on a card in the window; for any other year the card is drawn over it in code.

The Home hero is a lagoon that keeps the visitor's own hour, whatever the theme. `src/app/season/engine/hours.ts` holds the
timetable; the five paintings `morning`, `noon`, `gold`, `night` (dusk) and `late` are one view relit in ElevenLabs from
`night.webp`, so they line up to a pixel or two and fade into each other. A visitor downloads only the one or two their hour needs. A new painting must keep
every building in place and the waterline at .6268 of its height. `skyline.webp` is the mask of the sky (white) that lets
the sun, the moon and the clouds pass behind the city. `tree-day` and `raft-day` are `tree` and `raft` with their lamps
off, on the same canvas; `float.webp` is the raft under the centrepiece. The water is not a picture: `LAGOON_FS` in
`engine/shaders.ts` computes the waves and mirrors the scene in them. `dawn.webp` is used only by the Contact page.

`buoy.webp` is a generated harbour buoy with a blank banner; the NDC logo and "Vote Peter Obi" are wrapped on afterwards. `flag.webp` is the same logo on a flag with its pole, for the bridge. The logo was redrawn from the party's published artwork, supplied by Akhigbe; there is no portrait. `voter-hand.webp` (generated) and `thumbprint.webp` (drawn by a script, nobody's real print) belong to the election card those buoys and flags open. `LAST_CAMPAIGN_DAY` in `season/engine/buoys.ts` takes all of it away after 14 January 2027, when campaigning ends.

`helicopter.webp` (30 kB) is a 3D model of an AW139 written for this page and rendered by a script (7 pixels a metre, no generated art): nineteen headings, wheels drawn in, blades in eight places and as a disc, then the landing deck, the windsock and one passenger. `HELI` in `season/engine/rooftop.ts` says where each is; the same file holds the flight, the two roofs and the four parts of the day with landings. `aircraft.webp` is the airliner by itself. Both are fetched last. Phones get the same files, where the helicopter only flies past.

`canoe.webp` (244 kB) is one stroke of a generated film (Seedance v2.5 from a generated still, nobody's likeness), cut from its green background: 60 pictures in rows of nine. Its measurements, its route and its pace are in `season/engine/canoe.ts`. It is fetched after the hero is on screen, so nothing waits for it.

In `raft.webp` and `raft-day.webp` the wheel chocks and lashing straps were generated onto a copy of the day picture, and only those parts were laid over both originals. The driver is the owner's own 3D character in the Santa hat from the logo (`hat-santa.webp`), fitted by hand.

`fishers.webp` (251 kB) is one cast of a net by two teenagers, made the same way from its own film (480p): 60 pictures of the cast and twelve of the paddle, in rows of nine. In frames 32 to 39 the net ran off the top of the film; its rim was fitted to an ellipse and completed from the net below it. `season/engine/fishers.ts` finds them open water, `season/engine/fishing-day.ts` gives them their day: out from 7:00 to 18:30, home before dark. Loaded after the canoe; with reduced motion they stand still.

`catch.webp` (380 kB) is what comes of that cast, from two more films cut to the same size and place: 11 pictures of the haul with fish laid into the net, 48 of the fish tipped into the bowl, 48 of the empty net. `DAYS` in `season/engine/fishing-day.ts` says which casts bring up fish on which day. It is loaded after `fishers.webp`; until it is there one cast simply follows the other, and with reduced motion it is not fetched.

`home.webp` (448 kB, 287 kB small) is how their day begins and ends, from two films cut to the same size and place: 84 pictures of both standing up, folding the net into the basket and sitting down to their paddles, and 48 of two strokes of both rowing. They unpack with the same pictures backwards. It is loaded before `fishers.webp`, so that they row in seated; without it, and with reduced motion, they stay out as before.

`shore.webp` (394 kB) is how the teenagers' day begins, from two more generated films: they carry the canoe down on their heads, set it down, walk off, come back with the basket, the net, the bowl and the paddles, and load it. Half the size of the film, 114 pictures of both in rows of ten and one row of 47 of each walking alone. The second film had slips (the bowl floated out of a hand, a paddle grew out of the bow); they were put right by hand in the cut. `season/engine/shore.ts` holds the timeline and decides where there is room: from about 1,500 px wide, where the strip before the words takes the canoe and the buoy side by side. It is fetched only there, only between 7:00 and 16:00, and never on a phone or with reduced motion. The five paintings have a sandy landing worked into the rocks at the far left for it.

Six more sheets, cut the same way from generated films, make it one whole day. None of them is waited for: until one is there, that part of the day is left out.

| File | What it holds | Fetched |
|---|---|---|
| `climb.webp` (237 kB) | the two climbing into the loaded canoe on the sand | with `shore.webp`, wide screens only |
| `basket.webp` (76 kB, 49 kB small) | the catch tipped into the basket instead of the bowl | with `catch.webp` |
| `heap.webp` (1.4 kB) | the fish lying in the basket and the bowl, drawn over their rims as they fill | with `catch.webp` |
| `turn.webp` (203 kB) | the boat coming round for home; without it, it is not turned in view | wide screens only |
| `wave.webp` (141 kB, 94 kB small) | the boy in the bow greeting the canoe while both row | after the catch |
| `greet.webp` (150 kB, 85 kB small) | the couple in the canoe greeting back | after the catch |

`season/engine/fishing-day.ts` is the order of the day (beach, three places, turn, home, beach) and what each day brings: three good casts fill the basket, two more the bowl. `season/engine/talk.ts` holds the words they call.

`cars.webp` (83 kB, 35 kB on phones) holds the traffic: nine vehicles, each coming and going, in eight paints, at 16 pixels a metre. Two generated sheets of silver-white vehicles on green were cut out and painted by script, so a new colour costs nothing. A cell is 7 by 3.25 metres; `season/engine/traffic.ts` holds each vehicle's share of the road and where its lamps are. The bridge is the Lekki-Ikoyi Link Bridge, which bars danfos, okadas, kekes and heavy trucks, so the yellow danfo (the red minibus cell) only drives along the shore. The rush hours are the ones Lagos State used for its toll-free trial; which way the queue points, and thinner nights and weekends, are our own reading, not a count. Pointing at a vehicle, or tapping it, sounds its horn (`HORNS` in `season/engine/chimes.ts`, worked out in the browser, no recording); the page and the graphics card throw the same dice, so the one that answers is the one under the pointer.

`mullet.webp` (44 kB) is one leap of a flathead grey mullet in eight poses, a generated picture cut from its green background. `season/engine/mullet.ts` throws the fish: gravity, open water, how often. Loaded like the canoe, and not at all with reduced motion.

`tarpon.webp` (56 kB) is a young Atlantic tarpon in eight poses laid out like `mullet.webp`, with the mouth wide open in the fourth; a generated picture cut from its green background. After dark it takes the mullet's place and eats the lake flies: `season/engine/hatch.ts`. The flies are drawn in code and have no file.

`birds.webp` (cattle egret, yellow-billed kite, pied kingfisher, straw-coloured fruit bat) is one wingbeat of each in six poses, a generated picture cut from its green background; the last row is the kingfisher hovering, made from the row above it. `season/engine/birds.ts` flies them in metres: real sizes, speeds, wingbeats and heights, with their sources and what is only an estimate. Loaded like the canoe, and not at all with reduced motion.

`small/` holds the same pictures for screens under 600 px, about a third lighter in all. Their scale is in `LIGHT` in `season/engine/stage.ts`: after changing a picture, make its small copy again at that scale.

`soon-<plate>.webp` (12 to 22 kB each, one is fetched) and `soon-garland.webp` stand in for the scene from the first frame until it arrives. After changing a plate, make its `soon-` copy again (640×360) and check `SKY` in `season/season-soon.component.ts`.

## Footer objects (`src/assets/icons/`)

`coffee-cup`, `gold-bell` and `ladybird` (the bug the "0" chases away) stay all year.

## Living resume (`src/assets/resume/`)

The plain objects that stay all year: phone, envelope, map pin, link icons, staff ID card, six achievement objects, tech
badges, hobbies, aeroplane, telescope, mortarboard, certificate and letter. `cv.ts` lists each one with its size and its
Christmas version, and `artFor()` picks between them. The tech, LinkedIn and GitHub badges are the real logos set on a
rendered blank. The ID card uses the employers' own files from `assets/logos/`. `voice/` holds the spoken greetings, one
short AAC file per phrase, named `<language>-<always|stars|fireworks|notes>.m4a` as `helloFor()` in `cv.ts` asks for them. Nothing inside `app-season` or
`app-cv-live` reaches the PDFs or print, so a new part belongs inside one of the two.

## Sketches (`src/assets/sketches/`)

One pencil drawing per business on the Services page, named after the industry's `key` in `services-data.service.ts`, plus
the `pencil` that draws them. 720x600, dark lines on a transparent ground: they lie behind the text of the card, as pencil on light and turned to chalk
on dark. A new one must be transparent too, or its paper would show as a box. They stay all year.

`project-*` are the seven drawings on the Projects page, one per flagship project, named by `sketch` in `sceneMeta`
(`projects.component.ts`). Each comes as 1440x810 and, for phones, a 720x405 `-small` copy. `at` is the part that must stay in
sight when a card crops it, and `sketchOf` says what it shows: that line is the caption when the drawing is opened large, after
the last screen in the preview. In dark mode they are lit from behind, not turned to chalk, so that faces stay natural.

## Jara (`src/assets/jara/`)

The Services section on what comes on top of the code: the `bowl` and `tin` of rice, three `grain-*`, and one object for each
of the twelve role skills, named after the role's `key` in `services-data.service.ts`. They stay all year. Its sound board
also uses `cock`, `cat-awake`, `generator`, `engine` and the sounds `cock`, `cat`, `gen` and `train` from `src/assets/season/`,
so move those here before that folder is deleted.

## YouTube card (`src/assets/channel/`)

The presenter (`ayo`) and one thumbnail per video in `channel-card.component.ts`. Shorts are 216x384, long videos 640x360.
They are fetched when the card first opens. They stay all year.

## Settings

Encoder settings live at the top of the script (`IMAGE_SETTINGS`, `LOGO_SETTINGS`,
`VIDEO_SETTINGS`). They are part of each output's cache key: change a setting, bump its version
string, and the next run re-encodes that media type.
