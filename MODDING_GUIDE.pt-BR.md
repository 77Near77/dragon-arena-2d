<div align="center">

🌐 [English](MODDING_GUIDE.md) | **Português (BR)** • [← Voltar ao README (PT-BR)](README.pt-BR.md)

</div>

# 🛠️ Guia de Modding & Expansão — Dragon Arena 2D (`v17.2`)

Este guia mostra passo a passo como adicionar **novas raças**, **técnicas**, **lutadores**, **transformações/recursos**, **visuais no Canvas** e até converter o motor para **outro anime ou universo original**.

---

## ⚠️ Regra de Ouro: `window.DA` sem ES Modules (`import`/`export`)

O Dragon Arena 2D foi projetado para abrir com **duplo clique local (`file://`)** e também rodar online no **GitHub Pages / PWA**, sem bundler ou servidor obrigatório. Navegadores bloqueiam `import`/`export` de ES Modules em `file://` por segurança (CORS), portanto **não use `import` nem `export`**.

Todos os módulos `.js` usam o padrão **IIFE** compartilhando o namespace global `window.DA`:

```js
(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});
    const { ESTADOS, CONFIG, gameState } = DA;

    // Seu código aqui...

    Object.assign(DA, {
        minhaNovaFuncao
    });
})();
```

### Ordem obrigatória dos `<script>`
- **Em [`index.html`](./index.html):**
  `dados.js` → `audio.js` → `render.js` → `efeitos.js` → `fisica.js` → `ia.js` → PeerJS CDN → `rede.js` → `nuvem.js` → `combate.js` → controlador inline da UI.
- **Em [`dev-lab.html`](./dev-lab.html) (Batch Headless + Inspetor Visual):**
  Define `window.DA_HEADLESS_LAB = true` e carrega os scripts na ordem padrão (`dados.js` → `audio.js` → `render.js` → `efeitos.js` → `fisica.js` → `ia.js` → `combate.js`) com um `<canvas id="gameCanvas">` ao vivo para o Modo 4 (`VISUAL_INSPECTOR`), enquanto os Modos 1–3 pulam a renderização para rodar lotes headless em 60Hz na velocidade máxima.

> **Dica:** nunca acesse `document` sem checar `typeof document !== "undefined"` dentro de funções de lógica/dados, para manter compatibilidade com o simulador headless e testes em Node.

