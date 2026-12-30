# FELLKIN module contracts

Read `docs/DESIGN.md` first. Then the real code: `src/core/*`, `src/gfx/toon.js`, `src/actors/{animator,actor}.js`, `src/main.js`.
Vanilla ES modules, three r188 (`three`, `three/addons/...`), no other runtime dependency. No TypeScript.

## Ground rules
- **Own only your files.** Never edit another module's file or `src/core`, `toon.js`, `animator.js`, `actor.js`, `main.js`. If a shared file blocks you,
  put the exact change you need in your final report.
- Call other systems through `G` and only as specified here, defensively (`G.audio?.sfx?.('ui_move')`): others are being written at the same time.
  Inside boot, absent systems are silent proxies whose calls return `undefined`.
- The shared dev server is already running at http://localhost:5173 (no HMR). Do not start another on that port and never kill it. Test with your own page in
  `tests/harness/<yours>.html` plus a Playwright script using `tests/lib/browser.mjs`; close your browser. Never install packages.
- Keep checks short: under about a minute each; run independent ones in parallel, at most 2 browsers or 3 Blenders at once.
- Zero console errors or warnings. Dispose what you create. No per-frame allocation in hot paths. No `Math.random` for anything that must match between sessions
  (use `makeRng(seed)`).
- three r188 facts: `PCFShadowMap` is already soft (PCFSoft is gone), use `THREE.Timer` not `Clock`, `renderer.info.autoReset=false` (engine resets it).
- Performance budget at 1080p on a mid GPU: 60 fps minimum, ≤ 450 draw calls and ≤ 2.5 M triangles in the busiest view. Merge static geometry, instance repeats.
- Everything original: names, shapes, melodies, layouts, text. No other franchise's words anywhere, including comments.
- Code style: compact, readable, a comment only where the reason is not obvious.

## Shared context G (src/core/game.js)
`G.engine .input .assets .state .save .settings .env .fx .world .player .camera .npcs .roamers .battle .ui .menus .audio .story .dev .bus .cheats .mode`
Modes: `boot title world battle cutscene`, set with `G.setMode`. Input contexts (top of stack receives keys): `title world battle dialog menu dev`.
Push on open, pop on close, in a `try/finally`.
Bus events: `mode{mode,prev}` `settings` `ready` `saved` `beforeSave` `zone{id,name,prev}` `space{id}` `weather{name}` `hour{h}` `party` `bag` `money` `caught{fellkin}`
`crest{id}` `flag{name,value}` `quest{id,text}` `battleStart{kind}` `battleEnd{outcome}` `step{surface,run}` `level{fellkin}` `evolved{fellkin,from}`.

## Environment — src/gfx/environment.js `class Environment` (G.env)
- `setHour(h, seconds=0)`, `hour`, `dayLength` (24 min real time per day; advances only in mode world), `isNight`.
- `setWeather(name, seconds=6)` name ∈ sunny overcast rain fog storm snow; `weather`; `autoWeather` boolean (zone-based changes every 4-7 min; snow only on Rimefell unless forced).
- `setPreset(name, seconds=0.6)` ∈ outdoor interior stadium den; `surge(level0to1, seconds=1.2)` claret-and-amber thunderheads (Surge look), works over any preset.
- `sun` (DirectionalLight), `hemi`, `fog`; shadow frustum follows `focus` (Vector3, set by camera/battle), texel-snapped. `update(dt)` also drives every `toonGlobals` uniform.
- `lightning(strength)` flash + `G.audio.sfx('thunder')`. `wind` Vector2.
- `gfx/sky.js` sky dome (gradient, painted cumulus with lit/shadow sides, sun disc, moon, stars, cloud drift), `gfx/water.js` `makeWater({size|geometry, kind:'lake'|'sea'|'river'})`,
  `gfx/post.js` `class Post(engine, settings){render(dt), setSize(w,h,pr), set({bloom,vignette,saturation,warmth,surge,flash,fade,letterbox,blur})}` (MSAA half-float target, bloom, grade, subtle vignette; output sRGB),
  `gfx/textures.js` `tex(name)` → tiling CanvasTexture, 1 unit of UV = 1 metre: brick, brick_dark, stone, drystone, cobble, thatch, slate_roof, tile_roof, timber, plaster, planks, grass, path, sand, rock, snow, moss, pitch, metal, crowd… (painterly, low contrast, tone-on-tone).
