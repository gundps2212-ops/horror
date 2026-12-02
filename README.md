# MIDNIGHT: THE CURSE — Web prototype
No Unity required. Node.js 18+ (prefer Node 22), npm, a WebGL browser.
Run npm install then npm run dev. Open the local URL printed by Vite.
Mobile testing: connect phone to same Wi-Fi, open the Network URL shown by Vite; allow Windows firewall access to private network if needed.
PC controls: WASD, mouse, Shift, C, F, E, Escape. Mobile: drag move/look and bottom buttons.
Recover 3 relics, survive timer, reach red exit. Seven procedural layouts and six ghost variants, all six in final chapter.
npm run build produces dist/ for static hosting. Native EXE and APK are not included.
This is an untested prototype with procedural mesh silhouettes and textures, not Granny-grade finished graphics. Authored 3D models, distinct architectural maps, voice acting, scripted cinematics and packaged builds remain future work.

## v0.3 — Awakening
Opening procedural bedroom cinematic (sleeping protagonist, knock, wake), flashlight pickup, seven connected narrative chapter cards, automatic Easy–Nightmare progression, score and checkpoint persistence, initial ghost grace period and revised procedural ghost anatomy/cloth/hair. Points: flashlight 50, relic 100, survival 10/sec capped at timer, one hiding bonus 50/chapter, escape 500, caught rolls back chapter points and deducts 100. Press Space or Skip intro to bypass cinematic. No external 3D assets; still requires browser/device testing.

## Sound and survival update
Original Web Audio synthesis: wind/drone, footsteps, heartbeat, knock, creaks, breath, distinct ghost cues with stereo panning, pickup and escape sounds. Volume slider and pause ambience. Easy chapters have 3 lives, middle chapters 2, final 1; hit cooldown, threat meter, objective guide for chapters 1–4, case journal (J or Journal button). No recorded screams/voices or actual audio files. Browser runtime not verified in the development environment.

## v0.5 Mansion & panic
Chapter 1 replaces random maze with connected ground-floor bedroom/living room/kitchen, a stair flight rising 3.4 m to an elevated wing with study/bathroom/storage, corridors and proximity-animated door panels. Player and ghost heights follow the stair slope; relics placed in specific rooms and guide follows grid waypoints. Exterior cinematic before bedroom awakening. Stronger synthesized audio, panic vignette/FOV/breathing and refined procedural ghost proportions. Remaining six maps retain previous layouts. Furniture and doors are decorative (grid-based wall collision); upper wing is laterally offset, not stacked over the ground floor. Real scanned character/architecture assets and browser performance testing remain outstanding.

## v0.6 — The Haunting
Mansion boundary wall panels now align to actual floors rather than solid grid cubes. Original 512px procedural color/bump textures, wood paneling, aged portraits, boarded windows, candles, scattered papers, irregular blood stains, richer exterior facade and revised ghost head surface geometry. Scripted first-chapter apparition: sound, left/right glance, turn back, reveal, scare and blood vignette, then return to normal AI. Increased sound gain with compressor. Still procedural art, not photorealistic scans or rigged GLB assets. Only chapter 1 has this room/scare redesign; browser play test pending.

## v0.7 — Real asset pipeline
Node 18+ (recommended 22). Run `npm run assets` once before `npm run dev` to download licensed 1K photo-based PBR maps and glTF furniture from Poly Haven and two distinct ghost GLBs. Binary files are local, not checked into Git; internet access is required for installation. The installer writes a manifest; the menu displays successfully loaded counts. Failed/missing assets use procedural fallback. Low/Medium/High graphics settings; existing story/levels remain. Only the woman and bride have selected third-party models; remaining ghosts are procedural. Model clips are used if embedded, otherwise movement is via AI transform, not skeletal locomotion. House architecture is still authored from grid geometry. No screenshot/runtime or remote binary verification was possible here. See public/asset-credits.txt.

## v0.8 — Storm & Survival
High preset adds SSAO postprocessing; optional Old Hall HDR environment and additional scanned props from the asset installer. Exterior rain, intermittent storm light and sound, first-person flashlight/hand placeholder with optional scanned flashlight prop, actual reflective bathroom mirror (medium/high) and a sound scare near it. Inventory (I) holds chapter relics, spare batteries and medicine; consumables restore battery/health. Chapter 1 requires a kitchen fuse puzzle before exit; the clue is visible in the puzzle. Chapter 1 still uses original architecture, no imported full house or separate basement/attic, and mirror event does not show a dedicated ghost reflection. No live rendering or device verification performed; assets require local download. Low preset avoids SSAO/reflection. Existing procedural fallback remains.

## v0.9 — Nightfall
Fixes missing Meshopt decoder required by CodeLove compressed GLBs. Menu reports loaded material/model names, HDR and failures. Optional `npm run assets -- --hd` requests 2K textures (1K fallback). Adds optional Crawler/Shadow GLBs with CC BY credits, worn bookshelf/telephone props, distinct connected layouts and themed props for chapters 2–7, ghost last-known-position pursuit, once-per-chapter scripted scare, mirror-only apparition through Reflector render hook, two ending choices and best score, FPS indicator. The room architecture and fallback models remain procedural; Doll and Keeper remain procedural. Animations depend on embedded clips. No binary download, Vite build or browser play test performed in the remote editing environment.