### Constantes de Equilíbrio (`CONFIG` — `v17.2`), `TRAINING_CATEGORIES`, `BGM_TRACKS`, `VOICE_CLIPS` & Internacionalização (`IDIOMAS`)
Em [`dados.js`](./dados.js), o objeto `CONFIG` centraliza os parâmetros globais de ritmo, barras de vida e choques de combate:
- `hpBarsDefault` (`2`), `hpBarsLongModeDefault` (`3`), `hpBarColors`: quantidade padrão de barras de vida (`1–5`) para partidas normais vs. 2v2/Esferas (`timer = 60 + (hpBars - 1) * 30` segundos).
- `powerClashWindow` (`0.20`), `powerClashDuration` (`1.20`), `powerClashRange` (`115`): janela de ativação, duração do duelo de botões e distância máxima da **Disputa de Força** `[U]` vs `[U]`.
- `meleeClashDuration` (`0.45`), `meleeClashKiGain` (`8`), `meleeClashWindow` (`0.08`): troca de socos simultâneos e bônus de Ki.
- `dragonPursuitWindow` (`0.45`), `dragonPursuitKiCost` (`10`): janela e custo de Ki do **Dragon Pursuit** após arremessos.
- `vanishWarWindow` (`0.30`), `vanishWarMaxExchanges` (`2`): janela e limite de contra-teleportes em cadeia (**Z-Vanish Wars**).
- `grabRangeBase` (`108`): alcance base em pixels do agarrão `[U]` (Namekuseijin aplica `1.35×` ≈ `146 px`).
- `grabStartup` (`0.11`): tempo em segundos (`110ms`) antes da captura efetiva do agarrão, permitindo que golpes leves `[J]` interrompam a troca.
- `comboBreakerKiCost` (`22`), `comboBreakerCooldown` (`4.5`), `comboBreakerMinHits` (`2`), `comboBreakerInvuln` (`0.35`): regras do **Escape de Combo** em `[L]` durante *hitstun*.
- `hitstopLightFinal` (`0.035`), `hitstopHeavy` (`0.065`), `hitstopUltimate` (`0.090`): congelamento breve de impacto no 4º hit de `[J]`, golpes pesados `[U]` / *Parry Perfeito* e Técnicas Supremas.
- `TRAINING_CATEGORIES` (array em [`dados.js`](./dados.js)): define as 6 categorias de Treino Prático (`id`, `titulo`, `icone`, `descricao`, `objetivos: [{ id, texto }]`), detectadas automaticamente por `DA.completeTrainingObjective(objId)` em [`combate.js`](./combate.js).
- **Internacionalização (`IDIOMAS` e `window.DA.t(key, vars)` — `v16.3a`):** [`dados.js`](./dados.js) exporta o dicionário modular `IDIOMAS` (`"pt-BR"` e `"en"`), `LANG_STORAGE_KEY` (`"da_lang_v1"`), `DA.getLanguage()`, `DA.setLanguage(lang)`, `DA.t(key, vars)` e `DA.applyTranslations(rootEl)`.
  - Para traduzir o jogo para outro idioma (como Espanhol `"es"`), adicione uma chave `"es": { ... }` em `IDIOMAS` espelhando todas as chaves de `"pt-BR"`, aceite `"es"` em `normalizeLanguage(lang)` e chame `window.DA.setLanguage("es")`.
  - Elementos HTML com `data-i18n="chave"` (ou `data-i18n-placeholder` / `data-i18n-title`) são atualizados automaticamente por `DA.applyTranslations()`, enquanto avisos de combate em [`combate.js`](./combate.js) chamam `DA.t(key, vars)`. No Modo História, episódios suportam `textoEn`, `tituloEn`, `subtituloEn` e `descricaoEn` em `DA.getStoryEpisode(...)`.

---

## Passo 1: Adicionar uma Nova Raça em `RACAS` e Assinatura `[U]` em `PESADOS_U`

Abra [`dados.js`](./dados.js) e localize o objeto `RACAS` (por volta da linha `2195`). Cada chave define os atributos base, tipo de ataque `[K]`, paleta padrão, estilo de cabelo e passiva racial.

### 1.1. Cadastrando em `RACAS` (`dados.js`)

```js
ciborgue_solar: {
    id: "ciborgue_solar",
    tag: "CIBORGUE",
    nome: "Ciborgues Solares",
    nomeExibicao: "CIBORGUE SOLAR",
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
    velMod: 1.02,                  // Opcional: multiplicador de velocidade base
    kiCargaMod: 1.04,              // Opcional: multiplicador de carga de Ki
    tipoK: "projetil",             // "projetil", "elastico", "death_beam", "projetil_sombrio", "hakai_orb" ou "padrao"
    corAura: "#f59e0b",
    corEnergia: "#fbbf24",
    corEnergiaNucleo: "#fefce8",
    corTraje: "#1e293b",
    corDetalhe: "#f59e0b",
    corFaixa: "#ef4444",
    corPele: "#f5caa0",
    corCabelo: "#0f172a",
    estiloCabelo: "ciborgue_solar", // Usado em render.js (ou reutilize "saiyajin", "humano", "anjo", etc.)
    estiloRacial: {
        personalidadeIA: "disciplinado"
    },
    passivaConfig: {
        // Parâmetros lidos pela lógica de combate se você implementar uma passiva customizada
    },
    passiva: {
        nome: "Núcleo Fotônico",
        descricaoCurta: "Equilíbrio ofensivo com alta reserva de Ki"
    }
}
```

### 1.2. Assinatura do Golpe Pesado `[U]` em `PESADOS_U` (`dados.js`)