## FX — src/gfx/particles.js `class Particles` (G.fx)
`burst(name, pos, {color, scale, dir, count})` pooled GPU sprites: dust leaf petals spark ember splash bubble snow star smoke heal levelup gild impact shock captureStars ring confetti mist.
`emitter(name, target|pos, opts)` → `{stop()}`; `beam(from,to,{color,width,ms})`; `trail(object3D,{color,ms})`; `decalRing(pos,{color,ms,size})`. Clear, sparse and readable; no additive soup.

## World — src/world/world.js `class World` (G.world)
- `heightAt(x,z)`, `normalAt(x,z,out)`, `waterDepth(x,z)` (>0 in water; water level y=0), `slopeAt`, `biomeAt(x,z)` ∈ meadow lakeshore wood ruins snow quarry coast lane village city water, `surfaceAt` ∈ grass path stone sand snow wood water,
  `zoneAt(x,z)` → `{id,name,sub}`: thistlecombe, lane, wold (with sub-areas mereside, hobwood, abbey, slateteeth, rimefell, mastoak), brasswick, gullhaven; emits `zone`.
- `inTallGrass(x,z)`; `space` 'overworld' or interior id: barn wayside provisions mossgate_maze gullhaven_sluice mossgate_pitch gullhaven_pitch den.
- `await goto({space,x,z,yaw}, {fade=true})` moves player and camera, swaps visible space, sets env preset. `spots` named places `{id:{space,x,z,yaw,label}}` incl. all dev-teleport targets:
  village wold city gym1 gym2 den home barn wayside_brasswick wayside_gullhaven oak abbey. `landmarks` for the map: `[{id,name,x,z,icon,travel:boolean}]`.
- Collision `collide(pos, radius, {water:boolean})` mutates pos to a legal place and returns `{hit, ledge:{to:Vector3}|null}`; `addCollider({type:'circle',x,z,r}|{type:'box',x,z,hx,hz,yaw}, space)` → remove(); `rayGround(from,to)` camera helper → distance 0..1.
- Interactables: `addInteractable({pos|object, radius=2, label, onInteract, enabled}, space)` → remove(). World picks the nearest in front and calls `G.ui.prompt(label)`; the player module calls `tryInteract()` on E.
- `arena(kind, pos, yaw)` → `{center:Vector3, yaw, floor(x,z), half: 7, kind, release()}`: finds a flat dry clearing near pos for field fights and hides grass within the ring; for `mossgate|gullhaven|den` returns the built stage.
- `dens`: `[{id,x,z,stars,active,setActive(b)}]`. `setCrowd(energy0to1)`, `scoreboard({home,away,homeHp,awayHp,text})` for stadiums. `grass.setPush(list)` bends blades round actors.
- Files: `world/layout.js` (data), `terrain.js`, `collision.js`, `scatter.js`, `grass.js`, `settlements.js`, `interiors.js`, `stadium.js`, `challenges.js`, `dens.js`. Settlement/interior/stadium modules export
  `build(world)` (async) → `{group, update?(dt)}` and are called by world.js if present (`import.meta.glob`).
- GLB props: `public/models/props/<name>.glb`, static, +Z front, origin at ground centre, materials named after `tex()` names (optionally `name#RRGGBB` tint), `glow_*`, `plain_RRGGBB`. Load via `world/props.js` `prop(name)` which swaps in toon materials and merges by material; `placeInstances(name, [{x,y,z,yaw,s}])`.

## Player, camera, NPCs, roamers — src/actors
- `Player` (G.player): `actor`, `pos` (Vector3), `yaw`, `speed`, `state` ∈ foot bike raft hop scripted, `teleport(x,z,yaw)`, `freeze()/unfreeze()` (counted), `walkTo(x,z,{run})`→Promise, `setLook('wren'|'rowan')`, `face(target)`.
  walk 3.2, sprint 6.4, bike 13 m/s (flag `bike`), raft on water with flag `raft`. Leaves dust/footstep events. Jump is a small hop; ledges auto-hop one way.
- `CameraRig` (G.camera): orbit follow (drag/arrows/wheel, smoothed, terrain and wall aware, gentle auto-recentre while moving), `mode` 'follow'|'free'|'script'; `script(fn(t,cam,dt),ms)`→Promise, `shot({pos,look,fov},ms,ease)`→Promise, `shake(amount,ms)`, `release(ms)`, `yaw`,`pitch`.
- `Npcs` (G.npcs): `spawn(def)` `{id,model,space,x,z,yaw,wander,pose,label,talk:async(npc)=>{},trainer?}` → npc `{actor,pos,walkTo,face,say,remove}`; `get(id)`; trainers with line of sight stop you with a "!" and walk over.
  LOD: beyond 60 m update every 3rd frame, beyond 110 m hide.
