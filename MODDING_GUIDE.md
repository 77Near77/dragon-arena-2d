<div align="center">

🌐 **English** | [Português (BR)](MODDING_GUIDE.pt-BR.md)

# 🛠️ Modding & Total Conversion Guide — Dragon Arena 2D (`v17.2`)

[![Engine](https://img.shields.io/badge/Engine-window.DA_(Zero--Build)-f7df1e?style=for-the-badge)](#golden-rule-windowda-without-es-modules-importexport)
[![Version](https://img.shields.io/badge/Version-v17.2-ff6b00?style=for-the-badge)](#global-combat-balance-constants-config--v172)
[![Status](https://img.shields.io/badge/Status-Active_Development-2ea44f?style=for-the-badge)](README.md#-public-roadmap--development-status)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

*Step-by-step guide to adding races, skills, fighters, transformations, vector visuals, and total conversions.*

[← Back to README](README.md) • [Report a Bug / Suggest Idea](https://github.com/77Near77/dragon-arena-2d/issues)

</div>

> **Note:** Dragon Arena 2D is in **active development** (`v17.2`). Upcoming updates (`v17.5+`) will continue expanding competitive balance, combat mechanics, visuals, audio, and modding hooks. All JavaScript object keys, array names, and engine enum strings below match the live codebase verbatim.

---

## 📋 Table of Contents

- [Golden Rule: `window.DA` Without ES Modules (`import`/`export`)](#golden-rule-windowda-without-es-modules-importexport)
- [Step 1: Add a New Race in `RACAS` & Heavy `[U]` Signature in `PESADOS_U`](#step-1-add-a-new-race-in-racas--heavy-u-signature-in-pesados_u)
- [Step 2: Create Skills in `HABILIDADES` (`dados.js`)](#step-2-create-skills-in-habilidades-dadosjs)
- [Step 3: Register a New Fighter (`PERSONAGENS`, `TRANSFORMACOES_E_RECURSOS`, `PERFIL_PERSONAGEM`)](#step-3-register-a-new-fighter-personagens-transformacoes_e_recursos-and-perfil_personagem)
- [Step 4: Vector Visuals, Custom Sprite Sheets (`window.DA_CUSTOM_SPRITES`) & `dev-lab.html` Inspectors](#step-4-vector-visuals-custom-sprite-sheets-windowda_custom_sprites--dev-labhtml-inspectors)
- [Converting the Engine to Another Anime or Original Universe](#converting-the-engine-to-another-anime-or-original-universe)

---

## ⚠️ Golden Rule: `window.DA` Without ES Modules (`import`/`export`)

Dragon Arena 2D is designed to run both when **opened directly from disk (`file://`)** and when hosted online (**GitHub Pages / PWA**), with no bundler or server required. Browsers block ES Module `import`/`export` statements on `file://` due to CORS restrictions, so **never use `import` or `export`**.

Every `.js` module uses the **IIFE** pattern sharing the single global `window.DA` namespace:

```js
(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});
    const { ESTADOS, CONFIG, gameState } = DA;

    // Your code here...

    Object.assign(DA, {
        myNewFunction
    });
})();
```

### Mandatory `<script>` Load Order
- **In [`index.html`](index.html):**
  `dados.js` → `audio.js` → `render.js` → `efeitos.js` → `fisica.js` → `ia.js` → PeerJS CDN → `rede.js` → `nuvem.js` → `combate.js` → inline UI controller.
- **In [`dev-lab.html`](dev-lab.html) (Headless Batch + Visual Inspector):**
  Defines `window.DA_HEADLESS_LAB = true` and loads scripts in standard order (`dados.js` → `audio.js` → `render.js` → `efeitos.js` → `fisica.js` → `ia.js` → `combate.js`) with a live `<canvas id="gameCanvas">` for Mode 4 (`VISUAL_INSPECTOR`), while Modes 1–3 skip rendering to run headless 60Hz batches at full speed.

> **Tip:** Always guard `document` access with `typeof document !== "undefined"` inside data and logic functions to preserve compatibility with the headless simulator and Node-based tests.

### Global Combat Balance Constants (`CONFIG` — `v17.2`), `TRAINING_CATEGORIES`, `BGM_TRACKS`, `VOICE_CLIPS` & Localization (`IDIOMAS`)
In [`dados.js`](dados.js), the `CONFIG` object centralizes core pacing, multi-bar HP, and clash parameters:
- `hpBarsDefault` (`2`), `hpBarsLongModeDefault` (`3`), `hpBarColors`: default HP bar counts (`1–5`) for standard vs. 2v2/Dragon Ball modes (`timer = 60 + (hpBars - 1) * 30` seconds).
- `powerClashWindow` (`0.20`), `powerClashDuration` (`1.20`), `powerClashRange` (`115`): `[U]` vs `[U]` **Power Clash** timing window, mash duration, and max trigger distance.
- `meleeClashDuration` (`0.45`), `meleeClashKiGain` (`8`), `meleeClashWindow` (`0.08`): simultaneous melee exchange freeze and Ki bonus.
- `dragonPursuitWindow` (`0.45`), `dragonPursuitKiCost` (`10`): follow-up dash window and Ki cost after heavy knockback/throws.
- `vanishWarWindow` (`0.30`), `vanishWarMaxExchanges` (`2`): counter-teleport chain window and max exchanges.
- `grabRangeBase` (`108`): base pixel reach for the `[U]` grab (Namekians apply `1.35×` ≈ `146 px`).
- `grabStartup` (`0.11`): startup time in seconds (`110ms`) before the grab connects, allowing fast `[J]` light attacks to interrupt the exchange.
- `comboBreakerKiCost` (`22`), `comboBreakerCooldown` (`4.5`), `comboBreakerMinHits` (`2`), `comboBreakerInvuln` (`0.35`): **Combo Breaker** rules when pressing `[L]` during *hitstun*.
- `hitstopLightFinal` (`0.035`), `hitstopHeavy` (`0.065`), `hitstopUltimate` (`0.090`): brief impact freeze frames on the 4th `[J]` hit, `[U]` heavy attacks / *Perfect Parry*, and Ultimate techniques.
- `TRAINING_CATEGORIES` (array in [`dados.js`](dados.js)): defines the 6 Practical Training categories (`id`, `titulo`, `icone`, `descricao`, `objetivos: [{ id, texto }]`), tracked automatically by `DA.completeTrainingObjective(objId)` in [`combate.js`](combate.js).
- **Internationalization (`IDIOMAS` & `window.DA.t(key, vars)`):** [`dados.js`](dados.js) exposes the modular `IDIOMAS` dictionary (`"pt-BR"` and `"en"`), `LANG_STORAGE_KEY` (`"da_lang_v1"`), `DA.getLanguage()`, `DA.setLanguage(lang)`, `DA.t(key, vars)`, and `DA.applyTranslations(rootEl)`.
  - To add a new language (for example Spanish `"es"`), add an `"es": { ... }` key map inside `IDIOMAS` copying all keys from `"en"`, allow `"es"` inside `normalizeLanguage(lang)`, and wire your toggle button to call `window.DA.setLanguage("es")`.
  - Any DOM element with `data-i18n="some.key"` (or `data-i18n-placeholder` / `data-i18n-title`) updates automatically when `DA.applyTranslations()` runs, and combat callouts in [`combate.js`](combate.js) resolve dynamically through `DA.t(key, vars)`. For Story Mode dialogues, add optional `textoEn` (or localized `tituloEn` / `subtituloEn` / `descricaoEn`) on episode entries read by `DA.getStoryEpisode(...)`.

---

## Step 1: Add a New Race in `RACAS` & Heavy `[U]` Signature in `PESADOS_U`

Open [`dados.js`](dados.js) and locate the `RACAS` object (around line `2195`). Each key defines base stats, `[K]` secondary attack type, default color palette, hair style, and racial passive.

### 1.1. Registering in `RACAS` (`dados.js`)

```js
ciborgue_solar: {
    id: "ciborgue_solar",
    tag: "CYBORG",
    nome: "Solar Cyborgs",
    nomeExibicao: "SOLAR CYBORG",
    vidaMax: 102,
    kiMax: 112,
    kiRegenCarga: 38,
    kiRegenPassivo: 0,
    passivaKiAoDano: 0,
    defesaMax: 110,
    defesaDelay: 1.45,
    defesaRegen: 21,
    reducaoDanoDefesa: 0.75,
    defesaExaustaoMin: 40,
    velMod: 1.02,                  // Optional: base movement speed multiplier
    kiCargaMod: 1.04,              // Optional: Ki charge rate multiplier
    tipoK: "projetil",             // "projetil", "elastico", "death_beam", "projetil_sombrio", "hakai_orb", or "padrao"
    corAura: "#f59e0b",
    corEnergia: "#fbbf24",
    corEnergiaNucleo: "#fefce8",
    corTraje: "#1e293b",
    corDetalhe: "#f59e0b",
    corFaixa: "#ef4444",
    corPele: "#f5caa0",
    corCabelo: "#0f172a",
    estiloCabelo: "ciborgue_solar", // Handled in render.js (or reuse "saiyajin", "humano", "anjo", etc.)
    estiloRacial: {
        personalidadeIA: "disciplinado"
    },
    passivaConfig: {
        // Parameters read by combat logic if you implement a custom passive
    },
    passiva: {
        nome: "Photonic Core",
        descricaoCurta: "Balanced offense with a high Ki reserve"
    }
}
```

### 1.2. Heavy Attack `[U]` Signature in `PESADOS_U` (`dados.js`)

Right below `COMBO_STEPS`, locate `PESADOS_U.byRace` (and `PESADOS_U.overrides` for per-fighter overrides):

```js
ciborgue_solar: {
    grabName: "Photonic Lock",
    spinName: "Solar Impact",
    visualType: "kinetic_bash", // Supported visuals: meteor_dive, mystic_palm, majin_ball, imperial_pierce,
                                // kinetic_bash, dragon_palm, abyssal_slash, telekinetic_hold, hakai_rush,
                                // staff_pulse, vengeful_charge, elite_squad, dark_dragon, colossus_slam,
                                // brutal_ram, janemba_cubes, power_pole, saiyan_impact
    rangedGrab: false,          // true enables ranged grabs (e.g. Namekian / Shin-jin)
    grabReachMult: 1.10,        // Optional: grab reach multiplier
    slamAngleBias: 1.12         // Optional: height-fall slam force/angle bias
}
```

### 1.3. Optional UI, AI & Matrix Integration
- **Fighter Select Screen ([`index.html`](index.html)):** add `{ racaId: "ciborgue_solar", label: "Solar Cyborgs" }` to the `groups` array inside `buildRosterGrid()` so the new race appears grouped in the roster grid.
- **Default Racial Skills:** add the key to `DEFAULT_SKILLS_BY_RACE` in [`combate.js`](combate.js) and [`dev-lab.html`](dev-lab.html) (used by the Race × Class matrix).
- **AI Combat Mood ([`ia.js`](ia.js)):** optionally add a branch for the new `racaId` inside `updateCombatMood` and `getMoodModifiers`.

---

## Step 2: Create Skills in `HABILIDADES` (`dados.js`)

In the `HABILIDADES` object (near the top of [`dados.js`](dados.js)), each skill defines a `slot`:
- `"especial"` → fired by **tapping** `[I]`
- `"ultimate"` → charged by **holding** `[I]`

The engine supports **6 skill archetypes** (`tipo`):

### 1. `feixe` (Continuous Beam — participates in *Beam Clash*)
```js
raio_solar: {
    id: "raio_solar",
    nome: "SOLAR BEAM",
    slot: "especial",
    tipo: "feixe",
    tier: 3,
    danoBase: 19,
    custoKi: 50,
    cooldown: 1.5,
    larguraFeixe: 34,     // Optional
    corNucleo: "#fef9c3",
    corAura: "#f59e0b"
}
```

### 2. `esfera` (Chargeable Giant Sphere with AoE Blast)
```js
estrela_cadente: {
    id: "estrela_cadente",
    nome: "SHOOTING STAR",
    slot: "ultimate",
    tipo: "esfera",
    tier: 5,
    danoBase: 31,
    custoKi: 50,
    cooldown: 4.0,
    tempoCargaMax: 1.40,
    raioMult: 1.10,       // Optional
    corNucleo: "#ffffff",
    corAura: "#f97316"
}
```

### 3. `perfurante` (Ultra-Fast Thin Piercing Beam with Guard Penetration)
```js
lanca_fotonica: {
    id: "lanca_fotonica",
    nome: "PHOTONIC LANCE",
    slot: "especial",
    tipo: "perfurante",
    tier: 3,
    danoBase: 19,
    custoKi: 50,
    cooldown: 1.8,
    penetracaoDefesa: 0.45,
    larguraFina: 14,
    velocidadeExtensao: 5200,
    corNucleo: "#fef08a",
    corAura: "#eab308"
}
```

### 4. `rajada_rapida` (Sequential Multi-Projectile Barrage)
```js
salva_prismatica: {
    id: "salva_prismatica",
    nome: "PRISMATIC BARRAGE",
    slot: "especial",
    tipo: "rajada_rapida",
    tier: 3,
    danoBase: 4.5,
    custoKi: 45,
    cooldown: 1.65,
    qtdProjeteis: 5,
    intervaloDisparo: 0.085,
    velocidade: 800,
    corNucleo: "#ffffff",
    corAura: "#38bdf8"
}
```

### 5. `explosao_area` (Fighter-Centered Expanding Shockwave)
```js
pulso_supernova: {
    id: "pulso_supernova",
    nome: "SUPERNOVA PULSE",
    slot: "ultimate",
    tipo: "explosao_area",
    tier: 5,
    danoBase: 31,
    custoKi: 50,
    cooldown: 4.0,
    tempoCargaMax: 1.25,
    raioBase: 165,
    raioMax: 305,
    corNucleo: "#fef9c3",
    corAura: "#facc15"
}
```

### 6. `cortante` (High-Penetration Disc or Blade Wave)
```js
lamina_eclipse: {
    id: "lamina_eclipse",
    nome: "ECLIPSE BLADE",
    slot: "especial",
    tipo: "cortante",
    tier: 3,
    danoBase: 17,
    custoKi: 45,
    cooldown: 1.70,
    penetracaoDefesa: 0.55,
    velocidade: 880,
    raio: 27,
    formaProjetil: "onda_lamina", // Optional: arc-shaped blade visual style
    corNucleo: "#fbcfe8",
    corAura: "#db2777"
}
```

---

## Step 3: Register a New Fighter (`PERSONAGENS`, `TRANSFORMACOES_E_RECURSOS`, and `PERFIL_PERSONAGEM`)

All three registries live in [`dados.js`](dados.js).

### 3.1. Entry in `PERSONAGENS`
Append a fighter object to the `PERSONAGENS` array (around line `3013`):

```js
{
    id: "solaris_prime",
    nome: "Solaris",
    saga: "Filmes & Especiais",    // e.g. "Saga Super", "Saga Majin Buu", "Dragon Ball Clássico", etc.
    racaId: "ciborgue_solar",      // Or any existing race (e.g. "saiyajin", "humano", "anjo")
    classeId: "tatico",            // "duelista" | "guerreiro" | "mago" | "juggernaut" | "tatico"
    especialId: "raio_solar",
    ultimateId: "estrela_cadente",
    silhueta: "esbelto",           // "padrao" | "gordo" | "esbelto" | "pequeno" | "gigante" | "musculoso" | "oozaru"
    linhagem: "ciborgue_solar",
    corPrimaria: "#1e293b",
    corSecundaria: "#f59e0b",
    corCabelo: "#fde047",
    corPele: "#f5caa0",            // Optional: overrides the race's default skin color
    propulsaoAerea: null           // Optional: "nuvem_voadora" or "jetpack"
}
```

### 3.2. Configure `[O]` in `TRANSFORMACOES_E_RECURSOS`
Choose from **3 formats** for the `[O]` action button:

#### Option A: Unique Tactical Resource (`tipo: "recurso"`)
```js
solaris_prime: {
    tipo: "recurso",
    subtipo: "explosao_ki", // Or built-in subtypes like "bastao_magico", "barreira_cinetica", etc.
    nome: "SOLAR OVERDRIVE",
    custoKi: 35,
    cooldown: 12.0,
    duracao: 6.0,
    danoMult: 1.12,
    velMult: 1.10,
    cor: "#f59e0b"
}
```

#### Option B: Linear Transformation (`tipo: "transformacao"`)
```js
solaris_prime: {
    tipo: "transformacao",
    custoKi: 45,
    cooldown: 3.0,
    formas: [
        {
            nome: "BASE",
            classeId: "tatico",
            escalaVisual: 1.0,
            escalaFisica: 1.0,
            colosso: false,
            temRaiosAura: false,
            marcaMajin: false,
            cabeloLongo: false,
            kiDrainPerSec: 0,
            danoMult: 1.0,
            velMult: 1.0,
            kiRegenMult: 1.0,
            guardaMult: 1.0,
            alcanceMult: 1.0,
            modificadores: []
        },
        {
            nome: "SUPERNOVA MODE",
            custoKi: 45,
            classeId: "mago",
            corCabelo: "#ffffff",
            corAura: "#fbbf24",
            escalaVisual: 1.04,
            escalaFisica: 1.0,
            colosso: false,
            temRaiosAura: true,
            marcaMajin: false,
            cabeloLongo: false,
            kiDrainPerSec: 0,
            danoMult: 1.10,
            velMult: 1.08,
            kiRegenMult: 1.06,
            guardaMult: 1.0,
            alcanceMult: 1.0,
            especialIdOverride: "lanca_fotonica",   // Optional
            ultimateIdOverride: "pulso_supernova",  // Optional
            modificadores: []
        }
    ]
}
```

#### Option C: Branched Transformation (`tipo: "transformacao_ramificada"` — Hold `[O]` + `J/K/U/L`)
```js
solaris_prime: {
    tipo: "transformacao_ramificada",
    custoKi: 45,
    cooldown: 3.0,
    defaultTapKey: "j",
    formas: [
        { nome: "BASE", classeId: "tatico", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.0, velMult: 1.0, kiRegenMult: 1.0, guardaMult: 1.0, alcanceMult: 1.0, modificadores: [] },
        { nome: "AGILE FORM", custoKi: 40, classeId: "duelista", corAura: "#38bdf8", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.05, velMult: 1.12, kiRegenMult: 1.05, guardaMult: 1.0, alcanceMult: 1.0, modificadores: [] },
        { nome: "TITAN FORM", custoKi: 50, classeId: "juggernaut", corAura: "#ef4444", escalaVisual: 1.12, escalaFisica: 1.05, danoMult: 1.12, velMult: 0.96, kiRegenMult: 1.0, guardaMult: 1.10, alcanceMult: 1.05, modificadores: [] }
    ],
    ramos: {
        j: { key: "J", nome: "AGILE FORM", formIndex: 1, custoKi: 40 },
        k: { key: "K", nome: "TITAN FORM", formIndex: 2, custoKi: 50 },
        l: { key: "L", nome: "REVERT TO BASE", formIndex: 0, isRevert: true, kiRefund: 15 }
    }
}
```

### 3.3. Fine-Tuning in `PERFIL_PERSONAGEM` (`dados.js`)
Add an entry with the same `id` to tune subtle combat multipliers and tactical AI preferences (any omitted fields inherit from `DEFAULT_PERFIL_PERSONAGEM`):

```js
solaris_prime: {
    titulo: "Solar Engineering",
    comboVelMult: 1.04,
    especialPrepMult: 0.94,
    ultimateRaioMult: 1.05,
    iaPreferencia: { meleeBias: 1.05, beamBias: 1.12, guardBias: 1.06 },
    formas: {
        "SUPERNOVA MODE": {
            especialDanoMult: 1.06,
            iaPreferencia: { beamBias: 1.18, ultimateBias: 1.10 }
        }
    }
}
```

---

## Step 4: Vector Visuals, Custom Sprite Sheets (`window.DA_CUSTOM_SPRITES`) & `dev-lab.html` Inspectors

### 4.1. How Vector Rendering Works in [`render.js`](render.js) (Anime 2.5D)
Even without editing `render.js`, every new fighter automatically receives:
- **Body & proportions** from `silhueta` (`SILHOUETTE_METRICS`: `padrao`, `gordo`, `esbelto`, `pequeno`, `gigante`, `musculoso`, `oozaru`).
- **Anime 2.5D kinematics & shading:** velocity/combat lean (`computeFighterLeanAngle`), 2-tone cel-shading (`celShadow` / `celLight`), reactive facial expressions via `getFighterExpression` (`focused`, `effort`, `intense`, `pain`), and layered cel-shaded auras (`renderCelShadedAuraFlames`).
- **Outfit, trim, hair, and skin palette** from `corPrimaria`, `corSecundaria`, `corCabelo`, and `corPele`.
- **Circular Fighter Select avatar** auto-generated via `generateFighterAvatarDataURL(...)`.
- **Dynamic HUD portrait** drawn in real time by `drawFighterPortrait(...)`, reacting to damage, transformations, and combat mood.

To add bespoke visual traits (cape, helmet, scar, unique hairstyle, halo, etc.), open [`render.js`](render.js) and locate `drawFighterBody(...)`:
1. Create a flag from `estiloVisual` (which receives `personagem.id`):
   ```js
   const isSolaris = estiloVisual === "solaris_prime";
   ```
2. Use `isSolaris` when drawing the torso/armor or inside the hair & accessories block (where `raca.estiloCabelo` and `estiloVisual` are handled). Because both `generateFighterAvatarDataURL` and `drawFighterPortrait` also call `drawFighterBody`, your custom artwork appears in **combat**, the **HUD**, and the **roster card** automatically.

### 4.2. Optional Custom Sprite Sheets (`window.DA_CUSTOM_SPRITES` — PixelLab Ready)
In `v16.5`, you can override any fighter's vector body with a custom sprite sheet (e.g., exported from PixelLab) using `window.DA_CUSTOM_SPRITES`, keyed by fighter `id` (or `estiloVisual` / `raca.id`):

```js
const spriteImg = new Image();
spriteImg.src = "assets/sprites/solaris_sheet.png";

window.DA_CUSTOM_SPRITES = window.DA_CUSTOM_SPRITES || {};
window.DA_CUSTOM_SPRITES.solaris_prime = {
    img: spriteImg,
    frameWidth: 64,
    frameHeight: 64,
    targetHeight: 74,     // Optional: rendered height in arena units (default: 74)
    flipDefault: false,   // Optional: mirror horizontally if sprite faces left by default
    animations: {
        idle:    { row: 0, col: 0, frames: 4, fps: 8 },
        dash:    { row: 1, col: 0, frames: 4, fps: 12 },
        attack:  { row: 2, col: 0, frames: 4, fps: 14 },
        heavy:   { row: 3, col: 0, frames: 4, fps: 12 },
        special: { row: 4, col: 0, frames: 4, fps: 12 },
        guard:   { row: 5, col: 0, frames: 2, fps: 6 },
        charge:  { row: 6, col: 0, frames: 4, fps: 10 },
        hit:     { row: 7, col: 0, frames: 2, fps: 10 },
        ko:      { row: 8, col: 0, frames: 1, fps: 1 }
    }
};
```
- **State Mapping:** `resolveCustomSpriteAnimKey` checks exact `ESTADOS` keys first (e.g., `ATACANDO_J`, `DEFENDENDO`, `KO`) and then falls back to semantic aliases (`ko`, `hit`, `charge`, `guard`, `dash`, `special`, `heavy`, `attack`, `idle`). Each animation entry also accepts explicit pixel offsets `{ x, y, frames, fps }`.
- **Automatic Vector Fallback:** When no entry exists for a fighter, or `cfg.img` is missing/still loading (`!cfg.img.complete || cfg.img.naturalWidth <= 0`), `tryRenderCustomSprite` returns `false` and the engine seamlessly falls back to `drawFighterBody(...)` with zero errors.

### 4.3. Balance Validation, QA Auditor & Debug Inspectors (`dev-lab.html`)
Before publishing your fighter or mod:
1. Open [`dev-lab.html`](dev-lab.html) directly in your browser (`file://`).
2. Click **"🛡️ Auditor QA (Elenco, História & Idiomas)"** (`window.DA_DEV_LAB.runQaIntegrityAudit()`) to verify that every fighter (`PERSONAGENS` canonical + `whatIf: true` entries with optional `unlockRule: { anyIds, minDiff }`) has valid `racaId`, `classeId`, `especialId`, and `ultimateId`, every `STORY_SAGAS` episode points to real fighters/arenas, and `IDIOMAS["pt-BR"]` matches `IDIOMAS["en"]` with zero missing keys.
3. **Visual Hitbox Inspector, Frame Stepper & AI Brain X-Ray (`v16.5`):**
   Switch to **"4. 🔬 Inspetor Visual, Frame Stepper & Raio-X da IA"** (`VISUAL_INSPECTOR`) to debug combat hitboxes and AI decisions live on `<canvas id="gameCanvas">` across any `ARENAS` or `STORY_SCENES` stage, or drive the API directly from scripts/console:
   - **`window.DA.debugOverlay = { hitboxes: false, aiTracer: false }`:**
     - `hitboxes: true` renders translucent world-space overlays in `render.js` (**Green** = Hurtbox, **Red** = active melee/spin/elastic/beam/projectile/AoE Hitbox, **Yellow dashed** = `[U]` Grab reach, **Purple** = Colossus/Oozaru back-cut weak zone) plus the screen-space legend. Zero allocations when `false`.
     - `aiTracer: true` enables zero-overhead AI telemetry in `ia.js`, populating `fighter.aiDebug = { state, action, reason, reactionDelayMs, distance, kiPct, guardPct, recentLog }` (capped at the last `20` state/action/reason transitions). Automatically cleared to `null` when disabled or on `resetMatch()`.
   - **`window.DA.stepDebugFrame(dt = 1 / 60)`:** Advances exactly one fixed simulation tick (`stepSimulation`) even while paused (`gameState.paused === true`), re-renders the canvas, and returns `{ simFrame, time }`.
4. Then start with **Mode 3: Batch 1v1 Duel**:
   - Pit your new fighter against roster benchmarks (e.g., `goku_fim`, `vegeta_z`, `super_buu`).
   - Set **20** or **50 fights**, enable **Side Mirroring (`P1 ↔ P2`)**, and enter a **PRNG Seed** (e.g., `v16-test`) for deterministic, reproducible runs.
5. Next, run **Mode 1: Official Roster Benchmark** (or filter by race/class) and export the `.csv` telemetry.
6. **Healthy balance targets:**
   - Overall win rate between **45% and 55%** in neutral matchups.
   - `P1` vs `P2` symmetry close to **50% / 50%** with side mirroring enabled.
   - If a fighter is over- or under-performing, tweak multipliers in `PERFIL_PERSONAGEM` or `TRANSFORMACOES_E_RECURSOS` and re-run with the exact same seed to measure the delta.

---

## 🌌 Converting the Engine to Another Anime or Original Universe

Because core combat mechanics (360° flight, combos, *Parry*, *Beam Clash*, height-fall damage, `2v2`, Story Mode, and Tournaments) are data-driven inside [`dados.js`](dados.js), you can build a **total conversion** without rewriting the engine:

1. **Arenas ([`dados.js`](dados.js) → `ARENAS`):** replace stage names and color palettes (`skyStops`, `groundTop`, `farMountainColor`, `rockColor`) to match your world.
2. **Races & Classes (`RACAS`, `CLASSES`, `PESADOS_U`):** repurpose races into clans, factions, or fighting styles (e.g., *Shinobi*, *Soul Reapers*, *Hunters*, *Mechs*).
3. **Roster, Skills & Transformations (`PERSONAGENS`, `HABILIDADES`, `TRANSFORMACOES_E_RECURSOS`, `FUSOES`):** swap out the 86 fighters and 143 skills for your own characters, forms, and fusion pairs.
4. **Campaign & Historical Story Scenes (`STORY_SAGAS` & `STORY_SCENES`):**
   - Author custom sagas, episodes, pre-fight dialogues, and special match rules inside `STORY_SAGAS`.
   - Bind an episode to a custom 2.5D Story Stage by setting `sceneId` on the episode object (for example, `sceneId: "orbita_vegeta"`). Built-in `STORY_SCENES` keys in [`dados.js`](dados.js):
     - `torre_karin` (*Korin Tower*)
     - `torre_musculo` (*Snowy Muscle Tower*)
     - `orbita_vegeta` (*Planet Vegeta Orbit*)
     - `arvore_sagrada` (*Tree of Might*)
     - `novo_vegeta` (*New Planet Vegeta*)
     - `dimensao_janemba` (*Crystal Dimension*)
     - `arena_outro_mundo` (*Other World Celestial Arena*)
   - Each entry in `STORY_SCENES` defines `{ id, nomePt, nomeEn, trackBgm }`. When an episode has `sceneId`, `gameState.storySceneId` routes [`render.js`](render.js) (`renderStorySceneBackdrop` / `renderStorySceneGround`) and [`audio.js`](audio.js) (`trackBgm`) automatically, while episodes without `sceneId` render their standard `arenaId`.
5. **Custom Audio, BGM & Voice Packs ([`audio.js`](audio.js) & [`dados.js`](dados.js)):**
   - **Default Folder Layout (Suno & ElevenLabs Ready):**
     - `assets/audio/bgm/` — `menu_theme.mp3`, `arena_tenkaichi.mp3`, `arena_namek.mp3`, `arena_namek_chamas.mp3`, `arena_vale.mp3` (fallback), `arena_sala_tempo.mp3`, `arena_cell.mp3`, `arena_supremo.mp3`, `arena_torneio_poder.mp3` (mapped in `DA.BGM_TRACKS`).
     - `assets/audio/voice/announcer/{pt-BR|en}/` — `fight.mp3`, `ko.mp3`, `beam_clash.mp3`, `power_clash.mp3`, `combo_breaker.mp3`, `shenron.mp3`, `victory.mp3` (mapped in `DA.VOICE_CLIPS.announcer`).
     - `assets/audio/voice/narrator/{pt-BR|en}/` — `<sagaId>.mp3` (`saga_classico.mp3`, ..., `saga_torneios.mp3`, mapped in `DA.VOICE_CLIPS.narrator`).
   - **Runtime Hooks (`window.DA_CUSTOM_AUDIO` & `window.DA_CUSTOM_VOICE`):**
     - **Zero-404 Opt-In (`v17.0`):** External BGM and voice `.mp3` fetches are disabled by default so the browser console stays free of 404 errors when asset folders are empty. Enable them either via the **"Use External Audio"** checkbox in the Audio panel (`DA.setExternalAudioEnabled(true)`) or by setting:
       ```js
       window.DA_CUSTOM_AUDIO = { enabled: true, beam_fire: "sfx/my_beam.mp3", bgm_menu: "music/my_menu.ogg" };
       window.DA_CUSTOM_VOICE = { enabled: true, fight: { "pt-BR": "voice/lutar.mp3", "en": "voice/fight.mp3" }, narrator: { saga_classico: "voice/intro.mp3" } };
       ```
     - Missing `.mp3`/`.ogg` files fall back cleanly to procedural Web Audio SFX/ambient synth or silence.
6. **Online P2P Networking API (`window.DA.net` in [`rede.js`](rede.js) — `v17.0`):**
   - **Room Lifecycle:** `DA.net.createRoom(mode)` (`"1v1_online"` or `"2v2_coop_online"`, returns 5-char code), `DA.net.joinRoom(code)`, `DA.net.disconnect()`, `DA.net.generateRoomCode()`.
   - **State & Events:** `DA.net.status` (`"offline" | "creating" | "waiting" | "connecting" | "connected" | "disconnected" | "error"`), `DA.net.role` (`"host" | "guest" | null`), `DA.net.roomCode`, `DA.net.pingMs`, `DA.net.lobbyState`. Subscribe via `DA.net.on(eventName, fn)` (`"status"`, `"lobby_sync"`, `"ping"`, `"input"`, `"state"`, `"match_control"`, `"disconnect"`, `"error"`).
   - **Synchronization & Match Flow:** `DA.net.updateLobby(partial)`, `DA.net.sendInput(inputObj)`, `DA.net.sendSnapshot(snapshotObj)`, `DA.net.queueSfx(sfxKey, opts)`, `DA.net.sendMatchControl(action, payload)` (`"start_match"`, `"rematch_request"`, `"return_lobby"`), plus combat helpers `DA.startOnlineMatch()`, `DA.requestOnlineRematch()`, and `DA.returnToOnlineLobby()`.
7. **Optional Supabase Cloud Sync & Match Analytics (`window.DA_CLOUD_CONFIG` & `window.DA.cloud` in [`nuvem.js`](nuvem.js) — `v17.2`):**
   - **Database Setup:** Paste [`supabase/schema.sql`](supabase/schema.sql) into the Supabase SQL Editor to create `public.player_profiles` (strict per-user RLS) and `public.match_analytics` (controlled public insert, admin-only reads).
   - **Configuration (`dados.js` or `localStorage['da_cloud_cfg_v1']`):** Set `window.DA_CLOUD_CONFIG = { url: "https://YOUR-PROJECT.supabase.co", anonKey: "YOUR_PUBLISHABLE_ANON_KEY", telemetryEnabled: true }`. Leaving `url` or `anonKey` empty preserves silent offline Guest Mode with zero console errors.
   - **Public API (`window.DA.cloud`):** `isConfigured()`, `isSignedIn()`, `getSession()`, `signUp(email, password)`, `signIn(email, password)`, `signOut()`, `syncProfile(localProfile)`, `logMatchAnalytics(payload)`, `mergeProfiles(localProfile, remoteProfile)`, and `mergeStoryProgress(localStory, remoteStory)`. Session state is persisted in `localStorage['da_cloud_session_v1']` without ever removing `da_profile_v1`.
8. **PWA (`manifest.json` & `sw.js`):** update `name`, `short_name`, and `CACHE_NAME` before deploying your fork or conversion to GitHub Pages.