Logo abaixo de `COMBO_STEPS`, localize `PESADOS_U.byRace` (e `PESADOS_U.overrides` para exceções por personagem):

```js
ciborgue_solar: {
    grabName: "Trava Fotônica",
    spinName: "Impacto Solar",
    visualType: "kinetic_bash", // Visual suportado: meteor_dive, mystic_palm, majin_ball, imperial_pierce,
                                // kinetic_bash, dragon_palm, abyssal_slash, telekinetic_hold, hakai_rush,
                                // staff_pulse, vengeful_charge, elite_squad, dark_dragon, colossus_slam,
                                // brutal_ram, janemba_cubes, power_pole, saiyan_impact
    rangedGrab: false,          // true permite agarrão à distância (ex: Namek / Shin-jin)
    grabReachMult: 1.10,        // Opcional: multiplicador de alcance do agarrão
    slamAngleBias: 1.12         // Opcional: força/inclinação da queda por altura
}
```

### 1.3. Integração opcional na UI, IA e Matriz
- **Tela de Seleção ([`index.html`](./index.html)):** adicione `{ racaId: "ciborgue_solar", label: "Ciborgues Solares" }` no array `groups` dentro de `buildRosterGrid()` para a nova raça aparecer agrupada na grade.
- **Técnicas padrão da raça:** adicione a chave em `DEFAULT_SKILLS_BY_RACE` em [`combate.js`](./combate.js) e [`dev-lab.html`](./dev-lab.html) (usado na Matriz Raça × Classe).
- **Humor de Combate da IA ([`ia.js`](./ia.js)):** opcionalmente adicione um ramo para o novo `racaId` em `updateCombatMood` e `getMoodModifiers`.

---

## Passo 2: Criar Técnicas em `HABILIDADES` (`dados.js`)

No objeto `HABILIDADES` (início de [`dados.js`](./dados.js)), cada técnica define `slot`:
- `"especial"` → disparada ao **tocar** `[I]`
- `"ultimate"` → carregada ao **segurar** `[I]`

O motor suporta **6 tipos** (`tipo`):

### 1. `feixe` (Beam contínuo — participa de *Beam Clash*)
```js
raio_solar: {
    id: "raio_solar",
    nome: "RAIO SOLAR",
    slot: "especial",
    tipo: "feixe",
    tier: 3,
    danoBase: 19,
    custoKi: 50,
    cooldown: 1.5,
    larguraFeixe: 34,     // Opcional
    corNucleo: "#fef9c3",
    corAura: "#f59e0b"
}
```

### 2. `esfera` (Projétil gigante carregável com explosão em área)
```js
estrela_cadente: {
    id: "estrela_cadente",
    nome: "ESTRELA CADENTE",
    slot: "ultimate",
    tipo: "esfera",
    tier: 5,
    danoBase: 31,
    custoKi: 50,
    cooldown: 4.0,
    tempoCargaMax: 1.40,
    raioMult: 1.10,       // Opcional
    corNucleo: "#ffffff",
    corAura: "#f97316"
}
```

