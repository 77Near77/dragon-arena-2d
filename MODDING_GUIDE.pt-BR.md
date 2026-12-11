<div align="center">

🌐 [English](MODDING_GUIDE.md) | **Português (BR)** • [← Voltar ao README (PT-BR)](README.pt-BR.md)

</div>

# 🛠️ Guia de Modding & Expansão — Dragon Arena 2D (`v16.1`)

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
  `dados.js` → `audio.js` → `render.js` → `efeitos.js` → `fisica.js` → `ia.js` → `combate.js` → controlador inline da UI.
- **Em [`dev-lab.html`](./dev-lab.html) (modo Headless 60Hz):**
  Define `window.DA_HEADLESS_LAB = true` e stubs (`render`, `resizeCanvas`, `updateCamera`) antes de carregar `dados.js` → `audio.js` → `efeitos.js` → `fisica.js` → `ia.js` → `combate.js` (**sem** `render.js`).

> **Dica:** nunca acesse `document` sem checar `typeof document !== "undefined"` dentro de funções de lógica/dados, para manter compatibilidade com o simulador headless e testes em Node.

### Constantes de Equilíbrio (`CONFIG` — `v16.1`)
Em [`dados.js`](./dados.js), o objeto `CONFIG` centraliza os parâmetros globais de ritmo e justiça de combate:
- `grabRangeBase` (`108`): alcance base em pixels do agarrão `[U]` (Namekuseijin aplica `1.35×` ≈ `146 px`).
- `grabStartup` (`0.11`): tempo em segundos (`110ms`) antes da captura efetiva do agarrão, permitindo que golpes leves `[J]` interrompam a troca.
- `comboBreakerKiCost` (`22`), `comboBreakerCooldown` (`4.5`), `comboBreakerMinHits` (`2`), `comboBreakerInvuln` (`0.35`): regras do **Escape de Combo** em `[L]` durante *hitstun*.
- `hitstopLightFinal` (`0.035`), `hitstopHeavy` (`0.065`), `hitstopUltimate` (`0.090`): congelamento breve de impacto no 4º hit de `[J]`, golpes pesados `[U]` / *Parry Perfeito* e Técnicas Supremas.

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

## Passo 4: Visual/Retrato em `render.js` e Validação no `dev-lab.html`

### 4.1. Como funciona o Visual Vetorial em [`render.js`](./render.js)
Mesmo sem editar `render.js`, todo personagem novo já recebe automaticamente:
- **Corpo e proporções** pela propriedade `silhueta` (`SILHOUETTE_METRICS`: `padrao`, `gordo`, `esbelto`, `pequeno`, `gigante`, `musculoso`, `oozaru`).
- **Paleta de traje, detalhes, cabelo e pele** vinda de `corPrimaria`, `corSecundaria`, `corCabelo`, `corPele`.
- **Avatar circular na tela de seleção** gerado automaticamente via `generateFighterAvatarDataURL(...)`.
- **Retrato dinâmico no HUD** desenhado em tempo real por `drawFighterPortrait(...)`, reagindo a dano, transformações e humor de combate.

Para criar traços exclusivos (capa, capacete, cicatriz, corte de cabelo inédito, auréola, etc.), abra [`render.js`](./render.js) e localize `drawFighterBody(...)` (por volta da linha `1518`):
1. Crie uma flag a partir de `estiloVisual` (que recebe `personagem.id`):
   ```js
   const isSolaris = estiloVisual === "solaris_prime";
   ```
2. Use `isSolaris` no desenho do tronco/armadura ou no bloco de cabelos/acessórios (por volta das linhas `3695–4550`, onde `raca.estiloCabelo` e `estiloVisual` são tratados). Como `generateFighterAvatarDataURL` e `drawFighterPortrait` também chamam `drawFighterBody`, o visual customizado aparece na **luta**, no **HUD** e no **card de seleção** de uma só vez.

### 4.2. Validar o Equilíbrio no [`dev-lab.html`](./dev-lab.html)
Antes de publicar seu personagem ou mod:
1. Abra [`dev-lab.html`](./dev-lab.html) diretamente no navegador (`file://`).
2. Teste primeiro no modo **3. Duelo 1v1 em Lote**:
   - Escolha seu novo lutador contra referências do elenco (ex.: `goku_fim`, `vegeta_z`, `super_buu`).
   - Defina **20** ou **50 lutas**, marque **Espelhamento de Lados (P1 ↔ P2)** e informe uma **Seed PRNG** (ex.: `v16-test`) para resultados reproduzíveis.
3. Depois rode **1. Benchmark Elenco Oficial** (ou filtre pela raça/classe) e exporte o `.csv`.
4. **Critérios saudáveis de balanceamento:**
   - Taxa de vitória geral entre **45% e 55%** em confrontos neutros.
   - Equilíbrio P1 vs P2 próximo de **50% / 50%** com espelhamento ligado.
   - Se estiver forte ou fraco demais, ajuste os multiplicadores em `PERFIL_PERSONAGEM` ou `TRANSFORMACOES_E_RECURSOS` e rode o mesmo seed novamente para comparar o impacto exato.

---

## 🌌 Convertendo a Engine para Outro Anime ou Universo Original

Como toda a mecânica (voo 360°, combos, *Parry*, *Beam Clash*, queda por altura, 2v2, Modo História e Torneios) é guiada por dados em [`dados.js`](./dados.js), você pode criar um **total conversion** sem reescrever o motor:

1. **Arenas ([`dados.js`](./dados.js) → `ARENAS`):** troque nomes e paletas (`skyStops`, `groundTop`, `farMountainColor`, `rockColor`) para cenários do seu universo.
2. **Raças & Classes (`RACAS`, `CLASSES`, `PESADOS_U`):** renomeie as raças para clãs, organizações ou estilos de luta (ex.: *Ninjas*, *Shinigamis*, *Caçadores*, *Mechas*).
3. **Elenco, Técnicas & Transformações (`PERSONAGENS`, `HABILIDADES`, `TRANSFORMACOES_E_RECURSOS`, `FUSOES`):** substitua os 86 lutadores e 143 habilidades pelos seus personagens, transformações e fusões.
4. **Campanha (`STORY_SAGAS`):** crie suas próprias sagas, episódios, falas pré-luta e regras especiais.
5. **Áudio Customizado ([`audio.js`](./audio.js)):** além do sintetizador Web Audio nativo, você pode definir `window.DA_CUSTOM_AUDIO = { beam_fire: "sfx/meu_golpe.mp3", transform: "sfx/minha_transf.ogg" }` (qualquer chave não mapeada continua usando o som procedural como fallback).
6. **PWA (`manifest.json` e `sw.js`):** atualize `name`, `short_name` e `CACHE_NAME` ao publicar sua variação no GitHub Pages.
