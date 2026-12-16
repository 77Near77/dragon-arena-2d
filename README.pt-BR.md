<div align="center">

🌐 [English](README.md) | **Português (BR)**

# 🐉 Dragon Arena 2D — `v17.2`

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

- **Sincronização Opcional na Nuvem Supabase & Telemetria Anonimizada (`v17.2`):**
  - **Modo Visitante 100% Preservado:** funciona imediatamente offline e em `file://` sem login nem erros no console quando `DA_CLOUD_CONFIG` estiver vazio.
  - **Sincronização `PC ↔ Celular` (`nuvem.js`):** conta opcional por e-mail/senha dentro do Perfil usando `fetch()` nativo (sem SDK pesado) para mesclar de forma segura `da_profile_v1` (selos Brotato, desbloqueios "E Se...?", recordes e Modo História) com `public.player_profiles`, além de telemetria pós-luta anonimizada em `public.match_analytics` (`supabase/schema.sql`).
- **Multiplayer Online Peer-to-Peer (`v17.0` — `1v1 Online` & `2v2 Co-op Online`):**
  - **Lobby Visual Online (`#onlineLobbyModal`):** crie ou entre em salas WebRTC ([`rede.js`](./rede.js) + PeerJS `1.5.4`) com código de 5 letras ou link de convite automático `?room=XXXXX`, jogável direto no GitHub Pages sem servidor dedicado.
  - **Seleção Simultânea, Regras & Revanche Online:** ping em tempo real (`ms`), filtros de saga e prévia de lutadores sincronizados ao vivo (`lobby_sync`), regras configuráveis pelo Host (Arena, `1–5` Barras de HP, Timer Dinâmico, Drops e Dificuldade CPU no `2v2 Co-op`), botão **"✅ Estou Pronto!"**, **Revanche Online** (`rematch_request`) e **Voltar ao Lobby Online** sem desconectar o PeerJS.
- **Direção de Arte Anime 2.5D, Cenários Históricos da Campanha & Sprite Sheets (`v16.5`):**
  - **Upgrade Visual Anime 2.5D:** inclinação dinâmica por velocidade e ataque (`computeFighterLeanAngle`), *cel-shading* em 2 tons nos lutadores e arenas em parallax, expressões faciais reativas (`focused`, `effort`, `intense`, `pain`) e auras em múltiplas camadas.
  - **7 Cenários Históricos Fiéis no Modo História (`STORY_SCENES`):** fundos, solos e trilhas dedicados para *Torre de Karin* (`torre_karin`), *Torre Músculo Nevada* (`torre_musculo`), *Órbita do Planeta Vegeta* (`orbita_vegeta`), *Árvore Sagrada* (`arvore_sagrada`), *Planeta Novo Vegeta* (`novo_vegeta`), *Dimensão das Esferas de Cristal* (`dimensao_janemba`) e *Arena Celestial do Outro Mundo* (`arena_outro_mundo`).
  - **Suporte Opcional a Sprite Sheets (`window.DA_CUSTOM_SPRITES` / PixelLab):** substitua qualquer lutador por folhas de sprites mapeadas por estado de combate, com *fallback* automático para o motor vetorial 2.5D quando ausente.
- **Ferramentas de Engenharia no [`dev-lab.html`](./dev-lab.html) (`v16.5`):**
  - **Visual Hitbox Inspector & Frame Stepper (`1/60s`):** aba dedicada (`4. 🔬 Inspetor Visual, Frame Stepper & Raio-X da IA`) com renderização ao vivo de *hurtboxes*, *hitboxes* ativas, alcance do agarrão `[U]` e ponto fraco dorsal de Colossos, além de pausa e avanço quadro a quadro (`DA.stepDebugFrame()`).
  - **AI Brain X-Ray (`aiDebug`):** painel em tempo real exibindo estado da IA, `reactionDelayMs`, distância, Ki %, Guarda %, ação, motivo e histórico das últimas 20 decisões (`recentLog`).
- **Trilha Sonora Ambiente (BGM por Menu e Arena), Locutor de Torneio & Narrador de Sagas (`v16.4`):**
  - **Motor BGM com Crossfade (`BGM_TRACKS`):** reprodução contínua com transição suave (`0.6s`) entre o Menu Principal e todas as 8 arenas (`assets/audio/bgm/`), com fallback ambiente procedural opcional ou silêncio limpo quando os arquivos `.mp3`/`.ogg` não estiverem presentes.
  - **Locutor de Arena & Narrador Bilíngue (`VOICE_CLIPS` — Pronto para Suno & ElevenLabs):** chamadas de combate (`fight`, `ko`, `beam_clash`, `power_clash`, `combo_breaker`, `shenron`, `victory`) e introduções das Sagas no Modo História em `PT-BR` e `EN` (`assets/audio/voice/`), com *ducking* automático (~35% na BGM durante a fala), anti-spam e silenciamento automático em velocidade `2x`/`4x` do Modo Espectador.
  - **Mixer de 3 Volumes Independentes (`da_audio_v1`):** sliders separados para **Música (BGM)**, **Vozes & Narrador** e **Efeitos Sonoros (SFX)**, seletor de Narrador no Modo História e botões de pré-escuta no Menu Principal (`🔊 Áudio & Música`) e na tela de Pausa.
