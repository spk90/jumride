# Trekking in Nepal: notes for every new chat

Read this first. It holds the vision, the rules, the plan and how the code works.
Do one step, test it, commit it, show the owner a playable version, then go on.

## The vision

A free browser game set in Nepal, an open world in the spirit of GTA. You ride a horse, walk, meet people and take boats around Pokhara, then travel to Annapurna Base Camp (ABC). Warm, alive and familiar. Never gray, never gritty. Someone from Pokhara should recognise it. A small child should know where to go without reading.

### The first minute
You start on the horse, in the dark, above Fewa Lake. The sun turns Machhapuchhre (Fishtail) gold and you take control. After a minute of free riding, the game offers the mission to ABC. A glowing trail follows the real roads.

### The story
A momo seller sends you to a grandfather who never reached base camp. He gives you an old photo and a prayer flag. You ride to the trailhead, trek up, match the photo at ABC and tie the flag for him. The wind catches it.

## The rules

1. 60 frames a second on the owner's laptop. Under about 30, cut detail before adding anything.
2. One step at a time: build, test, commit, show. Every working step is a saved version we can go back to.
3. Keep the game state apart from the drawing code, so friends can join later. Simulation code never touches meshes, the page or sound.
4. Made-up business names only. Check new ones against real places in Pokhara.
5. Only art and sound we may use commercially. Nothing copied from other games or sites.
6. Map data: OpenStreetMap (roads, buildings) with credit shown in the game; real height data for the land.
7. Nepali lines are short, and the owner checks them before they count as final.
8. Voices are made once and saved as sound files. Never call a voice service while the game runs. Friends recording lines on a phone may beat a computer voice.
9. Cars you can drive and bikes come in step 9. Planes and VR stay hidden, not deleted.
10. Never spend money or sign up for a service without asking.

## The look and the life

- Hills in rows: near ones dark green and sharp, each row behind paler and bluer. The haze has the colour of the sky at the horizon. Bright, sharp snow peaks behind it all, and they catch the sun first. Fishtail must be clearly recognisable.
- Soft shadows, patchy blacktop, painted houses, overhead wires, Newari temples with tiered roofs and carved wood, prayer flags.
- A full day lasts about 30 minutes.
- People speaking short Nepali lines, dogs, cows, chickens, motorbikes, buses, birds, smoke. Nothing should stand still. Cafes and lights at night.
- Hooves, bells, wind and music.

## The map

- Lives in its own files, cut into pieces. Only what is near the player is loaded.
- The full-screen map shows all of Nepal. Everything outside the Pokhara and Annapurna region is locked and grayed out.
- Horse, car and motorbike icons show where you left them.

## The direction now (28 December)
- New work goes into Pokhara. The whole story to Annapurna Base Camp stays in the game. The old Kathmandu, Everest and sunset rides are hidden: add `#all` to the address to see them.
- It must not feel like a kids' game: nothing is painted on the road, no big arrow, no mission card. Directions live on the map, like on a phone.
- Players start anywhere they want. First person and third person. Paragliding from Sarangkot. A busy, talking Lakeside with small 3D cafes.
- No traffic (`TRAFFIC=false` in js/game.js) and no modern buildings: brick, tiled roofs, carved windows.
- Then sujal's ten steps, one at a time, saying after each what was added, how to test it and what could break: 1 Perlin terrain, 2 spline road, 3 blended ground, 4 water, 5 Poisson scatter, 6 wind, 7 sky, 8 clouds, 9 character and reins, 10 streaming. Keep it above 30 FPS; simplify what is too heavy and say so.

## The plan

