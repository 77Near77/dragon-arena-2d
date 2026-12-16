<div align="center">

🌐 **English** | [Português (BR)](README.pt-BR.md)

# 🐉 DRAGON ARENA 2D

### High-Speed 2D Aerial Anime Arena Fighter & Modular Open-Source Engine

[![Version](https://img.shields.io/badge/Version-v17.2-ff6b00?style=for-the-badge)](https://github.com/77Near77/dragon-arena-2d)
[![Status](https://img.shields.io/badge/Status-Active_Development-2ea44f?style=for-the-badge)](#-public-roadmap--development-status)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero_(Vanilla_JS)-f7df1e?style=for-the-badge)](#architecture)
[![PWA Ready](https://img.shields.io/badge/Mobile-PWA_%26_Multi--Touch-8a2be2?style=for-the-badge)](#platforms--controls)

### [▶ PLAY LIVE IN BROWSER (PC & MOBILE)](https://77near77.github.io/dragon-arena-2d/)

*English Documentation • [Read Modding & Conversion Guide](MODDING_GUIDE.md) • [Report a Bug / Suggest Idea](https://github.com/77Near77/dragon-arena-2d/issues)*

</div>

---

## 🚧 Project Status & Note from the Creator

> **This project is actively under development!**  
> Dragon Arena 2D is my first game development project, built both as a passionate tribute to *Dragon Ball* and as a hands-on study in game architecture, UX, and programming. **I am not done yet** — I will continue rolling out major UI/UX, visual, audio, and online multiplayer updates, as well as fixing bugs reported by players.  
>
> Found a bug, balance issue, or layout glitch on desktop or mobile? Please open an **[Issue](https://github.com/77Near77/dragon-arena-2d/issues)** — your feedback directly shapes upcoming patches!

---

## ✨ Key Features

- **86 Playable Fighters across 13 Races:** Saiyans, Androids, Humans, Majins, Galactic Mutants, Shin-jin (Kais), Icejins, Namekians, Gods of Destruction, Demons, Shadow Dragons, Angels, and Tuffles — each with unique racial passives and `K` secondary attacks.
- **5 Balanced Combat Classes:** *Duelist*, *Warrior*, *Ki Mage*, *Juggernaut*, and *Tactician*, each with situational combat bonuses and AI behavior profiles.
- **High-Speed 360° Aerial Combat:**
  - 4-hit melee combos (`J`) with special/heavy cancels (`J → I`, `J → U`)
  - Close-range Aerial Throws & Guard-Breaking Heavy Attacks (`U`) with unique racial/character signatures
  - **Combo Breaker / Z-Escape (`L` during hitstun):** Spend `22 Ki` after taking 2+ consecutive hits to shockwave-reset neutral
  - **Beam Clashes (`I` vs `I`):** Counter-beam alignment and rapid button-mash energy struggles
  - **150ms Perfect Parry & Ki Deflect (`Shift`):** Timed blocks that nullify damage, boost counter-attacks, and rebound Ki blasts back to the shooter (`2×` speed, `+25%` damage)
  - **Power Clash (`U` vs `U` in `1.2s`), Melee Clashes, Dragon Pursuit & Z-Vanish Wars:** Simultaneous heavy clashes, punch exchanges, mid-flight knockback pursuit (`10 Ki`), and up to 2 counter-teleport chains
  - **Multi-Bar Health (`1–5 HP Bars`) + Dynamic Timer (`60s + 30s per extra bar`):** Configurable in the *"⚙️ Match Rules"* drawer for longer, dramatic fights (with manual `Infinito` option)
  - **Linear & Branched Transformations (`O`):** Hold `O + J / K / U` to pick forms mid-flight (Super Buu absorptions, Goku/Vegeta God/Blue branches)
  - **In-Combat Fusions (`Hold O + Q`):** Trigger *Metamoru* or *Potara* fusions live during `2v2` battles
- **8 Game Modes:**
  - **Story Mode:** 8 Sagas & Categories (*Classic*, *Saiyan*, *Frieza*, *Cell*, *Majin Buu*, *Super*, *GT*, and *Movies & Specials*) with staircase difficulty and JSON save export/import
  - **1v1 Versus:** `P1 vs CPU` & Local `P1 vs P2`
  - **Simultaneous 2v2:** Real 4-fighter chaos (`P1 + AI vs 2 CPUs`, `2P Co-op vs 2 CPUs`, or `CPU vs CPU`) with target Lock-On (`Q`)
  - **Dragon Ball Hunt 2.0:** Search destructible crates/rocks (avoiding fake decoys!), track signals with Bulma's Circular Radar, and summon *Shenron* or *Porunga* for 3 tactical wishes
  - **Tournaments 2.0:** 5 classic bracket formats (8/16/32 entrants) with hybrid MVP awards
  - **Practical Training Mode:** 6 jargon-free guided categories (*Movement & Dodge*, *Combos & Heavy*, *Defense & Counter*, *Ki & Beam Clashes*, *Transformations & Fusions*, *Dragon Balls & Items*) with live objective completion + free sandbox sparring, persistent Rematch Scoreboard, and shareable 800×450 PNG **Victory Card**
- **In-Game Localization (`PT-BR` / `EN`), Internal Compendium Wiki & Unified Career Profile (`v16.3a – v16.3b`):**
  - Instant language switcher in the Main Menu & Pause screen + searchable 5-tab **Dragon Arena Compendium** (*13 Races*, *5 Classes*, *Moves & Mechanics*, *86-Fighter Catalog*, and *✨ What If...?*).
  - **Unified Career Profile (`da_profile_v1`):** Tracks win rate, streak, favorite/lethal fighters, favorite arena & player archetype, all-time records, **Brotato-style Difficulty Seals** (`bronze`/`prata`/`ouro`/`rubi` on Selection cards), and a compact **`DA-PROFILE-...` Cross-Device Code (PC ↔ Mobile)** + `.json` export/import.
  - **Story Mode "Tenkaichi Tournaments" Tab:** Replay 8 classic tournament finals with free **Side A / Side B** selection and per-side completion.
  - **Unlockable `"✨ E Se...? (Fanbase / Non-Canon)"` Roster:** 6 bonus fighters (*Zaiko / Xicor*, *Majin Broly*, *Goku Black Rosé Kaioken*, *Gohan SSJ4*, *Vegeta Ultra Ego*, *Raditz SSJ*) unlocked via Hard-difficulty achievements (or toggled via Free Mode in the Profile).
- **Anime-Style BGM, Tournament Announcer & Bilingual Saga Narrator (`v16.4`):**
  - **Per-Menu & Per-Arena BGM (`BGM_TRACKS`):** Smooth `0.6s` crossfades between `menu` and all 8 arenas (`assets/audio/bgm/`), with optional procedural ambient synth fallback or clean silence when `.mp3`/`.ogg` files are absent.
  - **Tournament Announcer & Saga Narrator (`VOICE_CLIPS` — Suno & ElevenLabs Ready):** Bilingual (`PT-BR` / `EN`) combat callouts (`fight`, `ko`, `beam_clash`, `power_clash`, `combo_breaker`, `shenron`, `victory`) and Story Mode saga intros (`assets/audio/voice/`), with automatic ~35% BGM ducking, anti-spam cooldowns, and auto-silence at `2x`/`4x` Spectator speed.
  - **3-Channel Independent Audio Mixer (`da_audio_v1`):** Separate **Music (BGM)**, **Voices & Narrator**, and **Sound Effects (SFX)** sliders, Story Narrator toggle, and quick preview buttons in both the Main Menu (`🔊 Audio & Music`) and Pause screen, plus `100%` procedural Web Audio SFX fallback.
- **Anime 2.5D Art Direction, Historical Story Stages & Custom Sprite Sheets (`v16.5`):**
  - **2.5D Vector Art Upgrade:** Dynamic velocity/combat lean (`computeFighterLeanAngle`), crisp 2-tone cel-shading across fighters and parallax arenas, reactive facial expressions (`focused`, `effort`, `intense`, `pain`), and layered cel-shaded auras.
  - **7 Faithful Story Mode Historical Scenes (`STORY_SCENES`):** Dedicated backdrops, ground layers, and BGM pairings for *Korin Tower* (`torre_karin`), *Snowy Muscle Tower* (`torre_musculo`), *Planet Vegeta Orbit* (`orbita_vegeta`), *Tree of Might* (`arvore_sagrada`), *New Planet Vegeta* (`novo_vegeta`), *Crystal Dimension* (`dimensao_janemba`), and *Other World Celestial Arena* (`arena_outro_mundo`).
  - **Optional Sprite Sheet Support (`window.DA_CUSTOM_SPRITES` / PixelLab):** Plug in per-fighter sprite sheets with state-mapped animations and automatic fallback to the procedural 2.5D vector engine.
- **Developer Lab (`dev-lab.html`):** Standalone 60Hz simulation & engineering suite featuring headless batch balance testing, Race × Class matrices, CSV telemetry export, QA Integrity Auditor, plus live **Visual Hitbox Inspector & Frame Stepper** (`1/60s`) and **AI Brain X-Ray** (`aiDebug` live decision tracer).
- **Serverless Online Multiplayer (`v17.0` — `1v1 Online` & `2v2 Co-op Online`):**
  - **Visual Online Lobby (`#onlineLobbyModal`):** Create or join WebRTC Peer-to-Peer rooms (`rede.js` + PeerJS `1.5.4`) using a 5-letter room code or one-click `?room=XXXXX` invite links directly on GitHub Pages.
  - **Live Simultaneous Fighter & Rule Sync:** Real-time `ping` (ms) readout, live fighter previews, Host-controlled rules (Arena, `1–5` HP Bars, Dynamic Timer, Drops, `2v2` CPU Difficulty), Guest `"I'm Ready!"` lock, **Online Rematch** (`rematch_request`), and **Return to Online Lobby** (`return_lobby`) without dropping the P2P session.
- **Optional Supabase Cloud Sync & Anonymized Match Analytics (`v17.2`):**
  - **100% Guest Mode Preserved:** Plays immediately offline and over `file://` without login or console errors when `DA_CLOUD_CONFIG` keys are empty.
  - **Cross-Device Sync (`PC ↔ Mobile`):** Optional e-mail/password account inside `#profileModal` using native `fetch()` (`nuvem.js`) to safely merge Career Profiles (`da_profile_v1` seals, What-If unlocks, records) and Story progress with `public.player_profiles`, plus anonymized post-match telemetry to `public.match_analytics` (`supabase/schema.sql`).

---

## 🎮 Platforms & Controls

Runs directly in any modern browser (**Desktop**, **Gamepad API**, and **Mobile Multi-Touch PWA**). On mobile, open the [live link](https://77near77.github.io/dragon-arena-2d/) in landscape mode and tap **"Add to Home Screen / Install"** for fullscreen offline play.

| Action | Default P1 Key | Gamepad | Combat Notes |
| :--- | :---: | :---: | :--- |
| **360° Flight / Move** | `W A S D` | Left Stick / D-Pad | Full omnidirectional flight (iconic vehicles for non-flyers) |
| **Melee Combo (4-Hit)** | `J` | `A` / Cross | 3rd & 4th hits cancel into `I` or `U`; 10-hit combo slams to ground |
| **Secondary Ki / Racial** | `K` | `X` / Square | Ki Blast, Majin Elastic Punch, Death Beam, or Hakai Orb |
| **Grab / Heavy Attack** | `U` | `B` / Circle | Tap close (`<= 108px`) for Aerial Throw; hold (`>= 170ms`) to break guard |
| **Special / Ultimate** | `I` | `Y` / Triangle | Tap for Special (or Counter-Beam Clash); hold (`50+ Ki`) for Ultimate |
| **Transform / Resource** | `O` | `RT` / `R2` | Tap to ascend; hold `O + J/K/U` for branched forms; `O + L` to revert |
| **Lock-On / 2v2 Fusion** | `Q` | `Select` | Tap `Q` to switch target in `2v2`; hold `O + Q` to fuse compatible allies |
| **Z-Vanish / Dash / Escape** | `L` | `RB` / `R1` | Tap to teleport behind foe (`12 Ki`); hold to Dragon Dash; tap in combo (`22 Ki`) to **Combo Break** |
| **Charge Ki** | `Space` | `LT` / `L2` | Restores Ki; also triggers **Air Recovery** (`10 Ki`) when knocked down |
| **Guard / Perfect Parry** | `Left Shift` | `LB` / `L1` | Tap within `150ms` of impact for **Perfect Parry**; holding drains Guard (`Guard Decay`) |
| **Pause / Mute / Help** | `Esc` / `M` / `H` | `Start` | Audio controls, custom key remapping (`60%/TKL/100%`), and move list |

---

## 🗺️ Public Roadmap & Development Status

Here is what is already live and what I am building next:

### ✅ Completed Milestones
- [x] **`v15.0 – v15.5b`:** Full 86-fighter canonical roster across 13 races, Movies & Specials saga, compact keyboard PvP remapping, responsive Multi-Touch mobile controls (Left/Right-handed), and installable PWA support.
- [x] **`v16.0`:** Open-source release (`MIT`), initial documentation, modding template, and GitHub Pages deployment.
- [x] **`v16.1`:** Human vs. CPU combat polish (**Combo Breaker** in `L`, calibrated `108px` grab range with startup window, humanized AI reaction delay, staircase Story Mode difficulty, impact *hitstop*, non-intrusive body Ki/Guard cues, and clean descriptive Fighter Selection cards).
- [x] **`v16.2` — UI/UX Overhaul, Multi-Bar HP & Fluid Combat Clashes:**
  - Clean 4-pillar Main Menu (*Story*, *Battle*, *Tournaments*, *Practical Training*) + utility bar, Saga filter tabs, collapsible *"⚙️ Match Rules"* drawer, scrollable Story Mode on mobile, touch-aware UI, and landscape orientation guard.
  - **Multi-Bar Health System (`1–5 HP Bars`) + Dynamic Timer (`60s + 30s per extra bar`)** for longer, dramatic battles without breaking damage math.
  - **Power Clash (`U` vs `U` in `1.2s`)**, simultaneous Melee Clashes, Dragon Pursuit follow-ups, Z-Vanish Wars (up to 2 exchanges), moving Ki Deflects, and temporary ground craters.
  - Modular **Practical Training** in 6 jargon-free categories + Smart Hints + persistent **Rematch Scoreboard** & shareable **Victory Card** (`800×450` PNG).
- [x] **`v16.3a` — In-Game Localization (`PT-BR` ↔ `EN`) & Internal Compendium Wiki (`4 Tabs`):**
  - Full `PT-BR` / `EN` dictionary (`IDIOMAS`) + `window.DA.t()` / `setLanguage()` with quick toggle in the Main Menu & Pause overlay, translating menus, rules, races, classes, combat callouts, Smart Hints, Victory Card, and Story Mode intros.
  - Searchable **`Compêndio Dragon Arena`** modal accessible from both the Main Menu (*Wiki & Training*) and the Pause menu with 4 tabs: **13 Races**, **5 Classes**, **Moves & Mechanics**, and **Fighter Catalog (86 fighters)**.
- [x] **`v16.3b` — Unified Career Profile (`PC ↔ Mobile`), Brotato Seals, Story Finals & `"What If...? (Fanbase)"` Unlockables:**
  - Unified Career Profile (`da_profile_v1` with `#profileModal`, curiosities, all-time records, `.json` backup, and compact **`DA-PROFILE-...` PC ↔ Mobile transfer code**).
  - **Brotato-style Difficulty Seals** (`bronze` / `prata` / `ouro` / `rubi`) rendered on Selection cards & Profile (preserving clean visuals in combat arena).
  - **9th Story Mode Tab ("🏆 Torneios Tenkaichi Budokai")** with free Side A / Side B choice and individual per-side completion.
  - **6 Unlockable `"✨ E Se...? (Fanbase / Non-Canon)"` Fighters** + **QA Integrity Auditor** inside [`dev-lab.html`](dev-lab.html).
- [x] **`v16.4` — Anime-Style BGM, Tournament Announcer, Saga Narrator & 3-Channel Audio Mixer:**
  - `BGM_TRACKS` & `VOICE_CLIPS` catalogs in [`dados.js`](dados.js) with `0.6s` crossfades between Menu and Arenas, ~35% BGM ducking during voice lines, bilingual (`PT-BR` / `EN`) announcer & Story Narrator, `2x`/`4x` Spectator auto-silence, and silent procedural fallback when external `.mp3` files are absent.
  - Independent **BGM / Voices & Narrator / SFX** sliders persisted in `da_audio_v1`, plus `window.DA_CUSTOM_AUDIO` and `window.DA_CUSTOM_VOICE` modding hooks.

- [x] **`v16.5` — Anime 2.5D Art Upgrade, Historical Story Stages, Sprite Sheet Hooks & Dev Lab Inspectors:**
  - Dynamic velocity/attack lean, 2-tone cel-shading, dynamic facial expressions (`focused` / `effort` / `intense` / `pain`), and layered cel-shaded auras in [`render.js`](render.js).
  - 7 faithful Story Mode historical scenes (`STORY_SCENES`) wired via `sceneId` on `STORY_SAGAS` episodes, plus optional `window.DA_CUSTOM_SPRITES` (PixelLab-ready) sprite sheet support with automatic vector fallback.
  - Live **Visual Hitbox Inspector & Frame Stepper (`1/60s`)** and **AI Brain X-Ray** (`window.DA.debugOverlay = { hitboxes, aiTracer }` + `window.DA.stepDebugFrame()`) inside [`dev-lab.html`](dev-lab.html).
- [x] **`v17.0` — Online Multiplayer Lobby (`1v1 Online` & `2v2 Co-op Online`), Invite Links (`?room=XXXXX`) & Online Rematch:**
  - Serverless WebRTC Peer-to-Peer engine ([`rede.js`](rede.js) + PeerJS `1.5.4`) with Host-authoritative 30Hz snapshots, input latching, and SFX event syncing.
  - Responsive `#onlineLobbyModal` with 5-letter room codes, automatic `?room=XXXXX` invite link auto-join, live ping (ms), simultaneous Host/Guest fighter & rules sync, **Online Rematch**, **Back to Online Lobby** without disconnecting, inline Dragon Ball SVG favicon, and opt-in external audio (`DA_CUSTOM_AUDIO.enabled` / `DA_CUSTOM_VOICE.enabled`) for zero console 404s.
- [x] **`v17.2` — Optional Supabase Cloud Save (`PC ↔ Mobile`) & Anonymized Match Analytics:**
  - Zero-SDK native `fetch()` integration ([`nuvem.js`](nuvem.js) + [`supabase/schema.sql`](supabase/schema.sql)) with strict RLS policies, automatic monotonic profile/story merging (`da_profile_v1`), optional auth card in `#profileModal`, anonymized post-match telemetry (`match_analytics`), and silent Guest Mode when unconfigured or offline.

### 🔨 Planned Updates (Coming Soon)
- [ ] **`v17.5+` — Final Competitive Balance:**
  - Final competitive tuning powered by `match_analytics` and `dev-lab.html`.

---

## 🧩 Architecture

Dragon Arena 2D uses a strict **zero-bundler, global namespace (`window.DA`)** architecture so it works both over HTTP/HTTPS (GitHub Pages) and directly from disk (`file://`) without CORS errors:

```text
dragon-arena-2d/
├── index.html        # Main game shell, responsive menus, HUD, touch overlay & script loader
├── dados.js          # Catalogs (Races, Classes, 143 Skills, 86 Fighters, Sagas) & state helpers
├── audio.js          # 3-channel audio mixer (BGM crossfade, Announcer/Narrator ducking & Web Audio SFX)
├── render.js         # Anime 2.5D cel-shaded renderer, 7 Story scenes, custom sprites & hitbox debug overlay
├── efeitos.js        # Dynamic multi-fighter camera, screen shake & particle VFX
├── fisica.js         # 360° flight physics, height fall damage, Dragon Balls & arena drops
├── ia.js             # Class-driven AI state machine, racial moods, reaction profiles & aiDebug tracer
├── rede.js           # Serverless WebRTC P2P multiplayer (PeerJS rooms, lobby sync, inputs & 30Hz snapshots)
├── nuvem.js          # Optional Supabase REST/Auth client (cross-device profile merge & match analytics)
├── supabase/
│   └── schema.sql    # Ready-to-run PostgreSQL tables & RLS policies for Supabase SQL Editor
├── combate.js        # Main game loop, stepDebugFrame, hitboxes, Combo Breaker & tournaments
├── dev-lab.html      # Balance Lab, QA Auditor, Visual Hitbox Inspector, Frame Stepper & AI Brain X-Ray
├── manifest.json     # PWA manifest (fullscreen landscape mobile app)
├── sw.js             # Service Worker for offline caching
├── MODDING_GUIDE.md  # Step-by-step guide to adding content or creating total conversions
└── LICENSE           # MIT License (code & engine)
```
## 📖 Open Game Design Document (GDD & Balance Study)

To help fellow indie developers, students, and modders understand how **Dragon Arena 2D** was designed and balanced from scratch, the full **Game Design Document** is openly available:

- 🧠 **[Interactive GDD Notebook (NotebookLM)](https://notebook.google.com/notebook/0d5e9e3a-90aa-443d-be17-917de7d1c7e5)** — Explore combat formulas, the 13-race × 5-class matrix, PWA mobile ergonomics, and the `20,400`-match headless balance report (`v13.0 → v13.1`).
- 🛠️ **[Modding & Total Conversion Guide](MODDING_GUIDE.md)** — Step-by-step technical manual for extending `window.DA`.
---

## 💻 Running Locally & Offline Play

- **Zero-Build Local Play (`file://`):** Clone this repository or download the ZIP archive and double-click [`index.html`](index.html) to launch the game directly in any modern browser — no Node.js, bundler, or local HTTP server required.
- **Developer Balance & Inspection Lab (`dev-lab.html`):** Open [`dev-lab.html`](dev-lab.html) directly via `file://` to run deterministic 60Hz headless simulations (`Mulberry32` PRNG), benchmark the roster, generate the 13×5 Race × Class matrix, run batch 1v1 duels, export CSV telemetry, or switch to **Mode 4 (Visual Inspector, Frame Stepper & AI Brain X-Ray)** to step combat frame-by-frame (`1/60s`) with live hurtboxes/hitboxes and AI decision logs.
- **Installable Mobile PWA:** Visit the [live GitHub Pages app](https://77near77.github.io/dragon-arena-2d/) over HTTPS so [`manifest.json`](manifest.json) and [`sw.js`](sw.js) register automatically, then tap **"Add to Home Screen / Install"** (Android Chrome/Edge or iOS Safari) for fullscreen landscape offline play. Story Mode progress and custom keybindings are saved locally in `localStorage` (with JSON export/import).

---

## 🛠️ Modding & Total Conversions

Dragon Arena 2D is built as a data-driven 2D aerial arena fighter engine (`window.DA`). You can add new races, fighters, skills, branched transformations, vector visuals, and custom audio — or convert the entire engine into another anime or an original universe without rewriting core combat physics.

👉 **Read the full step-by-step walkthrough in [`MODDING_GUIDE.md`](MODDING_GUIDE.md).**

---

## 🤝 Contributing & Feedback

Because Dragon Arena 2D is in **active development**, bug reports, balance feedback, mobile layout reports, and Pull Requests are always welcome via **[GitHub Issues](https://github.com/77Near77/dragon-arena-2d/issues)**.

- **Architecture Rule for PRs:** Keep all code zero-dependency using the classic IIFE `window.DA` pattern (no ES `import`/`export` statements) so local `file://` execution continues to work out of the box.

---

## ⚖️ Disclaimer & License

- **Fan Project Disclaimer:** This is a free, non-profit, educational open-source fangame built by a fan for fans. *Dragon Ball*, *Dragon Ball Z*, *Dragon Ball Super*, *Dragon Ball GT*, and all related characters, names, techniques, and elements are trademarks and intellectual property of **Akira Toriyama / Bird Studio / Shueisha / Toei Animation**. No official affiliation is claimed.
- **License:** Engine and source code are released under the **[MIT License](LICENSE)**.