- **Perfil Único de Carreira (`PC ↔ Celular`), Selos Estilo Brotato & Elenco Desbloqueável "E Se...?" (`v16.3b`):**
  - **Perfil Unificado (`da_profile_v1`):** histórico consolidado, % de vitórias, maior sequência, lutador favorito/mais letal, arena/modo favorito, arquétipo de estilo, recordes históricos e transferência entre dispositivos por código compacto **`DA-PROFILE-...`** ou arquivo `.json`.
  - **Selos de Dificuldade (Estilo Brotato):** bordas `bronze` (Fácil), `prata` (Médio), `ouro` (Difícil) e `rubi` (Difícil sem perder barra de HP) exibidas nos cards da Seleção e no Perfil (sem poluir o canvas de combate).
  - **Aba "🏆 Torneios Tenkaichi Budokai" (9ª Aba do Modo História):** 8 finais clássicas com escolha livre de lado (**Jogar como A** ou **Jogar como B**), diálogos por lado e conclusão individual (`ladoA` / `ladoB`).
  - **6 Lutadores Bônus "✨ E Se...? (Fanbase / Não-Canônico)":** *Zaiko / Xicor*, *Majin Broly*, *Goku Black Rosé Kaioken*, *Gohan SSJ4 (What-If)*, *Vegeta Ultra Ego* e *Raditz Super Saiyajin* (desbloqueáveis no Difícil ou via Modo Livre no Perfil).
- **Idioma Dentro do Jogo (`🇧🇷 PT-BR` ↔ `🇺🇸 EN`) & Enciclopédia Interna ("Compêndio Dragon Arena" — `v16.3a`):**
  - Seletor rápido de idioma no Menu Principal e na Tela de Pausa (persistido em `localStorage`), traduzindo menus, Regras da Luta, raças, classes, avisos da arena, Smart Hints, Card da Vitória e Modo História.
  - **Compêndio Dragon Arena:** enciclopédia pesquisável com 4 abas (**13 Raças**, **5 Classes**, **Golpes & Mecânicas** e **Catálogo dos 86 Lutadores**), acessível a qualquer momento no Menu Principal e durante a Pausa.
- **Barras de Vida Múltiplas (`1–5 Barras`) + Timer Dinâmico (`v16.2`):**
  - Escolha de `1` a `5` barras de HP na gaveta **"⚙️ Regras da Luta"** com ajuste automático do timer (`60 + (hpBars - 1) × 30` segundos, ou `Infinito` manual) e proteção de seleção limpa com filtros por Saga.
- **Disputa de Força (`[U]` vs `[U]` em `1.2s`), Choques & Perseguições (`v16.2`):**
  - **Power Clash (`[U]` vs `[U]`):** esmague `[J]`/`[K]`/`[U]` para arremessar o oponente ao solo com cratera temporária.
  - **Troca de Socos Simultâneos (`Melee Clash`)**, **Dragon Pursuit (`10 Ki`)**, **Z-Vanish Wars** (até 2 contra-teleportes seguidos) e **Ki Deflect** (devolve esferas de Ki em `2×` velocidade e `+25%` dano).
- **Treino Prático em 6 Categorias, Placar de Revanche & Card da Vitória (`v16.2`):**
  - Menu principal organizado em 4 pilares + barra utilitária, **Treino Prático** guiado por objetivos em 6 temas simples (com dicas contextuais inteligentes na 1ª luta), **Placar de Revanche Persistente** na sessão e geração de **Card da Vitória (`800×450` PNG)** compartilhável.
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

## 🗺️ Roadmap Público & Marcos Concluídos