- `Roamers` (G.roamers): visible wild fellkin by biome/hour/weather from `data/encounters.js`; budget 18 near player; behaviours wander, graze, sleep, flee, curious, aggressive chase, fly circles; giants visible from far; `spawn(id,{level,gilded,x,z})`; contact → `G.battle.start`. Rustling patches in tall grass for hidden encounters. Respect `G.cheats.noEncounters`. `clear()`.

## Data — src/data
`types.js` TYPES, `effect(atkType, defTypes[])`, TYPE_COLORS · `creatures.js` CREATURES[id] `{id,num,name,types,base:{hp,atk,def,spa,spd,spe},learn:[[lvl,moveId]],evolve:{to,level}|null,catchRate(3-255),xpYield,growth,height,weight,habitat,blurb,cry:{pitch,shape},rarity,boss?}`
· `moves.js` MOVES[id] `{id,name,type,kind:'phys'|'spec'|'status',power,acc,pp,prio,effect?,fx:{shape,...},contact,blurb}`; surge moves SURGE_MOVES by type · `items.js` ITEMS[id] `{id,name,kind:'orb'|'heal'|'cure'|'xp'|'key'|'treat',price,blurb,value}`
(orbs: orb_copper x1, orb_silver x1.5, orb_gilt x2, orb_dusk x3 at night/dens; tonic 40hp, strong_tonic 100, full_tonic, revive_bell, balm cures, xp_s/m/l candies, elixir) · `trainers.js` TRAINERS[id] `{id,name,title,model,team:[{id,level,moves?}],lines:{intro,win,lose,ace},ai:0-2,money,surge?,crest?}`
· `encounters.js` `ENCOUNTERS[biome]=[{id,min,max,w,time?,weather?,giant?}]`, DENS table.

## Battle rules — src/battle (pure, Node-testable, no THREE/DOM)
- `fellkin.js`: `createFellkin(id, level, {gilded,moves,ivs,rng})`, `calcStats(f)`, `gainXp(f, amount)` → `[{level,learn:[moveId],stats}]`, `canEvolve(f)`, `evolve(f)`, `heal(f)`, `xpFor(level,growth)`. Instance: `{uid,id,nick,level,xp,hp,stats:{hp,atk,def,spa,spd,spe},ivs,moves:[{id,pp}],status,gilded,met}`.
- `core.js` `class BattleCore({kind,party,foes,trainer,weather,surge:{player:boolean,foe:boolean},rng,cheats,allies})`:
  `begin()` → events; `turn(action)` → events; `replace(index)` → events after your fellkin faints; `actions()` legal options; `state` readable.
  Action: `{type:'move',index,surge?:boolean} | {type:'switch',index} | {type:'item',id,target} | {type:'orb',id} | {type:'run'}`.
- Events, played strictly in order: `text{text}` `send{side,index,f}` `recall{side}` `move{side,move,surge,ally?}` `miss{side}` `damage{side,amount,from,to,max,eff,crit,cause?}` `heal{side,from,to,max}` `stage{side,stat,delta}` `status{side,status}` `cure{side}`
  `weather{weather,turns}` `faint{side}` `surge{side,on,hp,max}` `shield{broken,left,total}` `orb{id,wobbles,caught}` `xp{index,amount,from,to}` `level{index,level,stats,learn}` `need{what:'replace'|'learn',index,move}` `reward{money,items}` `end{outcome}`.
  side is 'me' or 'foe'. Surge: 3 turns, HP x1.6 (current and max, proportional), moves become the type's surge move with a side effect (weather/stat/terrain), once per battle per side.
  Raid: foe permanently surged, HP x4, shield segments (3-5) that absorb hits, 3 allies act each turn, 10-turn limit, then a single catch chance with a big bonus.
  Capture: rate = catchRate·orb·status·(1−⅔·hp%) → p per wobble; three checks. `cheats.catchAlways` forces success.
## Battle show — src/battle/battle.js `class Battle` (G.battle)
`await start({kind:'wild'|'trainer'|'raid', foes, trainer, arena:'field'|'mossgate'|'gullhaven'|'den', pos, yaw, canRun=true, music, stars})` → `{outcome:'win'|'lose'|'run'|'caught', caught}`. Owns mode `battle`, camera, actors, FX, and writes results into G.state. `active` boolean.
Helper files: `director.js` (event player), `cameras.js`, `movefx.js`, `orbthrow.js`, `surgeshow.js`, `evolution.js` (`await evolveScene(fellkin)`), `stage.js`.