| Step | What | It is done when |
| --- | --- | --- |
| 0 | Check the code, list the problems | The owner has the list and the plan for step 1 |
| 1 | Map files with real Pokhara, in pieces | You can ride from Lakeside to the Peace Pagoda with no stutter, and only nearby pieces are loaded |
| 2 | The real route to base camp | The trail follows real roads and paths all the way |
| 3 | Full-screen map of Nepal | It opens, zooms, shows your horse and grays out locked areas |
| 4 | Mountains, haze and shadows | It looks deep at dawn, midday and sunset, and Fishtail is recognised at once |
| 5 | Day and night, and the sunrise opening | The first minute plays as described above |
| 6 | Streets, houses and temples | A person from Pokhara recognises Lakeside |
| 7 | People, animals, traffic and sound | No view of Lakeside stands still or silent |
| 8 | Boats on Fewa Lake | You can row to Tal Barahi and back; other boats move |
| 9 | A car and a motorbike | Same key to get in and out. Roads only. A horse waits where the trail starts |
| 10 | Chapter 1 of the story | Momo seller, grandfather, photo and flag play from start to finish |
| 11 | Two friends riding together by link | Two computers see each other move smoothly |
| 12 | Photo mode, phone controls, a private test | A friend plays on a phone without help |
| 13 | The trek and the ending | You can walk the trail, match the photo and tie the flag |

Step 13 also holds: waterfalls, big hills, stone steps, wooden and stone homestays, trekkers, tourists and locals walking both ways, chickens; homestays as save points (rest, eat dal bhat, the game saves, you wake to a new view); snow that starts to fall near the top; danger from Himalayan black bears and snow leopards (tigers do not live up there).

## What exists today (version 39)