### 3. `perfurante` (Feixe fino ultrarrápido com penetração de defesa)
```js
lanca_fotonica: {
    id: "lanca_fotonica",
    nome: "LANÇA FOTÔNICA",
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

### 4. `rajada_rapida` (Rajada sequencial de múltiplos projéteis)
```js
salva_prismatica: {
    id: "salva_prismatica",
    nome: "SALVA PRISMÁTICA",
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

### 5. `explosao_area` (Onda expansiva centrada no lutador)
```js
pulso_supernova: {
    id: "pulso_supernova",
    nome: "PULSO SUPERNOVA",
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

### 6. `cortante` (Disco ou onda de lâmina com alta penetração)
```js
lamina_eclipse: {
    id: "lamina_eclipse",
    nome: "LÂMINA ECLIPSE",
    slot: "especial",
    tipo: "cortante",
    tier: 3,
    danoBase: 17,
    custoKi: 45,
    cooldown: 1.70,
    penetracaoDefesa: 0.55,
    velocidade: 880,
    raio: 27,
    formaProjetil: "onda_lamina", // Opcional: estilo visual de lâmina em arco
    corNucleo: "#fbcfe8",
    corAura: "#db2777"
}
```

---

## Passo 3: Cadastrar Novo Lutador (`PERSONAGENS`, `TRANSFORMACOES_E_RECURSOS` e `PERFIL_PERSONAGEM`)

Todos esses registros ficam em [`dados.js`](./dados.js).

### 3.1. Cadastro em `PERSONAGENS`
Adicione um objeto ao array `PERSONAGENS` (por volta da linha `3013`):

```js
{
    id: "solaris_prime",
    nome: "Solaris",
    saga: "Filmes & Especiais",    // Ex: "Saga Super", "Saga Majin Buu", "Dragon Ball Clássico", etc.
    racaId: "ciborgue_solar",      // Ou qualquer raça existente (ex: "saiyajin", "humano", "anjo")
    classeId: "tatico",            // "duelista" | "guerreiro" | "mago" | "juggernaut" | "tatico"
    especialId: "raio_solar",
    ultimateId: "estrela_cadente",
    silhueta: "esbelto",           // "padrao" | "gordo" | "esbelto" | "pequeno" | "gigante" | "musculoso" | "oozaru"
    linhagem: "ciborgue_solar",
    corPrimaria: "#1e293b",
    corSecundaria: "#f59e0b",
    corCabelo: "#fde047",
    corPele: "#f5caa0",            // Opcional: sobrescreve a cor de pele da raça
    propulsaoAerea: null           // Opcional: "nuvem_voadora" ou "jetpack"
}
```

### 3.2. Configurar `[O]` em `TRANSFORMACOES_E_RECURSOS`
Você pode escolher entre **3 formatos** para o botão `[O]`:

#### Opção A: Recurso Tático Único (`tipo: "recurso"`)
```js
solaris_prime: {
    tipo: "recurso",
    subtipo: "explosao_ki", // Ou subtipos nativos como "bastao_magico", "barreira_cinetica", etc.
    nome: "SOBRECARGA SOLAR",
    custoKi: 35,
    cooldown: 12.0,
    duracao: 6.0,
    danoMult: 1.12,
    velMult: 1.10,
    cor: "#f59e0b"
}
```

#### Opção B: Transformação Linear (`tipo: "transformacao"`)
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
            nome: "MODO SUPERNOVA",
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
            especialIdOverride: "lanca_fotonica",   // Opcional
            ultimateIdOverride: "pulso_supernova",  // Opcional
            modificadores: []
        }
    ]
}
```

#### Opção C: Transformação Ramificada (`tipo: "transformacao_ramificada"` — Segurar `[O]` + `J/K/U/L`)
```js
solaris_prime: {
    tipo: "transformacao_ramificada",
    custoKi: 45,
    cooldown: 3.0,
    defaultTapKey: "j",
    formas: [
        { nome: "BASE", classeId: "tatico", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.0, velMult: 1.0, kiRegenMult: 1.0, guardaMult: 1.0, alcanceMult: 1.0, modificadores: [] },
        { nome: "FORMA ÁGIL", custoKi: 40, classeId: "duelista", corAura: "#38bdf8", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.05, velMult: 1.12, kiRegenMult: 1.05, guardaMult: 1.0, alcanceMult: 1.0, modificadores: [] },
        { nome: "FORMA TITÃ", custoKi: 50, classeId: "juggernaut", corAura: "#ef4444", escalaVisual: 1.12, escalaFisica: 1.05, danoMult: 1.12, velMult: 0.96, kiRegenMult: 1.0, guardaMult: 1.10, alcanceMult: 1.05, modificadores: [] }
    ],
    ramos: {
        j: { key: "J", nome: "FORMA ÁGIL", formIndex: 1, custoKi: 40 },
        k: { key: "K", nome: "FORMA TITÃ", formIndex: 2, custoKi: 50 },
        l: { key: "L", nome: "REVERTER À BASE", formIndex: 0, isRevert: true, kiRefund: 15 }
    }
}
```

### 3.3. Ajuste Fino em `PERFIL_PERSONAGEM` (`dados.js`)
Adicione a entrada com o mesmo `id` para ajustar multiplicadores sutis e o comportamento tático da IA (campos omitidos herdam `DEFAULT_PERFIL_PERSONAGEM`):

```js
solaris_prime: {
    titulo: "Engenharia Solar",
    comboVelMult: 1.04,
    especialPrepMult: 0.94,
    ultimateRaioMult: 1.05,
    iaPreferencia: { meleeBias: 1.05, beamBias: 1.12, guardBias: 1.06 },
    formas: {
        "MODO SUPERNOVA": {
            especialDanoMult: 1.06,
            iaPreferencia: { beamBias: 1.18, ultimateBias: 1.10 }
        }
    }
}
```

---

## Passo 4: Visual Vetorial, Sprite Sheets (`window.DA_CUSTOM_SPRITES`) e Inspetores no `dev-lab.html`

### 4.1. Como funciona o Visual Vetorial em [`render.js`](./render.js) (Anime 2.5D)
Mesmo sem editar `render.js`, todo personagem novo já recebe automaticamente:
- **Corpo e proporções** pela propriedade `silhueta` (`SILHOUETTE_METRICS`: `padrao`, `gordo`, `esbelto`, `pequeno`, `gigante`, `musculoso`, `oozaru`).
- **Direção de arte Anime 2.5D:** inclinação dinâmica por velocidade/ataque (`computeFighterLeanAngle`), *cel-shading* em 2 tons (`celShadow` / `celLight`), expressões faciais reativas via `getFighterExpression` (`focused`, `effort`, `intense`, `pain`) e auras em camadas (`renderCelShadedAuraFlames`).
- **Paleta de traje, detalhes, cabelo e pele** vinda de `corPrimaria`, `corSecundaria`, `corCabelo`, `corPele`.
- **Avatar circular na tela de seleção** gerado automaticamente via `generateFighterAvatarDataURL(...)`.
- **Retrato dinâmico no HUD** desenhado em tempo real por `drawFighterPortrait(...)`, reagindo a dano, transformações e humor de combate.

Para criar traços exclusivos (capa, capacete, cicatriz, corte de cabelo inédito, auréola, etc.), abra [`render.js`](./render.js) e localize `drawFighterBody(...)`:
1. Crie uma flag a partir de `estiloVisual` (que recebe `personagem.id`):
   ```js
   const isSolaris = estiloVisual === "solaris_prime";
   ```
2. Use `isSolaris` no desenho do tronco/armadura ou no bloco de cabelos/acessórios (onde `raca.estiloCabelo` e `estiloVisual` são tratados). Como `generateFighterAvatarDataURL` e `drawFighterPortrait` também chamam `drawFighterBody`, o visual customizado aparece na **luta**, no **HUD** e no **card de seleção** de uma só vez.

### 4.2. Sprite Sheets Opcionais (`window.DA_CUSTOM_SPRITES` — Pronto para PixelLab)
Na `v16.5`, você pode substituir o corpo vetorial de qualquer lutador por uma folha de sprites (ex.: exportada do PixelLab) registrando-a em `window.DA_CUSTOM_SPRITES` pelo `id` do lutador (ou `estiloVisual` / `raca.id`):

```js
const spriteImg = new Image();
spriteImg.src = "assets/sprites/solaris_sheet.png";

window.DA_CUSTOM_SPRITES = window.DA_CUSTOM_SPRITES || {};
window.DA_CUSTOM_SPRITES.solaris_prime = {
    img: spriteImg,
    frameWidth: 64,
    frameHeight: 64,
    targetHeight: 74,     // Opcional: altura renderizada na arena (padrão: 74)
    flipDefault: false,   // Opcional: espelha horizontalmente se o sprite olhar para a esquerda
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
- **Mapeamento de Estados:** `resolveCustomSpriteAnimKey` procura primeiro a chave exata de `ESTADOS` (ex.: `ATACANDO_J`, `DEFENDENDO`, `KO`) e depois os aliases semânticos (`ko`, `hit`, `charge`, `guard`, `dash`, `special`, `heavy`, `attack`, `idle`). Cada entrada também aceita coordenadas explícitas `{ x, y, frames, fps }`.
- **Fallback Vetorial Automático:** se o lutador não estiver registrado ou `cfg.img` ainda não tiver carregado (`!cfg.img.complete || cfg.img.naturalWidth <= 0`), `tryRenderCustomSprite` retorna `false` e o motor desenha automaticamente o corpo vetorial `drawFighterBody(...)` sem erros.

### 4.3. Validar Integridade (Auditor QA), Inspetores de Debug & Equilíbrio no [`dev-lab.html`](./dev-lab.html)
Antes de publicar seu personagem ou mod:
1. Abra [`dev-lab.html`](./dev-lab.html) diretamente no navegador (`file://`).
2. Clique em **"🛡️ Auditor QA (Elenco, História & Idiomas)"** (`window.DA_DEV_LAB.runQaIntegrityAudit()`) para garantir que todo lutador (`PERSONAGENS` canônicos ou bônus marcados com `whatIf: true` e `unlockRule: { anyIds, minDiff }`) possua `racaId`, `classeId`, `especialId` e `ultimateId` válidos, que todas as sagas em `STORY_SAGAS` apontem para lutadores e arenas reais e que `IDIOMAS["pt-BR"]` e `"en"` não tenham chaves faltando.
3. **Inspetor Visual de Hitboxes, Frame Stepper & Raio-X da IA (`v16.5`):**
   Acesse a aba **"4. 🔬 Inspetor Visual, Frame Stepper & Raio-X da IA"** (`VISUAL_INSPECTOR`) para inspecionar hitboxes e decisões da CPU ao vivo no `<canvas id="gameCanvas">` em qualquer cenário de `ARENAS` ou `STORY_SCENES`, ou controle via console/scripts:
   - **`window.DA.debugOverlay = { hitboxes: false, aiTracer: false }`:**
     - `hitboxes: true` desenha overlays translúcidos em [`render.js`](./render.js) (**Verde** = Hurtbox, **Vermelho** = Hitbox ativa de golpes/giros/elástico/feixes/projéteis/área, **Amarelo tracejado** = alcance do agarrão `[U]`, **Roxo** = ponto fraco dorsal de Colossos/Oozaru) mais a legenda na tela. Zero alocações quando `false`.
     - `aiTracer: true` ativa a telemetria sem sobrecarga em [`ia.js`](./ia.js), preenchendo `fighter.aiDebug = { state, action, reason, reactionDelayMs, distance, kiPct, guardPct, recentLog }` (limitado às últimas `20` transições). Limpo automaticamente para `null` quando desativado ou em `resetMatch()`.
   - **`window.DA.stepDebugFrame(dt = 1 / 60)`:** avança exatamente 1 passo fixo de simulação (`stepSimulation`) mesmo com o jogo pausado (`gameState.paused === true`), re-renderiza o canvas e retorna `{ simFrame, time }`.
4. Depois teste primeiro no modo **3. Duelo 1v1 em Lote**:
   - Escolha seu novo lutador contra referências do elenco (ex.: `goku_fim`, `vegeta_z`, `super_buu`).
   - Defina **20** ou **50 lutas**, marque **Espelhamento de Lados (P1 ↔ P2)** e informe uma **Seed PRNG** (ex.: `v16-test`) para resultados reproduzíveis.
5. Depois rode **1. Benchmark Elenco Oficial** (ou filtre pela raça/classe) e exporte o `.csv`.
6. **Critérios saudáveis de balanceamento:**
   - Taxa de vitória geral entre **45% e 55%** em confrontos neutros.
   - Equilíbrio P1 vs P2 próximo de **50% / 50%** com espelhamento ligado.
   - Se estiver forte ou fraco demais, ajuste os multiplicadores em `PERFIL_PERSONAGEM` ou `TRANSFORMACOES_E_RECURSOS` e rode o mesmo seed novamente para comparar o impacto exato.

---

## 🌌 Convertendo a Engine para Outro Anime ou Universo Original

Como toda a mecânica (voo 360°, combos, *Parry*, *Beam Clash*, queda por altura, 2v2, Modo História e Torneios) é guiada por dados em [`dados.js`](./dados.js), você pode criar um **total conversion** sem reescrever o motor:

1. **Arenas ([`dados.js`](./dados.js) → `ARENAS`):** troque nomes e paletas (`skyStops`, `groundTop`, `farMountainColor`, `rockColor`) para cenários do seu universo.
2. **Raças & Classes (`RACAS`, `CLASSES`, `PESADOS_U`):** renomeie as raças para clãs, organizações ou estilos de luta (ex.: *Ninjas*, *Shinigamis*, *Caçadores*, *Mechas*).
3. **Elenco, Técnicas & Transformações (`PERSONAGENS`, `HABILIDADES`, `TRANSFORMACOES_E_RECURSOS`, `FUSOES`):** substitua os 86 lutadores e 143 habilidades pelos seus personagens, transformações e fusões.
4. **Campanha & Cenários Históricos (`STORY_SAGAS` e `STORY_SCENES`):**
   - Crie suas próprias sagas, episódios, falas pré-luta e regras especiais dentro de `STORY_SAGAS`.
   - Vincule um episódio a um cenário 2.5D exclusivo definindo `sceneId` no objeto do episódio (por exemplo, `sceneId: "orbita_vegeta"`). Chaves nativas em `STORY_SCENES` ([`dados.js`](./dados.js)):
     - `torre_karin` (*Torre de Karin*)
     - `torre_musculo` (*Torre Músculo Nevada*)
     - `orbita_vegeta` (*Órbita Espacial do Planeta Vegeta*)
     - `arvore_sagrada` (*Árvore Sagrada*)
     - `novo_vegeta` (*Planeta Novo Vegeta*)
     - `dimensao_janemba` (*Dimensão das Esferas de Cristal*)
     - `arena_outro_mundo` (*Arena Celestial do Outro Mundo*)
   - Cada entrada de `STORY_SCENES` define `{ id, nomePt, nomeEn, trackBgm }`. Quando um episódio possui `sceneId`, `gameState.storySceneId` aciona [`render.js`](./render.js) (`renderStorySceneBackdrop` / `renderStorySceneGround`) e [`audio.js`](./audio.js) (`trackBgm`) automaticamente; episódios sem `sceneId` renderizam sua `arenaId` padrão.
5. **Áudio Customizado, Trilhas BGM & Pacotes de Voz ([`audio.js`](./audio.js) e [`dados.js`](./dados.js)):**
   - **Estrutura Padrão de Pastas (Pronto para Suno & ElevenLabs):**
     - `assets/audio/bgm/` — `menu_theme.mp3`, `arena_tenkaichi.mp3`, `arena_namek.mp3`, `arena_namek_chamas.mp3`, `arena_vale.mp3` (fallback), `arena_sala_tempo.mp3`, `arena_cell.mp3`, `arena_supremo.mp3`, `arena_torneio_poder.mp3` (mapeados em `DA.BGM_TRACKS`).
     - `assets/audio/voice/announcer/{pt-BR|en}/` — `fight.mp3`, `ko.mp3`, `beam_clash.mp3`, `power_clash.mp3`, `combo_breaker.mp3`, `shenron.mp3`, `victory.mp3` (mapeados em `DA.VOICE_CLIPS.announcer`).
     - `assets/audio/voice/narrator/{pt-BR|en}/` — `<sagaId>.mp3` (`saga_classico.mp3`, ..., `saga_torneios.mp3`, mapeados em `DA.VOICE_CLIPS.narrator`).
   - **Hooks de Modding (`window.DA_CUSTOM_AUDIO` e `window.DA_CUSTOM_VOICE`):**
     - **Opt-In Zero 404 (`v17.0`):** A busca por arquivos externos `.mp3` de BGM e voz fica desativada por padrão para manter o console sem erros 404 enquanto as pastas estiverem vazias. Ative pelo checkbox **"Usar Áudios Externos"** no painel de Áudio (`DA.setExternalAudioEnabled(true)`) ou definindo:
       ```js
       window.DA_CUSTOM_AUDIO = { enabled: true, beam_fire: "sfx/meu_golpe.mp3", bgm_menu: "music/meu_menu.ogg" };
       window.DA_CUSTOM_VOICE = { enabled: true, fight: { "pt-BR": "voz/lutar.mp3", "en": "voz/fight.mp3" }, narrator: { saga_classico: "voz/intro.mp3" } };
       ```
     - Arquivos `.mp3`/`.ogg` ausentes recorrem ao fallback procedural Web Audio ou silêncio limpo.
6. **API de Rede Online P2P (`window.DA.net` em [`rede.js`](./rede.js) — `v17.0`):**
   - **Ciclo da Sala:** `DA.net.createRoom(mode)` (`"1v1_online"` ou `"2v2_coop_online"`, retorna código de 5 letras), `DA.net.joinRoom(code)`, `DA.net.disconnect()`, `DA.net.generateRoomCode()`.
   - **Estado & Eventos:** `DA.net.status` (`"offline" | "creating" | "waiting" | "connecting" | "connected" | "disconnected" | "error"`), `DA.net.role` (`"host" | "guest" | null`), `DA.net.roomCode`, `DA.net.pingMs`, `DA.net.lobbyState`. Inscreva-se via `DA.net.on(eventName, fn)` (`"status"`, `"lobby_sync"`, `"ping"`, `"input"`, `"state"`, `"match_control"`, `"disconnect"`, `"error"`).
   - **Sincronização & Partida:** `DA.net.updateLobby(partial)`, `DA.net.sendInput(inputObj)`, `DA.net.sendSnapshot(snapshotObj)`, `DA.net.queueSfx(sfxKey, opts)`, `DA.net.sendMatchControl(action, payload)` (`"start_match"`, `"rematch_request"`, `"return_lobby"`), além dos helpers de combate `DA.startOnlineMatch()`, `DA.requestOnlineRematch()` e `DA.returnToOnlineLobby()`.
7. **Nuvem Opcional Supabase & Telemetria Anonimizada (`window.DA_CLOUD_CONFIG` e `window.DA.cloud` em [`nuvem.js`](./nuvem.js) — `v17.2`):**
   - **Configuração do Banco:** Cole [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor do Supabase para criar `public.player_profiles` (RLS por usuário) e `public.match_analytics` (insert público controlado e leitura restrita a admins).
   - **Chaves (`dados.js` ou `localStorage['da_cloud_cfg_v1']`):** Preencha `window.DA_CLOUD_CONFIG = { url: "https://SEU-PROJETO.supabase.co", anonKey: "SUA_ANON_KEY", telemetryEnabled: true }`. Com `url` ou `anonKey` vazios, o jogo opera em Modo Visitante offline silencioso sem erros no console.
   - **API Pública (`window.DA.cloud`):** `isConfigured()`, `isSignedIn()`, `getSession()`, `signUp(email, password)`, `signIn(email, password)`, `signOut()`, `syncProfile(localProfile)`, `logMatchAnalytics(payload)`, `mergeProfiles(localProfile, remoteProfile)` e `mergeStoryProgress(localStory, remoteStory)`. A sessão é salva em `localStorage['da_cloud_session_v1']` mantendo `da_profile_v1` intacto.
8. **PWA (`manifest.json` e `sw.js`):** atualize `name`, `short_name` e `CACHE_NAME` ao publicar sua variação no GitHub Pages.