## UI — src/ui (DOM in #ui; root is pointer-events:none, panels opt in)
`tokens.css`/`kit.js` hold the design tokens and helpers (`el(tag,cls,html)`, `card`, `list` with keyboard+mouse focus, `typeChip`, `hpBar`, `icon(name)` inline SVG set, `portrait(speciesId,{gilded,size})` → cached live-rendered canvas).
`class UI` (G.ui): `loading(p,label)`, `loadingDone()`, `prompt(label|null)`, `say(lines, {speaker,portrait,auto})`→Promise, `choose(prompt, options, {cancel})`→Promise index (−1 cancel), `ask(prompt,default,max)`→Promise string, `toast(text,{icon})`, `banner(title,sub)`, `fade(alpha,ms,color)`→Promise,
`letterbox(on)`, `hud(on)`, `quest(text)`, `titleScreen()`→Promise 'new'|'continue'|'settings', `starterPick(ids)`→Promise id, `newGame()`→Promise {name,look}, `credits()`;
`battle`: `begin(info)`, `bars(side,{name,level,hp,max,status,types,gilded,xp,surge,shield})`, `hp(side,from,to,max,ms)`→Promise, `message(text,{wait})`→Promise, `command({f,actions,canSurge,...})`→Promise<Action>, `moveCard`, `popup(worldPos,text,kind)`, `strip({turn,weather,surge})`, `versus(trainer)`→Promise, `results(...)`→Promise, `end()`.
`class Menus` (G.menus): `open(tab)`→Promise on close; tabs party bag guide map save settings; plus `shop(stock)`, `storage()`, `learnMove(f, moveId)`→Promise slot|−1, `summary(f)`, `pickParty({title,filter})`→Promise index|−1.
`class DevPanel` (G.dev): F2 only.

## Audio — src/audio/audio.js `class AudioSystem` (G.audio)
WebAudio, all synthesised. `sfx(name,{vol,pitch,pan})`, `cry(speciesId,{pitch})`, `music(track|null,{fade})`, `ambience(name|null)`, `crowd(level0to1)`, `sting(name)`, `toggleMute()`, `volumes({master,music,sfx})`, resumes on first gesture. Default music ≤ 0.22.
Tracks: title village lane wold wold_night city interior battle_wild battle_trainer battle_gym battle_surge raid victory final sorrow.
Sfx: ui_move ui_ok ui_back ui_open ui_error text_blip step_grass step_path step_stone step_wood step_snow step_water jump land bike_bell bike_roll door hit hit_strong hit_weak crit faint throw orb_open orb_wobble orb_click capture escape heal level xp evolve_start evolve_done surge_start surge_end surge_hit shield_break
beam fire water leaf zap ice rock wind shadow fairy punch metal roar thunder rain splash whistle crowd_cheer crowd_gasp crest item money save pickup rustle alert.

## Story — src/story/story.js `class Story` (G.story)
`title()`, `newGame()`, `continueGame()`, quest text, cutscenes, trainer battles, gyms, dens, whiteout. `setFlag(name,v)`, `flag(name)`, `setQuest(id)`. NPC cast and lines in `story/cast.js`, scenes in `story/scenes.js`.

## Models (Blender) — see blender/fellkit.py, blender/creatures/clovub.py, blender/humans/{_base,wren}.py
Build and photograph: `node tools/models.mjs creatures/<id> ... --shoot [--face] [--gilded]` → `compare/models/<id>.png` (in the game's shader, with walk/run/attack/special/hit/faint/cheer/surge poses).
Bones by gait. quad: hips chest neck head jaw crest earL1/2 tail1..6 legFL1..3 legFR legBL legBR · biped: hips chest neck head jaw armL1..3 legL1..3 tail1..6 · bird: + wingL1/2 legL1..3 · hop: legL1..3 (big hind) legFL1/2 or armL1/2 · float: hips chest head armL1/2 legL1/2 wingL1/2
· slither: hips(foot) chest neck head seg1..seg10 stalkL/R armL1 · crawl: footL1..4 clawL1/2 stalkL/R · human: hips spine chest neck head jaw mouth armL1 armL2 handL legL1 legL2 footL. `dyn_*` chains get springs (hair, scarves, ribbons, capes). Extra: finL antL1/2 tailB1..n.
Budgets (triangles): creature ≤ 9k (boss ≤ 16k), hero human ≤ 15k, ensemble human ≤ 9k.
