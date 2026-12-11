<div align="center">

🌐 **English** | [Português (BR)](MODDING_GUIDE.pt-BR.md)

# 🛠️ Modding & Total Conversion Guide — Dragon Arena 2D (`v16.1`)

[![Engine](https://img.shields.io/badge/Engine-window.DA_(Zero--Build)-f7df1e?style=for-the-badge)](#golden-rule-windowda-without-es-modules-importexport)
[![Version](https://img.shields.io/badge/Version-v16.1-ff6b00?style=for-the-badge)](#global-combat-balance-constants-config--v161)
[![Status](https://img.shields.io/badge/Status-Active_Development-2ea44f?style=for-the-badge)](README.md#-public-roadmap--development-status)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

*Step-by-step guide to adding races, skills, fighters, transformations, vector visuals, and total conversions.*

[← Back to README](README.md) • [Report a Bug / Suggest Idea](https://github.com/77Near77/dragon-arena-2d/issues)

</div>

> **Note:** Dragon Arena 2D is in **active development** (`v16.1`). Upcoming updates (`v16.2+`) will continue expanding combat mechanics, visuals, audio, and modding hooks. All JavaScript object keys, array names, and engine enum strings below match the live codebase verbatim.

---

## 📋 Table of Contents

- [Golden Rule: `window.DA` Without ES Modules (`import`/`export`)](#golden-rule-windowda-without-es-modules-importexport)
- [Step 1: Add a New Race in `RACAS` & Heavy `[U]` Signature in `PESADOS_U`](#step-1-add-a-new-race-in-racas--heavy-u-signature-in-pesados_u)
- [Step 2: Create Skills in `HABILIDADES` (`dados.js`)](#step-2-create-skills-in-habilidades-dadosjs)
- [Step 3: Register a New Fighter (`PERSONAGENS`, `TRANSFORMACOES_E_RECURSOS`, `PERFIL_PERSONAGEM`)](#step-3-register-a-new-fighter-personagens-transformacoes_e_recursos-and-perfil_personagem)
- [Step 4: Vector Visuals / Portraits in `render.js` & Balance Validation in `dev-lab.html`](#step-4-vector-visuals--portraits-in-renderjs--balance-validation-in-dev-labhtml)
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
  `dados.js` → `audio.js` → `render.js` → `efeitos.js` → `fisica.js` → `ia.js` → `combate.js` → inline UI controller.
- **In [`dev-lab.html`](dev-lab.html) (Headless 60Hz mode):**
  Defines `window.DA_HEADLESS_LAB = true` and stubs (`render`, `resizeCanvas`, `updateCamera`) before loading `dados.js` → `audio.js` → `efeitos.js` → `fisica.js` → `ia.js` → `combate.js` (**without** `render.js`).

> **Tip:** Always guard `document` access with `typeof document !== "undefined"` inside data and logic functions to preserve compatibility with the headless simulator and Node-based tests.

### Global Combat Balance Constants (`CONFIG` — `v16.1`)
In [`dados.js`](dados.js), the `CONFIG` object centralizes core pacing and combat fairness parameters:
- `grabRangeBase` (`108`): base pixel reach for the `[U]` grab (Namekians apply `1.35×` ≈ `146 px`).
- `grabStartup` (`0.11`): startup time in seconds (`110ms`) before the grab connects, allowing fast `[J]` light attacks to interrupt the exchange.
- `comboBreakerKiCost` (`22`), `comboBreakerCooldown` (`4.5`), `comboBreakerMinHits` (`2`), `comboBreakerInvuln` (`0.35`): **Combo Breaker** rules when pressing `[L]` during *hitstun*.
- `hitstopLightFinal` (`0.035`), `hitstopHeavy` (`0.065`), `hitstopUltimate` (`0.090`): brief impact freeze frames on the 4th `[J]` hit, `[U]` heavy attacks / *Perfect Parry*, and Ultimate techniques.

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

## Step 4: Vector Visuals / Portraits in `render.js` & Balance Validation in `dev-lab.html`

### 4.1. How Vector Rendering Works in [`render.js`](render.js)
Even without editing `render.js`, every new fighter automatically receives:
- **Body & proportions** from `silhueta` (`SILHOUETTE_METRICS`: `padrao`, `gordo`, `esbelto`, `pequeno`, `gigante`, `musculoso`, `oozaru`).
- **Outfit, trim, hair, and skin palette** from `corPrimaria`, `corSecundaria`, `corCabelo`, and `corPele`.
- **Circular Fighter Select avatar** auto-generated via `generateFighterAvatarDataURL(...)`.
- **Dynamic HUD portrait** drawn in real time by `drawFighterPortrait(...)`, reacting to damage, transformations, and combat mood.

To add bespoke visual traits (cape, helmet, scar, unique hairstyle, halo, etc.), open [`render.js`](render.js) and locate `drawFighterBody(...)` (around line `1518`):
1. Create a flag from `estiloVisual` (which receives `personagem.id`):
   ```js
   const isSolaris = estiloVisual === "solaris_prime";
   ```
2. Use `isSolaris` when drawing the torso/armor or inside the hair & accessories block (around lines `3695–4550`, where `raca.estiloCabelo` and `estiloVisual` are handled). Because both `generateFighterAvatarDataURL` and `drawFighterPortrait` also call `drawFighterBody`, your custom artwork appears in **combat**, the **HUD**, and the **roster card** automatically.

### 4.2. Balance Validation in [`dev-lab.html`](dev-lab.html)
Before publishing your fighter or mod:
1. Open [`dev-lab.html`](dev-lab.html) directly in your browser (`file://`).
2. Start with **Mode 3: Batch 1v1 Duel**:
   - Pit your new fighter against roster benchmarks (e.g., `goku_fim`, `vegeta_z`, `super_buu`).
   - Set **20** or **50 fights**, enable **Side Mirroring (`P1 ↔ P2`)**, and enter a **PRNG Seed** (e.g., `v16-test`) for deterministic, reproducible runs.
3. Next, run **Mode 1: Official Roster Benchmark** (or filter by race/class) and export the `.csv` telemetry.
4. **Healthy balance targets:**
   - Overall win rate between **45% and 55%** in neutral matchups.
   - `P1` vs `P2` symmetry close to **50% / 50%** with side mirroring enabled.
   - If a fighter is over- or under-performing, tweak multipliers in `PERFIL_PERSONAGEM` or `TRANSFORMACOES_E_RECURSOS` and re-run with the exact same seed to measure the delta.

---

## 🌌 Converting the Engine to Another Anime or Original Universe

Because core combat mechanics (360° flight, combos, *Parry*, *Beam Clash*, height-fall damage, `2v2`, Story Mode, and Tournaments) are data-driven inside [`dados.js`](dados.js), you can build a **total conversion** without rewriting the engine:

1. **Arenas ([`dados.js`](dados.js) → `ARENAS`):** replace stage names and color palettes (`skyStops`, `groundTop`, `farMountainColor`, `rockColor`) to match your world.
2. **Races & Classes (`RACAS`, `CLASSES`, `PESADOS_U`):** repurpose races into clans, factions, or fighting styles (e.g., *Shinobi*, *Soul Reapers*, *Hunters*, *Mechs*).
3. **Roster, Skills & Transformations (`PERSONAGENS`, `HABILIDADES`, `TRANSFORMACOES_E_RECURSOS`, `FUSOES`):** swap out the 86 fighters and 143 skills for your own characters, forms, and fusion pairs.
4. **Campaign (`STORY_SAGAS`):** author custom sagas, episodes, pre-fight dialogues, and special match rules.
5. **Custom Audio ([`audio.js`](audio.js)):** alongside the built-in Web Audio synthesizer, you can define `window.DA_CUSTOM_AUDIO = { beam_fire: "sfx/my_beam.mp3", transform: "sfx/my_transform.ogg" }` (any unmapped key automatically falls back to procedural audio).
6. **PWA (`manifest.json` & `sw.js`):** update `name`, `short_name`, and `CACHE_NAME` before deploying your fork or conversion to GitHub Pages.