- Step 1, done: Pokhara is 6.4 by 6.4 km at true size, with 25,688 houses and 316 km of roads and paths: the whole of Fewa Lake, Damside, the Peace Pagoda, Khapaudi, Pame and Sarangkot. It is cut into 64 map files and loaded near the player only.
- Step 2, done: the full 86 km line. In Pokhara the trail follows Lakeside road, Hallan Chowk and the road to Zero Kilometer. Then three real stretches on the way: Nayapul to Birethanti, the Jhinu bridge to Chhomrong, and the Sanctuary up to ABC. A travel card covers the gaps.
- Step 3, done: the map of all Nepal (`THE BIG MAP`), made by `tools/nepal.py`. `worldIcons()` lists what the player left standing. The outline is Nepal's official one, with Limpiyadhura, Lipulekh and Kalapani.
- Step 4, done: the mountains around Pokhara are the real ones. `tools/panorama.py` looks at the height data in every direction from Lakeside and saves which way each point faces and how far it is (`maps/peaks.js`); `buildRange` lights it by the hour. `HAZE` is the one formula for distance: blue first, then the colour of the horizon. A negative `fog.near` switches it on. `SHADOW` is the size of the soft shadow area.
- Step 5, done: the 30 minute day, and the first minute. A new game begins on the hill path under the Peace Pagoda (`ZONES.lakeside.open`), in the dark. `OPENING` and `openingSim` run the clock fast until sunrise, `openingCamera` comes down behind the rider. Any key or tap skips it. The mission is offered after 60 seconds of riding.
- Step 6, done: `blacktop` lays the main road (two one-way halves each keep to their side) with kerbs and footpaths; smaller streets have patched tar; `shopSide` opens shops on houses beside those streets; `streetBits` are pots, tables and crates; some houses are old brick with tiled roofs (`old` in `housePart`). `HOLY` and `holyPlaces` put tiered temples (`newariGeo`) and monasteries (`gumbaGeo`) near their real spots. `state.guide` shows the glow down the hill in the first ride.
- Step 7, done: search for `= LIFE =`. `LIFE.list` holds plain records of walkers, motorbikes, taxis, vans, buses, dogs, cows, hens and goats; `lifeSim` moves them along the real streets (traffic keeps left) in a ring around the player, `lifeDraw` draws each kind with one instanced mesh (`lifeGeo` bakes a shape, `limb` is what swings). `lifeWant` says how many by hour and place. `LINES` are the short Nepali lines (the owner still has to check them). Birds, kitchen smoke, headlights, engine, voices, horns and animal sounds are there too. `tests/live.js` watches the street for you.
- Steps 8 and 9, done: search for `THINGS YOU CAN TAKE`. `PARK` holds plain records of rowing boats, cars and motorbikes; `state.veh` is the one you are in; E takes and leaves all of them (`takeVeh`, `leaveVeh`, `vehSim`). `roadAt` keeps wheels on roads, `landing` finds dry ground to step out on. The horse waits where you left it. They show on the big map. Other boats are records in `LIFE.list` (`boatSpawn`, `boatStep`).
- Step 10, done: search for `THE STORY`. `STORY` holds every line (Nepali and English), the steps and what is handed over; the owner still has to check the Nepali. `mission.step` and `mission.talk` are the state; `startTalk`, `nextLine`, `storySim` move it, `showTalk` and `talkCamera` draw it. The momo stall and the pipal tree stand by the lake (`byLake`). `CITY.tip` lets the glow end at a person instead of a street corner. `maps/photo.jpg` is the old photo: taken in the game at base camp, x 120, y 40, 2 m up, heading 119, pitch 9, 14:30 to 15:00. (Replaced in step 13: see THE ENDING.) Recordings go in `voices/<id>.mp3` with the id added to `VOICES`.
- Step 11, done: search for `RIDING TOGETHER`. Every player sends `netRecord()` 15 times a second; `netHear` keeps only numbers and a cleaned name; `friendAt` reads them 140 ms late, so movement is smooth; `friendFrame` draws the friend, their horse and what they drive. Two wires: `roomWire` (the `room` capability of the claude.ai page, for people the page is shared with who are signed in) and `tabWire` (two tabs of one browser, also used by `tests/friends.js`). A public website of our own needs a third wire with a small server; that is a later choice for the owner. Whoever joined first keeps the clock.
- Step 12, built (the private test with a friend is still the owner's to do): search for `PHOTO MODE` (C or the camera button; `state.mode` is 'photo', the world holds still, `photoFrame` moves the camera, `takePhoto` draws the picture, `savePhoto` uses the `downloads` capability on claude.ai and a normal download elsewhere) and `THUMB STICK` (`input.steer` is how far it leans; body class `touch` swaps the buttons for the stick). `tests/phone.js` checks both on three screens.
- Step 13, the ending, done: search for `THE ENDING`. `PLACE` is where the old photo was taken. `mission.end` = {phase, t, h}: match, there, tie, tying, wind; `endingSim` moves it, `endingCamera` and `showEnding` draw it. The words are in `STORY.end`. `gust` makes every prayer flag blow harder. If the land at base camp changes, take the photo again: `node tools/old_photo.js /tmp/raw.png && python3 tools/old_photo.py /tmp/raw.png maps/photo.jpg`. `cragMap` paints rock and snow on high ground, `lodgeTexture` gives the hills stone and wooden houses. `tests/ending.js` plays it.
- Step 13, homestays and saving, done: search for `HOMESTAYS AND SAVING`. `STORY.homes` lists them; `placeHomes` finds a flat spot, `buildHomes` adds porch, sign and host; `mission.rest` = {t, home} is the night's sleep. `saveRecord` is the one plain record that is saved: in localStorage, and on claude.ai also in the `db` capability under the player's own private path. Saved after every night, at the start of each stretch and after each story talk; `continueGame` and `putSave` bring it back. `tests/home.js` checks it.
- Step 13, the trail, done: `buildSteps` lays stone slabs on the footpaths near the trail; `findFalls` lets water run down the real slopes and keeps the four best waterfalls you can see from the trail, `buildFalls` draws them. Search for `BEARS AND SNOW LEOPARDS`: `WILD.a` is one plain record (rest, look, chase, leave, gone), `WILD_AT` says where. Slow riding or standing still is safe; running gets you caught, and you wake at a homestay. `tests/wild.js` checks it.
- All 13 steps are built. Left for the owner: a real test with a friend and on a phone, checking the Nepali lines, recording voices, and the later choice of a public website.
- **The map as a phone** (v22): `openWorld` draws at once from memory (`landPic`, `townLayer`); the picture of all Nepal joins when it has loaded, and never blocks. `worldTap` picks a place, `navTo` sets `state.nav`, `navTurn` finds the next bend, `drawCityMap` turns with you. Without a chosen place the map leads to the next part of the story. `goPlace` starts you anywhere in Pokhara.
- **First person** (v22): `state.eyes`, `eyesOn`, `eyesCamera`; `LOOK` is where the eyes point (drag, or the mouse after a click). V or VIEW. Test: `tests/nav.js`.
- **Voices** (v23): `voices/talk.js` holds every spoken line as a small recording; `tools/lines.json` is the list and `tools/voices.py` makes the file. In the game: `withClip`, `sayAloud` (the story), `hearVoice` (the street, by distance and side). Who says what: `LINES`, `CHATS` (people talking to each other) and `CALLS` (sellers). A new line needs a new recording; `tests/voices.js` checks that none is missing. Never a live voice service.
- **Busy Lakeside** (v23): `lakeside()` is true in the streets beside the lake; there `lifeWant` asks for more people, fewer when the game had to lower its detail.
- **Cafes** (v24): 20 along the real shore north of the palace grounds, five shapes and eight made-up names (`CAFES`, `cafeShapes`, `cafeSpots`, `buildCafes`, `cafeGuests`). Guests are the seated kinds `sitm` and `sitw`.
- **Floors** (v24): `addFloor` adds a deck, room or ramp above the ground; `floorSim` keeps `state.foot`, and `footY()` is where you stand. A wall with `hoof` stops only horses and wheels; one with `z0,z1` counts only on that floor. Test: `tests/floors.js`.
- **Houses** (v24; Pokhara changes from v39, see the building kit): never more than three floors, brick, ochre or whitewash, tiled roofs, carved wooden windows.
- **Ratna Mandir** (v25): King Mahendra's palace in its real grounds (`ESTATE`, `PALACE_AT`, from OpenStreetMap). `palaceShape` draws it and lists its walls, floors and lamps; `palaceGrounds` is the wall, gate, garden and lake house; `palaceSim` knows the room you are in and gives you first person indoors. Known from sources: finished 2015 BS for Queen Ratna, stone, mud and wood, three floors, eleven rooms, a lake balcony, cane furniture, high wall on the land side, a 38-room army building along the road. The room plan, colours and furniture are ours: replace them when sujal sends photos. Test: `tests/palace.js` walks every room.
- **Clearer ground** (v26): `closeUp(material,grass,amount)` adds grass blades and grit to tile ground, lanes and roads within 46 m (`closeTexture`, drawn once). `CARS` (true again since v34, sujal asked) shows the parked cars, `TRAFFIC=false` the traffic: hidden, not deleted, and `tests/drive.js` still drives the car. `friendsWork()` hides the friend buttons on a plain website until there is a join code.
- **Paragliding** (v27): a `wing` is one more kind in `PARK`. `state.fly` is the flight record (`h` height above the lake, `vz`, `bank`, `k` wing up, `on`, `down`), `flySim` moves it, `airAt` is the rising air (ridge wind and `THERMALS`), `wingDraw` and `flyingDraw` only draw. `footY()` and `altAt()` answer with the flight height. After landing the wing goes back to the hill (`wingHome`), and `callHorse()` (H, or E when nothing else is near) brings the horse. Test: `tests/fly.js`.
- **Step 1, terrain** (v28): the land is real height data, not Perlin noise; noise only varies colour and snow patches. `SNOW_BASE` gives the rock shader the real height, so snow starts near 4,500 m on every map.
- **Step 2, the road** (v29): `roadCurve` runs a centripetal Catmull-Rom curve through the mapped points (`r.c`), `levelRoads` smooths its height and levels the height grid under it at load (before houses are placed), `coverGround` lifts the road where ground would show through. `tests/map.js` can fail its first drawing-time check on a slow machine; `tests/voices.js` has a random crowd, so run it again before you believe one failure.
- **Step 3, splat mapping** (v30): `fieldMaterial` mixes grass, dirt and rock by slope; `cragMap` adds snow by height. `tri()` maps a texture from three sides so nothing stretches. `closeTexture` holds grass (red), grit (green) and rock (blue). `PLAIN` turns the three-sided mapping off at quality level 2.
- **Step 4, water** (v31): `mirrorFrame` draws a small second picture from under the lake every second frame (only objects with layer 1, see `mirrored()`); it stops at quality level 2 and the lake falls back to plain sky colours. `depthTexture` tells the shader how deep the lake is, for the see-through shore. The lake lies at height 0 (`LAKE_Y`); until v30 it was drawn 1.75 m too low.

- **v32 scatter**: `poisson(size,r,rnd)` (points never closer than r, never in rows) places rocks, shrubs and prayer-flag poles per 400 m tile in `buildDetail`; the dice are seeded from the tile so everyone gets the same land. `room()` keeps them off roads, houses, water and trees. `pineLand(x,y,h)` decides which of the mapped trees are pines (above 70 m over the lake, more of them higher up). `spaced()` does the same spacing rule in the mountain scenes. In Pokhara `spaced()` also thins the mapped trees to 3.5 m apart. Test: `tests/scatter.js`.

- **v33 wind**: `WIND` (GLSL) makes gusts that cross the land; `sway(material,'tree'|'grass'|'mast')` bends instanced plants on the graphics card, `plant(...,air)` uses it in the mountain scenes. `TURF`/`turfDraw` keep an 88 m square of real grass around the player in Pokhara (seeded per 8 m square, off roads, houses and water; half at quality level 2, none at 3 or when flying high). Tree shadows do not sway. Test: `tests/wind.js`.

- **v34 sky, cars, black top, potholes**: `AIR` (sun, glow, mist) is one set of uniforms shared by every three.js material through `oneOnly()`; `airlight()` makes haze glow towards the sun. The golden hour is slower (`GOLD_SPEED`), a day is still 30 min. All roads for wheels (kinds 0, 1, 2) in Pokhara are black top, footpaths (3) are not. `potsOf(t)` = potholes of a tile (part of the world record), `potMaterial` draws them as real holes, `JOLT` shakes the car. `cabin(paint)` = the inside of the car in first person. Tests: `tests/sky.js`, `tests/roads.js`.
- **v35 loading screen**: `js/cover.js` (loaded first, no game code) paints the cover with canvas and counts progress: `COVER.step(name,part)`, weights in `PARTS`, tips in `TIPS` (sujal still checks the Nepali). `boot()` runs its jobs one at a time so the bar can move, and draws every material once before the cover opens. Test: `tests/loading.js`.
- **Who you are (version 36)**: `js/hero.js` makes the person: six looks in `LOOKS` (Swaggy, Traditional, Trekker, Village hero, Biker, Monk), five colours each, jointed limbs, and `HERO.move()` for all movement. Feet are placed first and the knees follow, on a clock that runs by distance, so a planted foot never slides. In `game.js`, `ME` is you (it sits in `walkerG` on the ground and in vehicles, in `riderG` in the saddle), `SEAT` holds where hands and feet go in each vehicle, `heroFrame()` draws you last in the frame, `pickLook()` runs the choosing screen, and `perk(id)` is true for the look you wear. Perks that work now: trekker (longer sprint), village hero (longer gallop), biker (potholes slow less), traditional (greeted more). Swaggy and Monk say their perk comes later.
- **The horse (version 36)**: `HGAIT` gives stride length, time on the ground and footfall order at each speed; `horseMove()` plants the hooves the same way and tells the rider how to sit; `reinTo()` draws the reins from the fists to the bit. The horse is drawn at `HORSE` (0.86) of its model.
- **The start (version 36)**: a new game begins at `ZONE.begin`, on the main street, on foot beside the horse, at `START_HOUR`, and nothing moves without the player. `startScene(5,{on:true})` arrives in the saddle (tests use it). The old sunrise opening is still there: `startScene(5,{opening:true})`. On foot: `FOOT` walk, run, and a sprint that uses breath. The camera is on a spring (`CAM`, `spring()`).
- **Soft clouds (version 37)**: `js/clouds.js` walks rays through a three-dimensional noise and paints the clouds all the way round into a texture, a few columns each frame, then melts the new picture over the old one. The rays stop at the distance stored in the range picture, so clouds stand before and behind the peaks. `softEnv()` in `game.js` says when, how many and in how much detail: `softTier()` is 2 (full), 1 (simple; phones, and when the game first runs slowly) or 0 (off, when it still does). K or the pause card turns them on and off by hand (`SOFT.hand`, remembered). `tests/clouds.js` checks all of it.
- **Simpler far away (version 38)**: `LODS` holds everything with several degrees of detail and `lodFrame()` picks the degree a few times a second. `groundLevels` gives each square of mountain ground three lists of triangles (every point, every 2nd, every 4th) with skirts over the seams; `spreadOut` cuts woods into squares with a simple crown far away; `letGo` frees graphics memory for plants and shop fronts far behind you. Pokhara was already loaded and dropped in 400 m tiles (`THE MAP IN PIECES`). `bakeJoints` now also joins the parts of bridges, bears and snow leopards. Tests: `tests/far.js`, `tests/stream.js`.
- **The Pokhara building kit (version 39)**: `js/town.js` (`TOWN`) builds painted concrete houses up to five floors, with balconies, flat roofs, tanks, signs from `TOWN.SIGNS` (32 made-up shops, never twice on one house), awnings, parked bikes (full shape within 18 m, simple beyond) and wire bundles. It covers `TOWN.AREA` (Hallan Chowk) and spreads to the rest of Pokhara next; trek villages keep their own look. `crossings()` lays clean tar where streets meet. Mountains stand at true height (`maps/peaks.js`, made by `tools/panorama.py`; the clouds and the range share the scale `(el+1.6)/15.0`). Reference photos are for looking only. Test: `tests/town.js`.
- **The brief of 28 Dec 2026** (sujal's file) is the plan now: first fix the start (loading screen, choose a character, movement, mounting), one visual system at a time with numbers before and after, no new vehicles without sujal's OK. Look: clean, vivid blue days; purple and orange dusk with Newari brick, diyo lamps, flags and petals. All art original.

## How the code works

- `index.html` holds the page and the styles. `js/game.js` is the game, `js/three.js` the 3D library. `maps/` holds the map files; each one calls `MAP(name, data)` and is loaded with a script tag, so the game also runs from a plain folder. There is no build step: edit the files and reload.
- `tools/one_file.py` packs everything into one HTML file for people who want to double-click it.
- Player record: `state` with s, dx, rel, speed, mounted, mission. `worldClock.hour` is the shared time. `updatePlaying` moves things and calls `emitSim`; `handleSimEvents` does sound and messages.
- Real places use `ZONES` and `useZone`: s = metres north + S0, dx = metres east, rel = compass heading. `cityY(x,y)` is the ground height, `routeFrom` finds the way along streets to the current goal, `setGoal(x,y)` changes the goal.
- Pokhara is drawn in 400 m tiles. Search for `THE MAP IN PIECES`. `runTileJobs(3)` builds for at most about 3 ms in a frame; `TILE` holds the distances. Heights, streets and walls do not depend on what is drawn.
- `CHAPTERS`: 5 Pokhara, 7 Nayapul, 8 Chhomrong, 6 Sanctuary, 4 the short sunset ride. 0 to 3 are older rides. `STRETCHES` is the order of the mission.
- Search for: `MAP FILES`, `THE DAY`, `= SOUND =`, `THE REAL WAY TO BASE CAMP`, `THE REAL POKHARA`.
- `tools/pokhara.py` makes the Pokhara files, `tools/zone.py` the two valleys, from Overture Maps and Terrain Tiles downloads (`fetch_*.py`).
- `tests/` plays the game in a headless browser (Playwright): `ride.js` the whole mission, `stream.js` long rides across the map with timings, `drive.js` boats, car and motorbike, `live.js` street life, `friends.js` two players, `phone.js` photo mode and the thumb stick, `perf.js`, `look.js` pictures. A computer without a graphics card cannot measure real FPS: ask the owner for the number in the corner.