### ✅ Marcos Concluídos
- [x] **`v15.0 – v15.5b`:** Elenco completo com 86 lutadores em 13 raças, Saga Filmes & Especiais, layouts compactos 60%/TKL e controles Multi-Touch PWA.
- [x] **`v16.0`:** Lançamento open-source (`MIT`), documentação bilíngue e guia de modding.
- [x] **`v16.1`:** Escape de Combo `[L]`, alcance `[U]` calibrado (`108 px` / `110ms` startup), *hitstop* e fichas descritivas.
- [x] **`v16.2` — Remodelação UI/UX Mobile & Desktop, Barras de Vida Múltiplas & Choques:** Menu em 4 pilares, gaveta **"⚙️ Regras da Luta"**, Barras de Vida Múltiplas (`1–5`) + Timer Dinâmico, Disputa de Força (`[U]` vs `[U]`), Modo História rolável no celular, Treino Prático em 6 categorias, Placar de Revanche Persistente e Card da Vitória (`PNG`).
- [x] **`v16.3a` — Sistema de Idioma (`PT-BR` / `EN`) & Enciclopédia Interna ("Compêndio Dragon Arena"):** Seletor bilíngue completo via `window.DA.t()`/`IDIOMAS` no Menu e na Pausa, avisos de combate traduzidos e modal `#compendiumModal` pesquisável em 4 abas (*13 Raças*, *5 Classes*, *Golpes & Mecânicas* e *Catálogo de Lutadores*).
- [x] **`v16.3b` — Perfil Único de Carreira (`PC ↔ Celular`), Selos Estilo Brotato, Finais Tenkaichi & Elenco "E Se...?":** Gerenciador `da_profile_v1` com código compacto `DA-PROFILE-...`, selos `bronze`/`prata`/`ouro`/`rubi`, 9ª aba de história com escolha de lado (`ladoA`/`ladoB`), 6 lutadores bônus `whatIf: true` e Auditor QA em [`dev-lab.html`](./dev-lab.html).
- [x] **`v16.4` — Trilha Sonora Ambiente (BGM), Locutor de Torneio, Narrador de Sagas & 3 Sliders de Volume:** Catálogos `BGM_TRACKS` e `VOICE_CLIPS` em [`dados.js`](./dados.js), motor de crossfade `0.6s` e *ducking* (~35%) em [`audio.js`](./audio.js), chamadas bilíngues (`PT-BR`/`EN`) no combate e Modo História, silenciamento automático em `2x`/`4x`, persistência `da_audio_v1` e hooks `window.DA_CUSTOM_AUDIO` / `window.DA_CUSTOM_VOICE`.
- [x] **`v16.5` — Direção de Arte Anime 2.5D, 7 Cenários Históricos (`STORY_SCENES`), Sprite Sheets & Inspetores no Dev Lab:** Inclinação dinâmica, *cel-shading* em 2 tons, expressões faciais reativas e auras em camadas em [`render.js`](./render.js); 7 cenários históricos vinculados por `sceneId` em `STORY_SAGAS`; suporte opcional a `window.DA_CUSTOM_SPRITES` (PixelLab) com fallback vetorial; e **Inspetor Visual de Hitboxes, Frame Stepper (`1/60s`) & Raio-X da IA** (`window.DA.debugOverlay` + `window.DA.stepDebugFrame()`) em [`dev-lab.html`](./dev-lab.html).
- [x] **`v17.0` — Multiplayer Online (`1v1 Online` & `2v2 Co-op Online`), Link de Convite (`?room=XXXXX`), Revanche Online & Zero 404:** Motor P2P WebRTC em [`rede.js`](./rede.js) com snapshots de 30Hz e *latching* de inputs; Lobby Visual responsivo (`#onlineLobbyModal`) com código de 5 letras, entrada automática via `?room=XXXXX`, ping ao vivo, Revanche Online, retorno ao lobby sem desconexão, favicon SVG inline e carregamento opt-in de áudios externos (`DA_CUSTOM_AUDIO.enabled` / `DA_CUSTOM_VOICE.enabled`) para console 100% limpo.
- [x] **`v17.2` — Nuvem Opcional Supabase (`PC ↔ Celular`) & Telemetria Anonimizada de Partidas:** Integração via `fetch()` nativo em [`nuvem.js`](./nuvem.js) + [`supabase/schema.sql`](./supabase/schema.sql) com políticas RLS, merge seguro de perfil (`da_profile_v1`) e Modo História, painel opcional no `#profileModal`, telemetria anônima pós-luta (`match_analytics`) e Modo Visitante silencioso quando offline ou sem chaves.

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
| [`dados.js`](./dados.js) | Catálogo completo (`RACAS`, `CLASSES`, `ARENAS`, `HABILIDADES`, `PERSONAGENS`, `PESADOS_U`, `PERFIL_PERSONAGEM`, `TRANSFORMACOES_E_RECURSOS`, `FUSOES`, `STORY_SAGAS`, `STORY_SCENES`), `CONFIG`, `gameState`, controles, save e helpers base. |
| [`audio.js`](./audio.js) | Mixer de 3 canais (`da_audio_v1`: BGM com crossfade `0.6s`, Locutor/Narrador bilíngue com *ducking*, e sintetizador Web Audio SFX) + hooks `window.DA_CUSTOM_AUDIO` / `window.DA_CUSTOM_VOICE` com fallback automático silencioso. |
| [`render.js`](./render.js) | Renderização Anime 2.5D Cel-Shaded no `<canvas>`: 8 arenas, 7 cenários históricos (`STORY_SCENES`), inclinação dinâmica, expressões faciais, auras em camadas, suporte a `DA_CUSTOM_SPRITES` e overlay de hitboxes. |
| [`efeitos.js`](./efeitos.js) | Câmera dinâmica com zoom/shake, partículas prismáticas/Hakai, ondas de choque, crateras, detritos, afterimages, textos flutuantes e banners. |
| [`fisica.js`](./fisica.js) | Voo livre 360°, colisão com paredes/teto/chão, arremesso por altura, Recuperação Aérea, impacto no solo e física de quique das Esferas do Dragão. |
| [`ia.js`](./ia.js) | Máquina de decisão da CPU (3 níveis de dificuldade), humores raciais de combate, uso de `[O]`, leitura de clones *Zanzoken*, troca de alvo 2v2, fusões e telemetria `aiDebug`. |
| [`rede.js`](./rede.js) | Rede Peer-to-Peer WebRTC (PeerJS `1.5.4`): salas de 5 letras, sincronização de lobby, ping ao vivo, inputs do Convidado e snapshots de 30Hz com SFX. |
| [`nuvem.js`](./nuvem.js) & [`supabase/schema.sql`](./supabase/schema.sql) | Cliente REST/Auth opcional do Supabase via `fetch()` nativo (`window.DA.cloud`: login, merge de perfil `PC ↔ Celular` e telemetria anônima) + schema SQL com RLS. |
| [`combate.js`](./combate.js) | Loop principal (`requestAnimationFrame`), `stepDebugFrame()`, hitbox/hurtbox, combos, *Parry*/Deflect, *Beam Clash*, sistema 2v2/Fusões, Torneios 2.0, Corrida pelas Esferas 2.0 e ponte Multi-Touch. |
| [`index.html`](./index.html) | Shell principal do jogo: CSS, menus, seleção de elenco, modais de História/Torneio/Controles/Áudio e HUD Multi-Touch. |
| [`dev-lab.html`](./dev-lab.html) | **Dev Balance & Inspection Lab:** simulador headless 60Hz (`Mulberry32`), Benchmark do elenco, Matriz 13×5, Duelo 1v1, Auditor QA, exportação CSV, **Inspetor Visual de Hitboxes, Frame Stepper & Raio-X da IA**. |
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

