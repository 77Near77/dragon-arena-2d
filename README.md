<div align="center">

🌐 **English** | [Português (BR)](README.pt-BR.md)

# 🐉 DRAGON ARENA 2D

### High-Speed 2D Aerial Anime Arena Fighter & Modular Open-Source Engine

[![Version](https://img.shields.io/badge/Version-v16.1-ff6b00?style=for-the-badge)](https://github.com/77Near77/dragon-arena-2d)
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
  - **150ms Perfect Parry & Ki Deflect (`Shift`):** Timed blocks that nullify damage and boost counter-attacks
  - **Linear & Branched Transformations (`O`):** Hold `O + J / K / U` to pick forms mid-flight (Super Buu absorptions, Goku/Vegeta God/Blue branches)
  - **In-Combat Fusions (`Hold O + Q`):** Trigger *Metamoru* or *Potara* fusions live during `2v2` battles
- **8 Game Modes:**
  - **Story Mode:** 8 Sagas & Categories (*Classic*, *Saiyan*, *Frieza*, *Cell*, *Majin Buu*, *Super*, *GT*, and *Movies & Specials*) with staircase difficulty and JSON save export/import
  - **1v1 Versus:** `P1 vs CPU` & Local `P1 vs P2`
  - **Simultaneous 2v2:** Real 4-fighter chaos (`P1 + AI vs 2 CPUs`, `2P Co-op vs 2 CPUs`, or `CPU vs CPU`) with target Lock-On (`Q`)
  - **Dragon Ball Hunt 2.0:** Search destructible crates/rocks (avoiding fake decoys!), track signals with Bulma's Circular Radar, and summon *Shenron* or *Porunga* for 3 tactical wishes
  - **Tournaments 2.0:** 5 classic bracket formats (8/16/32 entrants) with hybrid MVP awards
  - **Training Mode:** Frame-accurate sandbox with toggleable AI sparring
- **100% Procedural Web Audio + Custom Audio Support:** Built-in retro/anime synth SFX via Web Audio API with automatic support for custom audio packs.
- **Developer Lab (`dev-lab.html`):** Standalone headless simulation suite for batch balance testing, Race × Class matrices, and CSV telemetry export.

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

### 🔨 Planned Updates (Coming Soon)
- [ ] **`v16.2` — UI/UX Overhaul, Multi-Bar HP & Fluid Combat Clashes:**
  - Clean 4-pillar Main Menu (*Story*, *Battle*, *Tournaments*, *Wiki & Training*) + decluttered Fighter Select with collapsible *"Match Rules"* drawer and mobile landscape prompt.
  - **Multi-Bar Health System (`1–5 HP Bars`) + Dynamic Timer (`60s + 30s per extra bar`)** for longer, dramatic battles without breaking damage math.
  - **Power Clash (`U` vs `U` in `1.2s`)**, simultaneous Melee Clashes, Dragon Pursuit follow-ups, Z-Vanish Wars (up to 2 exchanges), moving Ki Deflects, and temporary ground craters.
  - Modular **Practical Training** in 6 jargon-free categories + persistent Rematch Scoreboard & shareable **Victory Card**.
- [ ] **`v16.3` — In-Game Compendium Wiki, Career Profile & `"What If...? (Fanbase)"` Unlockables:**
  - Searchable internal Wiki detailing all 13 races, 5 classes, move archetypes, and all 86 fighters.
  - Unified Career Profile (`PC ↔ Mobile` transfer code + JSON), match history/favorites, *Brotato*-style difficulty borders on every fighter, and a dedicated non-canon **`"What If...? (Fanbase)"`** unlockable roster (*Zaiko/Xicor*, *Majin Broly*, *Gohan SSJ4*, *Vegeta Ultra Ego*, etc.).
  - **Story Mode Tournament Finals Tab:** Play either side of iconic *Tenkaichi Budokai* finals.
- [ ] **`v16.4` — Anime-Style Background Music (BGM) System:**
  - Dedicated BGM player with smooth crossfades between menus and arenas, separate Music/SFX volume sliders, and support for custom `.mp3`/`.ogg` tracks.
- [ ] **`v16.5` — Anime 2.5D Vector Art Upgrade & Episode-Specific Story Stages:**
  - Dynamic articulated fighter poses, 2-tone cel-shading, parallax arena depth, and faithful Story Mode stages (*Karin Tower*, *Planet Vegeta Orbit*, *Tree of Might*, *Other World Tournament*, etc.).
- [ ] **`v17.0` — Online Multiplayer (`1v1` & `2v2 Co-op` via Room Code):**
  - Serverless Peer-to-Peer (WebRTC) rooms playable directly on GitHub Pages using a 5-letter invite code.
- [ ] **`v17.2 – v17.5+` — Optional Cloud Save (`Supabase`), Match Analytics & Final Competitive Balance:**
  - Optional multi-device cloud sync, anonymized real-player telemetry, and final competitive tuning powered by `dev-lab.html`.

---

## 🧩 Architecture

Dragon Arena 2D uses a strict **zero-bundler, global namespace (`window.DA`)** architecture so it works both over HTTP/HTTPS (GitHub Pages) and directly from disk (`file://`) without CORS errors:

```text
dragon-arena-2d/
├── index.html        # Main game shell, responsive menus, HUD, touch overlay & script loader
├── dados.js          # Catalogs (Races, Classes, 143 Skills, 86 Fighters, Sagas) & state helpers
├── audio.js          # Procedural Web Audio API synthesizer & custom audio hooks
├── render.js         # 2D cel-shaded Canvas renderer, avatars, HUD, radar & beam clashes
├── efeitos.js        # Dynamic multi-fighter camera, screen shake & particle VFX
├── fisica.js         # 360° flight physics, height fall damage, Dragon Balls & arena drops
├── ia.js             # Class-driven AI state machine, racial moods & reaction profiles
├── combate.js        # Main game loop, input handling, hitboxes, Combo Breaker & tournaments
├── dev-lab.html      # Isolated headless benchmark & balance analysis tool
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
- **Developer Balance Lab (`dev-lab.html`):** Open [`dev-lab.html`](dev-lab.html) directly via `file://` to run deterministic 60Hz headless simulations (`Mulberry32` PRNG), benchmark all 86 fighters, generate the 13×5 Race × Class matrix, run batch 1v1 duels, and export CSV telemetry.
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
