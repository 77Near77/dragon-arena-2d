<div align="center">

🌐 [English](README.md) | **Português (BR)**

# 🐉 Dragon Arena 2D — `v16.1`

**Arena Fighter 2D de voo livre 360° em HTML5 Canvas e JavaScript puro — Open Source, Zero Dependências, Offline (`file://`) & PWA Ready.**

[![HTML5 Canvas](https://img.shields.io/badge/Engine-HTML5%20Canvas%202D-e34f26?style=for-the-badge&logo=html5&logoColor=white)](#arquitetura-modular-windowda--como-criar-variações)
[![Vanilla JS](https://img.shields.io/badge/Vanilla%20JS-Zero%20Dependencies-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)](#arquitetura-modular-windowda--como-criar-variações)
[![Offline / PWA Ready](https://img.shields.io/badge/Offline%20%2F%20PWA-Ready-0ea5e9?style=for-the-badge&logo=pwa&logoColor=white)](#como-jogar-online--offline)
[![86 Fighters](https://img.shields.io/badge/Roster-86%20Fighters%20%E2%80%A2%2013%20Races-f97316?style=for-the-badge)](#destaques-das-mecânicas)
[![MIT License](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)](./LICENSE)

*Fangame gratuito e open-source inspirado em **Dragon Ball Z: Budokai Tenkaichi 3** e **Dragon Ball: Sparking! ZERO**, projetado também como template/engine modular 2D para estudo, balanceamento e criação de novos jogos.*

[🚀 Como Jogar](#-como-jogar-online--offline) • [🎮 Controles](#-controles) • [⚡ Mecânicas](#-destaques-das-mecânicas) • [🧩 Arquitetura & Modding](#-arquitetura-modular-windowda--como-criar-variações) • [🌐 English Summary](#-english-summary)

</div>

---

## 🌟 Visão Geral

**Dragon Arena 2D** coloca combates aéreos em alta velocidade dentro de arenas de `2400×1400` com física de voo 360°, queda por altura com recuperação aérea, disputa de poderes (*Beam Clash*), deflexão de projéteis, *Parry Perfeito* (150ms), transformações em tempo real, fusões em combate e áudio procedural via Web Audio API — tudo rodando diretamente no navegador sem nenhuma biblioteca externa, bundler ou servidor obrigatório.

---

## 🚀 Como Jogar (Online & Offline)

### 1. Direto no Navegador (GitHub Pages)
Se o repositório estiver publicado no GitHub Pages:
1. Acesse a URL publicada (ex.: `https://<seu-usuario>.github.io/dragon-arena-2d/`).
2. Jogue imediatamente em desktop, notebook ou celular — todo o progresso do Modo História e os remapeamentos de controles são salvos localmente via `localStorage`.

### 2. Instalar como App no Celular (PWA)
Quando servido via HTTPS (como no GitHub Pages), o jogo registra automaticamente o [`manifest.json`](./manifest.json) e o Service Worker ([`sw.js`](./sw.js)):
- **Android (Chrome / Edge):** toque no menu `⋮` → **"Instalar aplicativo"** ou **"Adicionar à tela inicial"**.
- **iOS (Safari):** toque em **Compartilhar** → **"Adicionar à Tela de Início"**.
- O app abre em modo **tela cheia** e **paisagem**, com HUD Multi-Touch adaptativo e suporte a execução offline após o primeiro carregamento.

### 3. Offline Local (`file://`) — Sem Servidor e Sem Build
1. Baixe o ZIP do repositório (ou faça `git clone`).
2. Dê um duplo clique em [`index.html`](./index.html) para abrir diretamente no navegador (`file://`).
3. Para testar balanceamento e simular centenas de lutas em 60Hz, abra [`dev-lab.html`](./dev-lab.html) diretamente no navegador.

---

## 🎮 Controles

O jogo possui **3 predefinições de teclado** (`SOLO_CLASSICO`, `COMPACTO_TKL` e `NUMPAD_100`) com **remapeamento livre para P1 e P2**, suporte nativo à **Gamepad API** e **HUD Multi-Touch** completo para dispositivos móveis.

| Ação | Teclado Solo (`SOLO_CLASSICO`) | Compacto 60%/TKL — P1 (`COMPACTO_TKL`) | Compacto 60%/TKL — P2 (`COMPACTO_TKL`) | Gamepad API | Multi-Touch Mobile |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Voo 360°** | `W` `A` `S` `D` | `W` `A` `S` `D` | `↑` `↓` `←` `→` | Analógico / D-Pad | Joystick Virtual 360° |
| **Combo Corpo a Corpo** | `J` | `F` | `J` | `X` | Botão `J` (COMBO) |
| **Secundário / Ki / Elástico / Death Beam** | `K` | `G` | `K` | `Y` | Botão `K` (KI) |
| **Pesado / Agarrão (108 px • Namek 1.35× • 110ms startup)** | `U` | `H` | `U` | `B` | Botão `U` (PESADO) |
| **Especial (Toque) / Ultimate (Segurar)** | `I` | `R` | `I` | `A` | Botão `I` (ESP/ULT) |
| **Transformação / Recurso / Ramificada (Segurar + J/K/U/L)** | `O` | `T` | `O` | `RT` | Botão `O` (TRANSF) |
| **Teleporte / Escape de Combo (22 Ki, CD 4.5s) / Dragon Dash (Segurar)** | `L` | `Y` | `L` | `RB` | Botão `L` (DASH) |
| **Carregar Ki** | `Espaço` | `C` | `Espaço` | `LT` | Botão `KI` (CARGA) |
| **Defesa / Parry Perfeito (150ms)** | `L-Shift` | `V` | `R-Shift` | `LB` | Botão `DEF` (PARRY) |
| **Trocar Alvo (2v2) / Menu de Fusão** | `Q` | `Q` | `P` | `Select` | Botão `Q` (ALVO) |

> **Atalhos úteis durante a partida:** `H` ou `F1` oculta/exibe o painel de controles • `M` alterna o áudio mudo • `Tab` alterna a velocidade da simulação (`1x` / `2x` / `4x`) • `Esc` pausa a luta.
> **Mobile / Touch:** configure o modo (`AUTO` / `ON` / `OFF`), lado dominante (`DESTRO` / `CANHOTO`), escala (`85%` / `100%` / `115%`) e opacidade (`35%`–`85%`) pelo botão de configurações.

---

## ⚡ Destaques das Mecânicas

- **Escape de Combo (`[L]` durante combo inimigo) & Combate Calibrado (`v16.1`):**
  - Ao receber 2+ hits corpo a corpo consecutivos em *hitstun*, pressionar `[L]` dispara o **Escape de Combo** (`22 Ki`, cooldown de `4.5s`, `0.35s` de invulnerabilidade), afastando o atacante sem causar dano.
  - Agarrão `[U]` calibrado para **`108 px`** (`1.35×` em Namekuseijin) com **`110ms` de startup** interrompível por golpes leves `[J]`, *hitstop* diferenciado (`35ms` no 4º hit, `65ms` em `[U]`/Parry e `90ms` na Suprema), sinais visuais limpos no corpo (Guarda Frágil `< 30% DEF` âmbar/vermelha pulsante e lampejo azul/dourado ao cruzar `50`/`80 Ki`), curva em escada no Modo História e **Ficha Descritiva** na Seleção (exibindo Raça/Passiva, Classe/Bônus e técnicas `[I]`/`[Seg. I]`/`[O]`).
- **86 Lutadores em 13 Raças & 8 Arenas:**
  - **Raças:** `Saiyajin`, `Majin`, `Namekuseijin`, `Androide`, `Icejin / Clã do Freeza`, `Humano`, `Demônio`, `Shin-jin / Kais`, `Deuses da Destruição`, `Anjos`, `Tsufurujin`, `Mutante Galáctico` e `Dragão Maligno`.
  - **143 Habilidades** divididas em 6 tipos (`feixe`, `perfurante`, `rajada_rapida`, `cortante`, `esfera`, `explosao_area`) e **8 Arenas** jogáveis (`Tenkaichi Budokai`, `Namekusei`, `Vale Rochoso`, `Sala do Tempo`, `Namekusei em Chamas`, `Arena dos Jogos de Cell`, `Planeta Supremo`, `Arena do Torneio do Poder`).
- **5 Classes Calibradas:**
  - `Duelista` (alta velocidade e teleporte mais barato), `Guerreiro` (equilibrado e cancelamento agressivo), `Mago de Ki` (dano de energia e vantagem no *Beam Clash*), `Juggernaut` (HP/Defesa altos, golpes pesados e impacto no solo) e `Tático` (regen de guarda acelerada e janela pós-Parry).
- **Transformações Ramificadas & Recursos (`[O]`):**
  - Personagens com ramos (como `Vegeta Z`, `Super Buu`, `Goku Super` e `Vegeta Super`) permitem **segurar `[O]` e escolher com `J`/`K`/`U`/`L`** em voo livre para trocar de forma, realizar absorções ou reverter à base, além de transformações lineares (`Kaioken`, `Oozaru`, `SSJ1`–`SSJ4`, `Instinto Superior`, `Gohan Beast`) e recursos táticos únicos.
- **2v2 Simultâneo Real com Lock-On (`[Q]`):**
  - Até 4 lutadores simultâneos na arena (Solo + Parceiro IA, Co-op Local `P1+P2` ou `CPU vs CPU`), com troca rápida de alvo em `[Q]`, indicadores offscreen e assistência de dupla.
- **Fusões Metamoru & Potara em Combate:**
  - **6 Fusões executáveis durante a luta 2v2:** `Gogeta (Z)`, `Vegito (Z)`, `Gogeta (Super)`, `Vegito (Super)`, `Zamasu Fundido` e `Gogeta SSJ4`, com sequência cinemática de aproximação e regras próprias de duração.
- **Corrida pelas Esferas 2.0:**
  - **Radar da Bulma** integrado ao HUD, caixas e rochas destrutíveis com **iscas falsas**, 3 Regras de Era (`Padrão / Namekusei`, `Clássico — Roubo Rápido` e `GT — Corrompido`), modo **Vitória Instantânea** ou **3 Desejos Contínuos** com invocação do dragão (*Vida Eterna / Ressurreição*, *Poder Ilimitado* e *Golpe do Dragão*).
- **Modo História (8 Sagas / 45 Episódios):**
  - Campanha completa cobrindo `Dragon Ball Clássico` (5), `Saga Saiyajin` (4), `Planeta Namekusei & Freeza` (6), `Androides & Jogos de Cell` (4), `Saga Majin Buu` (7), `Dragon Ball Super` (5), `Dragon Ball GT` (4) e `Filmes & Especiais` (10), com diálogos, regras especiais e backup de save em JSON.
- **5 Formatos de Torneios 2.0 (`8`, `16` ou `32` participantes):**
  - `Tenkaichi Clássico`, `Jogos de Cell` (como Desafiante ou Campeão da Arena), `Torneio das Esferas`, `Torneio do Poder (2v2)` e `Torneio do Outro Mundo (Grupos + Mata-Mata)`, com chave visual, estatísticas por luta e ranking MVP.

---

## 📖 Documentação Aberta de Game Design (GDD & Estudo de Balanceamento)

Para ajudar outros desenvolvedores independentes, estudantes e modders a entenderem como o **Dragon Arena 2D** foi projetado e equilibrado do zero, o **Game Design Document (GDD)** completo está aberto para consulta:

- 🧠 **[Caderno Interativo do GDD (NotebookLM)](https://notebook.google.com/notebook/0d5e9e3a-90aa-443d-be17-917de7d1c7e5)** — Explore as fórmulas de combate, a matriz de 13 raças × 5 classes, ergonomia mobile PWA e o relatório de balanceamento de `20.400` partidas (`v13.0 → v13.1`).
- 🛠️ **[Guia de Modding & Conversão Total](MODDING_GUIDE.pt-BR.md)** — Manual técnico passo a passo para expandir o motor `window.DA`.

---
## 🧩 Arquitetura Modular (`window.DA`) & Como Criar Variações

Para funcionar tanto em **`file://`** (sem bloqueios de CORS de ES Modules) quanto em **GitHub Pages / PWA**, todo o motor usa scripts clássicos IIFE conectados por um único namespace compartilhado: `window.DA`.

| Arquivo | Papel na Engine |
| :--- | :--- |
| [`dados.js`](./dados.js) | Catálogo completo (`RACAS`, `CLASSES`, `ARENAS`, `HABILIDADES`, `PERSONAGENS`, `PESADOS_U`, `PERFIL_PERSONAGEM`, `TRANSFORMACOES_E_RECURSOS`, `FUSOES`, `STORY_SAGAS`), `CONFIG`, `gameState`, controles, save e helpers base. |
| [`audio.js`](./audio.js) | Sintetizador procedural Web Audio API (SFX de golpes, feixes, teleporte, transformações, Oozaru, Shenlong) + suporte a áudio customizado (`window.DA_CUSTOM_AUDIO`) com fallback automático. |
| [`render.js`](./render.js) | Renderização 2D Cel-Shaded no `<canvas>`: 8 arenas, silhuetas e cabelos vetoriais, avatares/retratos dinâmicos, auras, feixes, Beam Clash, Radar do Dragão e HUD. |
| [`efeitos.js`](./efeitos.js) | Câmera dinâmica com zoom/shake, partículas prismáticas/Hakai, ondas de choque, crateras, detritos, afterimages, textos flutuantes e banners. |
| [`fisica.js`](./fisica.js) | Voo livre 360°, colisão com paredes/teto/chão, arremesso por altura, Recuperação Aérea, impacto no solo e física de quique das Esferas do Dragão. |
| [`ia.js`](./ia.js) | Máquina de decisão da CPU (3 níveis de dificuldade), humores raciais de combate, uso de `[O]`, leitura de clones *Zanzoken*, troca de alvo 2v2 e decisão de fusões. |
| [`combate.js`](./combate.js) | Loop principal (`requestAnimationFrame`), hitbox/hurtbox, combos, *Parry*/Deflect, *Beam Clash*, sistema 2v2/Fusões, Torneios 2.0, Corrida pelas Esferas 2.0 e ponte Multi-Touch. |
| [`index.html`](./index.html) | Shell principal do jogo: CSS, menus, seleção de elenco, modais de História/Torneio/Controles/Áudio e HUD Multi-Touch. |
| [`dev-lab.html`](./dev-lab.html) | **Dev Balance Lab (Headless 60Hz):** simula lutas sem `render.js` com seed determinística (`Mulberry32`), Benchmark dos 86 lutadores, Matriz 13×5, Duelo 1v1 em lote e exportação CSV. |
| [`manifest.json`](./manifest.json) & [`sw.js`](./sw.js) | Manifesto PWA e Service Worker com cache offline para execução instalável via HTTP/HTTPS. |

### Quer criar seu próprio mod ou jogo derivado?
A arquitetura foi pensada para ser facilmente adaptada — seja adicionando novos personagens, novas raças e técnicas, ou convertendo a engine inteira para **outro anime** ou **universo original**:

👉 **Leia o guia prático passo a passo em [`MODDING_GUIDE.pt-BR.md`](./MODDING_GUIDE.pt-BR.md)**.

---

## ⚖️ Aviso Legal (Disclaimer)

Este é um projeto **fangame gratuito, educacional e sem fins lucrativos**, desenvolvido de fã para fã e distribuído sob licença **MIT** para estudo e criação de derivados open-source.

*Dragon Ball*, *Dragon Ball Z*, *Dragon Ball Super*, *Dragon Ball GT* e todos os respectivos personagens, nomes, técnicas e elementos relacionados são marcas registradas e propriedade intelectual de **Akira Toriyama / Bird Studio / Shueisha / Toei Animation**. Nenhuma afiliação oficial é reivindicada.

---

## 🌐 English Summary

**Dragon Arena 2D (`v16.1`)** is a free, open-source 2D 360°-flight arena fighter built with **HTML5 Canvas** and **zero-dependency Vanilla JavaScript**, inspired by *Dragon Ball Z: Budokai Tenkaichi 3* and *Dragon Ball: Sparking! ZERO*.

- **Play Anywhere:** Open [`index.html`](./index.html) directly via `file://` with zero build steps, host on **GitHub Pages**, or install as an **offline-capable PWA** (`manifest.json` + `sw.js`).
- **Core Content:** **86 fighters** across **13 races**, **5 balanced classes**, **143 skills**, **8 arenas**, **branched transformations** (hold `O` + `J/K/U/L`), real-time **2v2** with `[Q]` target lock, **6 Metamoru/Potara mid-match fusions**, **Dragon Ball Rush 2.0** (Bulma's Radar, decoys, 3 Era Rules & 3 Wishes), **Story Mode** (8 Sagas / 45 Episodes), and **5 Tournament 2.0 formats** (8/16/32 entrants).
- **Inputs:** Solo & Compact 60%/TKL/Numpad keyboard presets with full P1/P2 remapping, Gamepad API, and customizable Multi-Touch mobile controls.
- **Modular Engine & Modding:** Uses classic IIFE scripts over `window.DA` (preserving `file://` + GitHub Pages compatibility) plus a headless 60Hz balance simulator in [`dev-lab.html`](./dev-lab.html). Forks and total conversions to other anime or original universes are encouraged — see [`MODDING_GUIDE.md`](./MODDING_GUIDE.md) and [`LICENSE`](./LICENSE) (MIT).