**Dragon Arena 2D (`v17.2`)** is a free, open-source 2D 360°-flight arena fighter built with **HTML5 Canvas** and **zero-dependency Vanilla JavaScript**, inspired by *Dragon Ball Z: Budokai Tenkaichi 3* and *Dragon Ball: Sparking! ZERO*.

- **Play Anywhere (Local, PWA, Online P2P & Optional Cloud Sync):** Open [`index.html`](./index.html) directly via `file://` with zero build steps, host on **GitHub Pages**, install as an **offline-capable PWA** (`manifest.json` + `sw.js`), battle friends online in **1v1 Online / 2v2 Co-op Online** via 5-letter room codes and `?room=XXXXX` invite links ([`rede.js`](./rede.js)), and optionally sync profiles across devices via Supabase ([`nuvem.js`](./nuvem.js)).
- **Core Content:** **86 fighters** across **13 races**, **5 balanced classes**, **143 skills**, **8 arenas**, **branched transformations** (hold `O` + `J/K/U/L`), real-time **2v2** with `[Q]` target lock, **6 Metamoru/Potara mid-match fusions**, **Dragon Ball Rush 2.0** (Bulma's Radar, decoys, 3 Era Rules & 3 Wishes), **Story Mode** (8 Sagas / 45 Episodes), and **5 Tournament 2.0 formats** (8/16/32 entrants).
- **Inputs:** Solo & Compact 60%/TKL/Numpad keyboard presets with full P1/P2 remapping, Gamepad API, and customizable Multi-Touch mobile controls.
- **Modular Engine & Modding:** Uses classic IIFE scripts over `window.DA` (preserving `file://` + GitHub Pages compatibility) plus a headless 60Hz balance simulator in [`dev-lab.html`](./dev-lab.html). Forks and total conversions to other anime or original universes are encouraged — see [`MODDING_GUIDE.md`](./MODDING_GUIDE.md) and [`LICENSE`](./LICENSE) (MIT).
