(() => {
    "use strict";

    const DA = (window.DA = window.DA || {});

    // ==========================================
    // 1. CONFIGURAÇÕES E CONSTANTES
    // ==========================================
    const ESTADOS = Object.freeze({
        LIVRE: "LIVRE",
        CARREGANDO_KI: "CARREGANDO_KI",
        DEFENDENDO: "DEFENDENDO",
        DASH: "DASH",
        TELEPORTE: "TELEPORTE",
        ATACANDO_J: "ATACANDO_J",
        ATACANDO_K_ELASTICO: "ATACANDO_K_ELASTICO",
        ATACANDO_U_CARGA: "ATACANDO_U_CARGA",
        ATACANDO_U_GIRO: "ATACANDO_U_GIRO",
        AGARRANDO: "AGARRANDO",
        AGARRADO: "AGARRADO",
        PREPARANDO_I: "PREPARANDO_I",
        DISPARANDO_BEAM: "DISPARANDO_BEAM",
        CARREGANDO_GENKI: "CARREGANDO_GENKI",
        LANCANDO_GENKI: "LANCANDO_GENKI",
        CAINDO_ARREMESSO: "CAINDO_ARREMESSO",
        BEAM_CLASH: "BEAM_CLASH",
        HITSTUN: "HITSTUN",
        KNOCKBACK: "KNOCKBACK",
        ATORDOADO: "ATORDOADO",
        KO: "KO"
    });

    const ESTADO_LABEL = {
        LIVRE: "LIVRE",
        CARREGANDO_KI: "CARREGANDO KI",
        DEFENDENDO: "DEFENDENDO",
        DASH: "DRAGON DASH",
        TELEPORTE: "TELEPORTE",
        ATACANDO_J: "COMBO J",
        ATACANDO_K_ELASTICO: "SOCO ELÁSTICO",
        ATACANDO_U_CARGA: "CARREGANDO U",
        ATACANDO_U_GIRO: "GIRATÓRIO",
        AGARRANDO: "AGARRANDO",
        AGARRADO: "AGARRADO",
        PREPARANDO_I: "PREPARANDO I",
        DISPARANDO_BEAM: "KAMEHAMEHA!",
        CARREGANDO_GENKI: "GENKI DAMA...",
        LANCANDO_GENKI: "GENKI DAMA!",
        CAINDO_ARREMESSO: "EM QUEDA",
        BEAM_CLASH: "DISPUTA DE PODER",
        HITSTUN: "HITSTUN",
        KNOCKBACK: "KNOCKBACK",
        ATORDOADO: "ATORDOADO",
        KO: "K.O."
    };

    /**
     * Catálogo de Habilidades:
     * slot: "especial" (toque em I) ou "ultimate" (segurar I)
     * tipo: "feixe", "perfurante", "rajada_rapida", "cortante", "esfera" ou "explosao_area"
     * tier: multiplicador sobre o dano K base (6)
     */
    const HABILIDADES = {
        // --- ESPECIAIS (FEIXES, PERFURANTES, RAJADAS & CORTANTES) ---
        kamehameha: {
            id: "kamehameha",
            nome: "KAMEHAMEHA",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 18,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#ffffff",
            corAura: "#38bdf8"
        },
        galick_ho: {
            id: "galick_ho",
            nome: "GALICK HO",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 18,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#f5d0fe",
            corAura: "#a855f7"
        },
        makankosappo: {
            id: "makankosappo",
            nome: "MAKANKOSAPPO",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 19,
            custoKi: 50,
            cooldown: 1.8,
            penetracaoDefesa: 0.45,
            larguraFina: 13,
            velocidadeExtensao: 5400,
            corNucleo: "#fef08a",
            corAura: "#9333ea"
        },
        energia_majin: {
            id: "energia_majin",
            nome: "ENERGIA MAJIN",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 18,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#fdf2f8",
            corAura: "#ec4899"
        },
        canhao_androide: {
            id: "canhao_androide",
            nome: "CANHÃO ANDROIDE",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 18,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#fef08a",
            corAura: "#22c55e"
        },
        rajada_vegeta: {
            id: "rajada_vegeta",
            nome: "RAJADA DE VEGETA",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 4,
            custoKi: 45,
            cooldown: 1.7,
            qtdProjeteis: 5,
            intervaloDisparo: 0.085,
            velocidade: 780,
            corNucleo: "#fef08a",
            corAura: "#38bdf8"
        },
        canhao_duplo: {
            id: "canhao_duplo",
            nome: "CANHÃO DUPLO",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 5,
            custoKi: 45,
            cooldown: 1.7,
            qtdProjeteis: 4,
            intervaloDisparo: 0.09,
            velocidade: 780,
            corNucleo: "#fef08a",
            corAura: "#22c55e"
        },
        disco_destruidor: {
            id: "disco_destruidor",
            nome: "DISCO DESTRUIDOR",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 16,
            custoKi: 40,
            cooldown: 1.55,
            penetracaoDefesa: 0.55,
            velocidade: 840,
            raio: 26,
            corNucleo: "#fdf4ff",
            corAura: "#ec4899"
        },
        raio_perfurante: {
            id: "raio_perfurante",
            nome: "RAIO PERFURANTE",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 19,
            custoKi: 50,
            cooldown: 1.8,
            penetracaoDefesa: 0.45,
            larguraFina: 14,
            velocidadeExtensao: 5200,
            corNucleo: "#fdf4ff",
            corAura: "#d946ef"
        },
        raio_imperial: {
            id: "raio_imperial",
            nome: "RAIO IMPERIAL",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 20,
            custoKi: 50,
            cooldown: 1.9,
            penetracaoDefesa: 0.40,
            larguraFina: 22,
            velocidadeExtensao: 4600,
            corNucleo: "#fef08a",
            corAura: "#7c3aed"
        },

        // --- ULTIMATES (ESFERAS & EXPLOSÕES DE ÁREA) ---
        genki_dama: {
            id: "genki_dama",
            nome: "GENKI DAMA",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 30,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.40,
            corNucleo: "#ffffff",
            corAura: "#38bdf8"
        },
        super_esfera: {
            id: "super_esfera",
            nome: "SUPER ESFERA",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 30,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.40,
            corNucleo: "#fecaca",
            corAura: "#9333ea"
        },
        supernova: {
            id: "supernova",
            nome: "SUPERNOVA",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 30,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.40,
            corNucleo: "#fef08a",
            corAura: "#ea580c"
        },
        supernova_cooler: {
            id: "supernova_cooler",
            nome: "SUPERNOVA DE COOLER",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 31,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.40,
            corNucleo: "#fb923c",
            corAura: "#9333ea"
        },
        supernova_real: {
            id: "supernova_real",
            nome: "SUPERNOVA REAL",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 32,
            custoKi: 50,
            cooldown: 4.2,
            tempoCargaMax: 1.45,
            danoGuardaMult: 1.35,
            raioMult: 1.10,
            corNucleo: "#fef08a",
            corAura: "#dc2626"
        },
        bomba_energia: {
            id: "bomba_energia",
            nome: "BOMBA DE ENERGIA",
            slot: "ultimate",
            tipo: "esfera",
            tier: 4,
            danoBase: 24,
            custoKi: 50,
            cooldown: 3.2,
            tempoCargaMax: 0.95,
            corNucleo: "#fef9c3",
            corAura: "#22c55e"
        },
        explosao_final: {
            id: "explosao_final",
            nome: "EXPLOSÃO FINAL",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 32,
            custoKi: 50,
            cooldown: 4.2,
            tempoCargaMax: 1.25,
            raioBase: 165,
            raioMax: 310,
            corNucleo: "#fef9c3",
            corAura: "#facc15"
        },
        explosao_majin: {
            id: "explosao_majin",
            nome: "EXPLOSÃO MAJIN",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 30,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            raioBase: 155,
            raioMax: 290,
            corNucleo: "#fdf2f8",
            corAura: "#ec4899"
        },
        kienzan: {
            id: "kienzan",
            nome: "KIENZAN",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 18,
            custoKi: 45,
            cooldown: 1.60,
            penetracaoDefesa: 0.55,
            velocidade: 900,
            raio: 26,
            corNucleo: "#fef9c3",
            corAura: "#eab308"
        },
        rajada_dispersa: {
            id: "rajada_dispersa",
            nome: "RAJADA DISPERSA",
            slot: "ultimate",
            tipo: "rajada_rapida",
            tier: 5,
            danoBase: 5,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            qtdProjeteis: 6,
            intervaloDisparo: 0.065,
            velocidade: 860,
            corNucleo: "#ffffff",
            corAura: "#facc15"
        },
        dodonpa: {
            id: "dodonpa",
            nome: "DODONPA",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 18,
            custoKi: 50,
            cooldown: 1.75,
            penetracaoDefesa: 0.45,
            larguraFina: 10,
            velocidadeExtensao: 5800,
            corNucleo: "#fef9c3",
            corAura: "#f97316"
        },
        shin_kikoho: {
            id: "shin_kikoho",
            nome: "SHIN KIKOHO",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 34,
            custoKi: 50,
            custoHpPct: 0.08,
            custoHpPctFoco: 0.04,
            quebraGuardaGarantida: true,
            cooldown: 4.2,
            tempoCargaMax: 1.25,
            raioBase: 175,
            raioMax: 320,
            corNucleo: "#fef9c3",
            corAura: "#f59e0b"
        },
        kamehameha_classico: {
            id: "kamehameha_classico",
            nome: "KAMEHAMEHA CLÁSSICO",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 18,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#ffffff",
            corAura: "#38bdf8"
        },
        kamehameha_maximo: {
            id: "kamehameha_maximo",
            nome: "KAMEHAMEHA MÁXIMO",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 32,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.40,
            corNucleo: "#ffffff",
            corAura: "#0284c7"
        },
        chama_demoniaca: {
            id: "chama_demoniaca",
            nome: "CHAMA DEMONÍACA",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 18,
            custoKi: 50,
            cooldown: 1.55,
            larguraFeixe: 38,
            alcanceMax: 680,
            corNucleo: "#fef08a",
            corAura: "#ea580c"
        },
        explosao_sombria: {
            id: "explosao_sombria",
            nome: "EXPLOSÃO SOMBRIA",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 31,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            raioBase: 160,
            raioMax: 300,
            corNucleo: "#fda4af",
            corAura: "#9333ea"
        },
        corte_dimensional: {
            id: "corte_dimensional",
            nome: "CORTE DIMENSIONAL",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 17,
            custoKi: 45,
            cooldown: 1.75,
            penetracaoDefesa: 0.55,
            velocidade: 880,
            raio: 28,
            formaProjetil: "onda_lamina",
            corNucleo: "#fbcfe8",
            corAura: "#db2777"
        },
        orbe_dimensional: {
            id: "orbe_dimensional",
            nome: "ORBE DIMENSIONAL",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 31,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.40,
            corNucleo: "#f0abfc",
            corAura: "#6b21a8"
        },

        // --- v10.5a (ERAS, OOZARU & ABSORÇÕES DO SUPER BUU) ---
        kaioken_kamehameha: {
            id: "kaioken_kamehameha",
            nome: "KAIOKEN KAMEHAMEHA",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 20,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#fecaca",
            corAura: "#dc2626"
        },
        chou_makouhou: {
            id: "chou_makouhou",
            nome: "CHOU MAKOUHOU",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 22,
            larguraFeixe: 48,
            custoKi: 50,
            cooldown: 1.65,
            corNucleo: "#f5d0fe",
            corAura: "#be123c"
        },
        explosao_galick: {
            id: "explosao_galick",
            nome: "EXPLOSÃO GALICK",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 31,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            raioBase: 165,
            raioMax: 305,
            corNucleo: "#f5d0fe",
            corAura: "#9333ea"
        },
        ataque_fantasmas: {
            id: "ataque_fantasmas",
            nome: "ATAQUE DOS FANTASMAS",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 4.5,
            custoKi: 45,
            cooldown: 1.65,
            qtdProjeteis: 6,
            intervaloDisparo: 0.085,
            velocidade: 780,
            corNucleo: "#ffffff",
            corAura: "#e2e8f0"
        },
        super_kamehameha_buu: {
            id: "super_kamehameha_buu",
            nome: "SUPER KAMEHAMEHA",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 21,
            larguraFeixe: 34,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#fbcfe8",
            corAura: "#38bdf8"
        },
        super_bola_morte: {
            id: "super_bola_morte",
            nome: "SUPER BOLA DA MORTE",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 34,
            raioMult: 1.18,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.42,
            corNucleo: "#fda4af",
            corAura: "#7e22ce"
        },

        // --- v10.5b (SHIN-JIN / KAIS & DEUSES DA DESTRUIÇÃO) ---
        onda_telecinetica: {
            id: "onda_telecinetica",
            nome: "ONDA TELECINÉTICA",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 17,
            custoKi: 45,
            cooldown: 1.65,
            penetracaoDefesa: 0.35,
            larguraFina: 18,
            velocidadeExtensao: 4800,
            corNucleo: "#fef08a",
            corAura: "#06b6d4"
        },
        explosao_divina: {
            id: "explosao_divina",
            nome: "EXPLOSÃO DIVINA",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 29,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            raioBase: 160,
            raioMax: 300,
            corNucleo: "#fef08a",
            corAura: "#06b6d4"
        },
        rajada_sagrada: {
            id: "rajada_sagrada",
            nome: "RAJADA SAGRADA",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 4.5,
            custoKi: 45,
            cooldown: 1.6,
            qtdProjeteis: 5,
            intervaloDisparo: 0.085,
            velocidade: 800,
            corNucleo: "#fef9c3",
            corAura: "#f59e0b"
        },
        esfera_sagrada: {
            id: "esfera_sagrada",
            nome: "ESFERA SAGRADA",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 29,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.38,
            corNucleo: "#fef08a",
            corAura: "#2563eb"
        },
        lamina_divina: {
            id: "lamina_divina",
            nome: "LÂMINA DIVINA",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 17,
            custoKi: 45,
            cooldown: 1.7,
            penetracaoDefesa: 0.55,
            velocidade: 880,
            raio: 27,
            formaProjetil: "onda_lamina",
            corNucleo: "#fbcfe8",
            corAura: "#9333ea"
        },
        ira_divina: {
            id: "ira_divina",
            nome: "IRA DIVINA",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 31,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.40,
            corNucleo: "#fde047",
            corAura: "#7e22ce"
        },
        hakai_ray: {
            id: "hakai_ray",
            nome: "RAIO HAKAI",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 20,
            custoKi: 50,
            cooldown: 1.75,
            penetracaoDefesa: 0.50,
            larguraFina: 16,
            velocidadeExtensao: 5200,
            corNucleo: "#f0abfc",
            corAura: "#581c87"
        },
        esfera_destruicao: {
            id: "esfera_destruicao",
            nome: "ESFERA DA DESTRUIÇÃO",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 34,
            raioMult: 1.15,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.42,
            corNucleo: "#fb923c",
            corAura: "#6b21a8"
        },
        justice_flash: {
            id: "justice_flash",
            nome: "JUSTICE FLASH",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 4.5,
            custoKi: 45,
            cooldown: 1.65,
            qtdProjeteis: 6,
            intervaloDisparo: 0.08,
            velocidade: 810,
            corNucleo: "#fdba74",
            corAura: "#dc2626"
        },
        justice_tornado: {
            id: "justice_tornado",
            nome: "JUSTICE TORNADO",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 31,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            raioBase: 165,
            raioMax: 305,
            corNucleo: "#fecaca",
            corAura: "#dc2626"
        },

        // --- v10.5c (ANJOS & TSUFURUJINS) ---
        sinfonia_celestial: {
            id: "sinfonia_celestial",
            nome: "SINFONIA CELESTIAL",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 18,
            custoKi: 45,
            cooldown: 1.6,
            penetracaoDefesa: 0.48,
            larguraFina: 16,
            velocidadeExtensao: 5200,
            corNucleo: "#fef08a",
            corAura: "#38bdf8"
        },
        julgamento_cajado: {
            id: "julgamento_cajado",
            nome: "JULGAMENTO DO CAJADO",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 30,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            raioBase: 165,
            raioMax: 305,
            corNucleo: "#fef08a",
            corAura: "#7dd3fc"
        },
        orbes_angelicais: {
            id: "orbes_angelicais",
            nome: "ORBES ANGELICAIS",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 2.5,
            custoKi: 45,
            cooldown: 2.25,
            qtdProjeteis: 5,
            intervaloDisparo: 0.085,
            velocidade: 800,
            corNucleo: "#e0f2fe",
            corAura: "#8b5cf6"
        },
        requiem_cosmico: {
            id: "requiem_cosmico",
            nome: "RÉQUIEM CÓSMICO",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 31,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.38,
            corNucleo: "#f1f5f9",
            corAura: "#22d3ee"
        },
        final_flash_sombrio: {
            id: "final_flash_sombrio",
            nome: "FINAL FLASH SOMBRIO",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 19,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#fde047",
            corAura: "#991b1b"
        },
        revenge_death_ball: {
            id: "revenge_death_ball",
            nome: "REVENGE DEATH BALL",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 33,
            raioMult: 1.16,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.42,
            corNucleo: "#dc2626",
            corAura: "#18181b"
        },
        revenger_cannon: {
            id: "revenger_cannon",
            nome: "REVENGER CANNON",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 20,
            larguraFeixe: 36,
            custoKi: 50,
            cooldown: 1.65,
            corNucleo: "#4ade80",
            corAura: "#dc2626"
        },
        explosao_odio: {
            id: "explosao_odio",
            nome: "EXPLOSÃO DE ÓDIO",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 32,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.25,
            raioBase: 170,
            raioMax: 315,
            corNucleo: "#4ade80",
            corAura: "#b91c1c"
        },

        // --- v11.0 (MODO HISTÓRIA ETAPA 1: CLÁSSICO & SAGA SAIYAJIN) ---
        janken_impacto: {
            id: "janken_impacto",
            nome: "JANKEN IMPACTO",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 28,
            custoKi: 50,
            cooldown: 3.8,
            tempoCargaMax: 1.25,
            raioBase: 150,
            raioMax: 275,
            corNucleo: "#fef08a",
            corAura: "#f97316"
        },
        double_sunday: {
            id: "double_sunday",
            nome: "DOUBLE SUNDAY",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 5.0,
            custoKi: 45,
            cooldown: 1.6,
            qtdProjeteis: 4,
            intervaloDisparo: 0.085,
            velocidade: 800,
            corNucleo: "#f5d0fe",
            corAura: "#d946ef"
        },
        saturday_crush: {
            id: "saturday_crush",
            nome: "SATURDAY CRUSH",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 30,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.40,
            corNucleo: "#f5d0fe",
            corAura: "#9333ea"
        },
        bomber_dx: {
            id: "bomber_dx",
            nome: "BOMBER DX",
            slot: "especial",
            tipo: "explosao_area",
            tier: 3,
            danoBase: 20,
            custoKi: 50,
            cooldown: 1.75,
            raioBase: 145,
            raioMax: 230,
            corNucleo: "#fef08a",
            corAura: "#f97316"
        },
        break_cannon: {
            id: "break_cannon",
            nome: "BREAK CANNON",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 31,
            larguraFeixe: 44,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.30,
            corNucleo: "#ffffff",
            corAura: "#facc15"
        },

        // --- v11.5 (MODO HISTÓRIA ETAPA 2: NAMEKUSEI/FREEZA & ANDROIDES/CELL) ---
        kamehameha_instantaneo: {
            id: "kamehameha_instantaneo",
            nome: "KAMEHAMEHA INSTANTÂNEO",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 19,
            custoKi: 50,
            cooldown: 1.45,
            corNucleo: "#fef08a",
            corAura: "#38bdf8"
        },
        masenko: {
            id: "masenko",
            nome: "MASENKO",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 18,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#fef9c3",
            corAura: "#facc15"
        },
        kamehameha_pai_filho: {
            id: "kamehameha_pai_filho",
            nome: "KAMEHAMEHA PAI E FILHO",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 34,
            raioMult: 1.16,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.42,
            corNucleo: "#fef08a",
            corAura: "#38bdf8"
        },
        kamehameha_solar: {
            id: "kamehameha_solar",
            nome: "KAMEHAMEHA SOLAR",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 19,
            custoKi: 50,
            cooldown: 1.5,
            corNucleo: "#bae6fd",
            corAura: "#10b981"
        },
        kamehameha_perfeito: {
            id: "kamehameha_perfeito",
            nome: "KAMEHAMEHA PERFEITO",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 34,
            raioMult: 1.18,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.42,
            corNucleo: "#fef08a",
            corAura: "#0284c7"
        },

        // --- v12.0a (MODO HISTÓRIA ETAPA 3: SAGA MAJIN BUU & GOHAN MÍSTICO) ---
        kamehameha_mistico: {
            id: "kamehameha_mistico",
            nome: "KAMEHAMEHA MÍSTICO",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 20,
            larguraFeixe: 34,
            custoKi: 50,
            cooldown: 1.45,
            corNucleo: "#ffffff",
            corAura: "#7dd3fc"
        },
        explosao_definitiva: {
            id: "explosao_definitiva",
            nome: "EXPLOSÃO DEFINITIVA",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 34,
            raioBase: 175,
            raioMax: 320,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.25,
            corNucleo: "#ffffff",
            corAura: "#fde047"
        },

        // --- v12.5 (SAGA DRAGON BALL SUPER & SUPER HERO) ---
        kamehameha_divino: {
            id: "kamehameha_divino",
            nome: "KAMEHAMEHA DIVINO",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 20,
            custoKi: 50,
            cooldown: 1.45,
            corNucleo: "#e0f2fe",
            corAura: "#06b6d4"
        },
        kamehameha_supremo: {
            id: "kamehameha_supremo",
            nome: "KAMEHAMEHA SUPREMO",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 22,
            larguraFeixe: 36,
            custoKi: 50,
            cooldown: 1.4,
            corNucleo: "#ffffff",
            corAura: "#e2e8f0"
        },
        gamma_burst_flash: {
            id: "gamma_burst_flash",
            nome: "GAMMA BURST FLASH",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 21,
            larguraFeixe: 36,
            custoKi: 50,
            cooldown: 1.45,
            corNucleo: "#60a5fa",
            corAura: "#2563eb"
        },
        foice_sombria: {
            id: "foice_sombria",
            nome: "FOICE SOMBRIA",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 19,
            ignoraGuardaPct: 0.55,
            penetracaoDefesa: 0.55,
            custoKi: 45,
            cooldown: 1.5,
            velocidade: 880,
            raio: 28,
            formaProjetil: "onda_lamina",
            corNucleo: "#f43f5e",
            corAura: "#ec4899"
        },
        makankosappo_beast: {
            id: "makankosappo_beast",
            nome: "MAKANKOSAPPO BEAST",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 21,
            penetracaoDefesa: 0.52,
            larguraFina: 16,
            velocidadeExtensao: 5600,
            custoKi: 45,
            cooldown: 1.5,
            corNucleo: "#ef4444",
            corAura: "#9333ea"
        },
        power_impact: {
            id: "power_impact",
            nome: "POWER IMPACT",
            slot: "especial",
            tipo: "esfera",
            tier: 3,
            danoBase: 21,
            custoKi: 48,
            cooldown: 1.5,
            velocidade: 820,
            raio: 26,
            corNucleo: "#fb923c",
            corAura: "#ef4444"
        },
        colossal_slash: {
            id: "colossal_slash",
            nome: "COLOSSAL SLASH",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 35,
            raioBase: 180,
            raioMax: 335,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.35,
            corNucleo: "#f97316",
            corAura: "#dc2626"
        },
        death_beam_barragem: {
            id: "death_beam_barragem",
            nome: "DEATH BEAM BARRAGEM",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 4,
            custoKi: 45,
            cooldown: 1.6,
            qtdProjeteis: 5,
            intervaloDisparo: 0.08,
            velocidade: 820,
            corNucleo: "#fde047",
            corAura: "#a855f7"
        },
        final_flash: {
            id: "final_flash",
            nome: "FINAL FLASH",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 32,
            larguraFeixe: 44,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.35,
            corNucleo: "#fef9c3",
            corAura: "#facc15"
        },

        // --- v13.5 (FUSÕES & NOVAS HABILIDADES) ---
        espada_ki: {
            id: "espada_ki",
            nome: "ESPADA DE KI",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 20,
            ignoraGuardaPct: 0.55,
            penetracaoDefesa: 0.55,
            custoKi: 45,
            cooldown: 1.45,
            velocidade: 880,
            raio: 28,
            formaProjetil: "onda_lamina",
            corNucleo: "#fef08a",
            corAura: "#facc15"
        },
        final_kamehameha: {
            id: "final_kamehameha",
            nome: "FINAL KAMEHAMEHA",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 34,
            larguraFeixe: 42,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.35,
            corNucleo: "#facc15",
            corAura: "#38bdf8"
        },
        punidor_de_almas: {
            id: "punidor_de_almas",
            nome: "PUNIDOR DE ALMAS",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 34,
            raioExplosao: 230,
            raioMult: 1.18,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.40,
            prismatico: true,
            corNucleo: "#f472b6",
            corAura: "#38bdf8"
        },
        final_kamehameha_divino: {
            id: "final_kamehameha_divino",
            nome: "FINAL KAMEHAMEHA DIVINO",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 36,
            larguraFeixe: 44,
            custoKi: 50,
            cooldown: 4.2,
            tempoCargaMax: 1.38,
            corNucleo: "#facc15",
            corAura: "#06b6d4"
        },
        stardust_fall: {
            id: "stardust_fall",
            nome: "STARDUST FALL",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 3.5,
            qtdProjeteis: 6,
            intervaloDisparo: 0.08,
            velocidade: 820,
            custoKi: 45,
            cooldown: 1.45,
            prismatico: true,
            corNucleo: "#f472b6",
            corAura: "#38bdf8"
        },
        full_force_kamehameha: {
            id: "full_force_kamehameha",
            nome: "FULL FORCE KAMEHAMEHA",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 35,
            larguraFeixe: 42,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.35,
            corNucleo: "#e0f2fe",
            corAura: "#22d3ee"
        },
        espada_julgamento: {
            id: "espada_julgamento",
            nome: "ESPADA DO JULGAMENTO",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 20,
            ignoraGuardaPct: 0.55,
            penetracaoDefesa: 0.55,
            custoKi: 45,
            cooldown: 1.45,
            velocidade: 880,
            raio: 28,
            formaProjetil: "onda_lamina",
            corNucleo: "#f5f3ff",
            corAura: "#a855f7"
        },
        relampago_absolvicao: {
            id: "relampago_absolvicao",
            nome: "RELÂMPAGO DA ABSOLVIÇÃO",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 34,
            raioBase: 185,
            raioMax: 335,
            custoKi: 50,
            cooldown: 4.2,
            tempoCargaMax: 1.30,
            corNucleo: "#f8fafc",
            corAura: "#c084fc"
        },
        sokidan: {
            id: "sokidan",
            nome: "SOKIDAN",
            slot: "especial",
            tipo: "esfera",
            tier: 3,
            danoBase: 19,
            raioExplosao: 145,
            teleguiadaForte: true,
            custoKi: 42,
            cooldown: 1.4,
            velocidade: 760,
            raio: 24,
            corNucleo: "#fef9c3",
            corAura: "#eab308"
        },
        neo_rogafufuken: {
            id: "neo_rogafufuken",
            nome: "NEO RÔGAFÛFÛKEN",
            slot: "ultimate",
            tipo: "rajada_rapida",
            tier: 5,
            danoBase: 31,
            danoTotalBarrage: true,
            qtdProjeteis: 7,
            intervaloDisparo: 0.06,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.15,
            velocidade: 860,
            corNucleo: "#fef08a",
            corAura: "#f59e0b"
        },
        golpe_katana_corte: {
            id: "golpe_katana_corte",
            nome: "GOLPE DE KATANA",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 20,
            ignoraGuardaPct: 0.55,
            penetracaoDefesa: 0.55,
            custoKi: 40,
            cooldown: 1.35,
            velocidade: 880,
            raio: 26,
            formaProjetil: "onda_lamina",
            somEspada: true,
            corNucleo: "#f8fafc",
            corAura: "#94a3b8"
        },
        dodonpa_chaos: {
            id: "dodonpa_chaos",
            nome: "DODONPA DO CHAOS",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 18,
            ignoraGuardaPct: 0.35,
            penetracaoDefesa: 0.35,
            custoKi: 40,
            cooldown: 1.35,
            larguraFina: 16,
            tempoCarga: 0.24,
            velocidadeExtensao: 3900,
            corNucleo: "#fefce8",
            corAura: "#fde047"
        },
        sacrificio_telecinetico: {
            id: "sacrificio_telecinetico",
            nome: "EXPLOSÃO TELECINÉTICA",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 34,
            raioBase: 200,
            raioMax: 350,
            custoHpFixo: 8,
            custoHpMinRestante: 15,
            custoKi: 50,
            cooldown: 4.2,
            tempoCargaMax: 1.30,
            corNucleo: "#ffffff",
            corAura: "#facc15"
        },
        dodonpa_tao: {
            id: "dodonpa_tao",
            nome: "DODONPA LETAL",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 20,
            ignoraGuardaPct: 0.38,
            penetracaoDefesa: 0.38,
            custoKi: 42,
            cooldown: 1.4,
            larguraFina: 18,
            tempoCarga: 0.25,
            velocidadeExtensao: 4000,
            corNucleo: "#ffedd5",
            corAura: "#f97316"
        },
        super_dodonpa_cyborg: {
            id: "super_dodonpa_cyborg",
            nome: "SUPER DODONPA CYBORG",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 32,
            larguraFeixe: 34,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            corNucleo: "#fef2f2",
            corAura: "#dc2626"
        },
        super_ondas_psiquicas: {
            id: "super_ondas_psiquicas",
            nome: "ONDAS PSÍQUICAS",
            slot: "especial",
            tipo: "esfera",
            tier: 3,
            danoBase: 18,
            raioExplosao: 150,
            custoKi: 42,
            cooldown: 1.45,
            velocidade: 820,
            raio: 24,
            corNucleo: "#e0f2fe",
            corAura: "#3b82f6"
        },
        canhao_pilaf: {
            id: "canhao_pilaf",
            nome: "CANHÃO DA MÁQUINA PILAF",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 19,
            larguraFeixe: 32,
            custoKi: 44,
            cooldown: 1.5,
            tempoCarga: 0.28,
            corNucleo: "#fef2f2",
            corAura: "#ef4444"
        },
        missel_pilaf_giga: {
            id: "missel_pilaf_giga",
            nome: "MÍSSIL GIGA PILAF",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 31,
            raioBase: 180,
            raioMax: 310,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.25,
            corNucleo: "#fef08a",
            corAura: "#f97316"
        },
        dinamite_kick: {
            id: "dinamite_kick",
            nome: "DYNAMITE KICK",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 17,
            danoTotalBarrage: true,
            qtdProjeteis: 5,
            intervaloDisparo: 0.08,
            custoKi: 40,
            cooldown: 1.35,
            velocidade: 790,
            corNucleo: "#fef9c3",
            corAura: "#facc15"
        },
        presente_bomba_satan: {
            id: "presente_bomba_satan",
            nome: "PRESENTE DO CAMPEÃO",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 30,
            raioExplosao: 210,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            corNucleo: "#fef08a",
            corAura: "#ef4444"
        },
        soco_furia_oitavo: {
            id: "soco_furia_oitavo",
            nome: "SOCO PROTETOR DO OITAVO",
            slot: "especial",
            tipo: "explosao_area",
            tier: 3,
            danoBase: 21,
            raioBase: 160,
            raioMax: 270,
            custoKi: 44,
            cooldown: 1.5,
            corNucleo: "#e0f2fe",
            corAura: "#38bdf8"
        },
        rajada_canhao_metalico: {
            id: "rajada_canhao_metalico",
            nome: "CANHÃO METÁLICO",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 20,
            danoTotalBarrage: true,
            qtdProjeteis: 6,
            intervaloDisparo: 0.075,
            custoKi: 44,
            cooldown: 1.45,
            velocidade: 830,
            corNucleo: "#fed7aa",
            corAura: "#ea580c"
        },
        missel_peito_metalico: {
            id: "missel_peito_metalico",
            nome: "MÍSSIL NUCLEAR PEITORAL",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 32,
            raioExplosao: 210,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.25,
            corNucleo: "#fee2e2",
            corAura: "#dc2626"
        },

        // --- v14.0 (ESQUADRAO GINYU, ANDROIDES 19/20, YAKON & EVIL BUU) ---
        milky_cannon: {
            id: "milky_cannon",
            nome: "MILKY CANNON",
            slot: "especial",
            tipo: "esfera",
            tier: 3,
            danoBase: 21,
            raioExplosao: 175,
            custoKi: 44,
            cooldown: 1.45,
            velocidade: 870,
            raio: 25,
            corNucleo: "#f5d0fe",
            corAura: "#a855f7"
        },
        ginyu_galaxy_dynamite: {
            id: "ginyu_galaxy_dynamite",
            nome: "GALAXY DYNAMITE",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 33,
            raioBase: 185,
            raioMax: 320,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.28,
            corNucleo: "#fde047",
            corAura: "#9333ea"
        },
        recoome_eraser_gun: {
            id: "recoome_eraser_gun",
            nome: "RECOOME ERASER GUN",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 22,
            larguraFeixe: 38,
            custoKi: 45,
            cooldown: 1.5,
            corNucleo: "#fef08a",
            corAura: "#f97316"
        },
        recoome_ultra_bomber: {
            id: "recoome_ultra_bomber",
            nome: "RECOOME ULTRA FIGHTING BOMBER",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 34,
            raioBase: 195,
            raioMax: 340,
            custoKi: 50,
            cooldown: 4.2,
            tempoCargaMax: 1.30,
            corNucleo: "#fed7aa",
            corAura: "#ea580c"
        },
        blue_hurricane: {
            id: "blue_hurricane",
            nome: "BLUE HURRICANE",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 3,
            danoBase: 20,
            danoTotalBarrage: true,
            qtdProjeteis: 6,
            projeteis: 6,
            intervaloDisparo: 0.072,
            velocidade: 860,
            custoKi: 42,
            cooldown: 1.35,
            corNucleo: "#bae6fd",
            corAura: "#0284c7"
        },
        crusher_ball: {
            id: "crusher_ball",
            nome: "CRUSHER BALL",
            slot: "especial",
            tipo: "esfera",
            tier: 3,
            danoBase: 21,
            raioExplosao: 170,
            custoKi: 43,
            cooldown: 1.4,
            velocidade: 880,
            raio: 24,
            corNucleo: "#fef08a",
            corAura: "#dc2626"
        },
        purple_comet_attack: {
            id: "purple_comet_attack",
            nome: "PURPLE COMET ATTACK",
            slot: "ultimate",
            tipo: "rajada_rapida",
            tier: 5,
            danoBase: 33,
            danoTotalBarrage: true,
            qtdProjeteis: 8,
            projeteis: 8,
            intervaloDisparo: 0.062,
            velocidade: 880,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.25,
            corNucleo: "#f87171",
            corAura: "#7c3aed"
        },
        psycho_javelin: {
            id: "psycho_javelin",
            nome: "PSYCHO JAVELIN",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 18,
            penetracaoDefesa: 0.42,
            larguraFina: 14,
            velocidadeExtensao: 5200,
            custoKi: 40,
            cooldown: 1.35,
            corNucleo: "#bbf7d0",
            corAura: "#22c55e"
        },
        guldo_time_bind: {
            id: "guldo_time_bind",
            nome: "TIME BIND",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 29,
            raioExplosao: 185,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            corNucleo: "#cffafe",
            corAura: "#06b6d4"
        },
        eye_laser_gero: {
            id: "eye_laser_gero",
            nome: "EYE LASER",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 19,
            penetracaoDefesa: 0.45,
            larguraFina: 12,
            velocidadeExtensao: 5600,
            custoKi: 40,
            cooldown: 1.35,
            corNucleo: "#fecaca",
            corAura: "#dc2626"
        },
        photon_wave_gero: {
            id: "photon_wave_gero",
            nome: "PHOTON WAVE",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 31,
            larguraFeixe: 34,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.28,
            corNucleo: "#fed7aa",
            corAura: "#ea580c"
        },
        cyber_photon_blast: {
            id: "cyber_photon_blast",
            nome: "CYBER PHOTON BLAST",
            slot: "especial",
            tipo: "esfera",
            tier: 3,
            danoBase: 20,
            raioExplosao: 170,
            custoKi: 42,
            cooldown: 1.4,
            velocidade: 850,
            raio: 24,
            corNucleo: "#fef9c3",
            corAura: "#eab308"
        },
        energy_drain_crush: {
            id: "energy_drain_crush",
            nome: "ENERGY DRAIN CRUSH",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 31,
            raioBase: 175,
            raioMax: 295,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.25,
            corNucleo: "#fecaca",
            corAura: "#dc2626"
        },
        dark_claw_slash: {
            id: "dark_claw_slash",
            nome: "DARK CLAW SLASH",
            slot: "especial",
            tipo: "cortante",
            tier: 3,
            danoBase: 21,
            ignoraGuardaPct: 0.55,
            penetracaoDefesa: 0.55,
            velocidade: 880,
            raio: 27,
            formaProjetil: "onda_lamina",
            custoKi: 44,
            cooldown: 1.45,
            corNucleo: "#bbf7d0",
            corAura: "#15803d"
        },
        beast_darkness_rush: {
            id: "beast_darkness_rush",
            nome: "BEAST DARKNESS RUSH",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 33,
            raioBase: 185,
            raioMax: 315,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.28,
            corNucleo: "#d8b4fe",
            corAura: "#581c87"
        },
        chocolate_beam_evil: {
            id: "chocolate_beam_evil",
            nome: "CHOCOLATE BEAM",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 20,
            penetracaoDefesa: 0.44,
            larguraFina: 13,
            velocidadeExtensao: 5400,
            custoKi: 42,
            cooldown: 1.35,
            corNucleo: "#fbcfe8",
            corAura: "#9d174d"
        },
        guilty_flash_evil: {
            id: "guilty_flash_evil",
            nome: "GUILTY FLASH",
            slot: "ultimate",
            tipo: "rajada_rapida",
            tier: 5,
            danoBase: 33,
            danoTotalBarrage: true,
            qtdProjeteis: 7,
            projeteis: 7,
            intervaloDisparo: 0.068,
            velocidade: 870,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.25,
            corNucleo: "#fda4af",
            corAura: "#7e22ce"
        },

        // --- v14.5 (DRAGON BALL GT & DRAGÕES MALIGNOS) ---
        kamehameha_10x: {
            id: "kamehameha_10x",
            nome: "KAMEHAMEHA 10X",
            slot: "especial",
            tipo: "feixe",
            tier: 4,
            danoBase: 23,
            larguraFeixe: 38,
            custoKi: 46,
            cooldown: 1.45,
            tempoCargaMax: 1.0,
            corNucleo: "#fecaca",
            corAura: "#dc2626"
        },
        ryuken_super_dragon_fist: {
            id: "ryuken_super_dragon_fist",
            nome: "RYUKEN (PUNHO DO DRAGÃO)",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 35,
            raioExplosao: 220,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.32,
            velocidade: 660,
            corNucleo: "#fef9c3",
            corAura: "#f59e0b"
        },
        final_shine_attack: {
            id: "final_shine_attack",
            nome: "FINAL SHINE ATTACK",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 34,
            larguraFeixe: 40,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.30,
            corNucleo: "#d1fae5",
            corAura: "#10b981"
        },
        bluff_kamehameha_clone: {
            id: "bluff_kamehameha_clone",
            nome: "BLUFF KAMEHAMEHA",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 4,
            danoBase: 21,
            danoTotalBarrage: true,
            qtdProjeteis: 6,
            projeteis: 6,
            intervaloDisparo: 0.065,
            velocidade: 860,
            custoKi: 44,
            cooldown: 1.4,
            corNucleo: "#e0f2fe",
            corAura: "#38bdf8",
            corSec: "#facc15"
        },
        big_bang_kamehameha_100x: {
            id: "big_bang_kamehameha_100x",
            nome: "BIG BANG KAMEHAMEHA 100X",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 37,
            larguraFeixe: 46,
            custoKi: 50,
            cooldown: 4.2,
            tempoCargaMax: 1.35,
            corNucleo: "#e0f2fe",
            corAura: "#0284c7",
            corSec: "#facc15"
        },
        lightning_arrow_uub: {
            id: "lightning_arrow_uub",
            nome: "LIGHTNING ARROW",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 32,
            raioExplosao: 200,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.28,
            velocidade: 680,
            corNucleo: "#fce7f3",
            corAura: "#f472b6",
            corSec: "#facc15"
        },
        chocolate_beam_majuub: {
            id: "chocolate_beam_majuub",
            nome: "RAIO CHOCOLATE (MAJUUB)",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 21,
            penetracaoDefesa: 0.45,
            larguraFina: 13,
            velocidadeExtensao: 5400,
            custoKi: 42,
            cooldown: 1.35,
            corNucleo: "#fdf2f8",
            corAura: "#ec4899"
        },
        flash_bomber_17: {
            id: "flash_bomber_17",
            nome: "FLASH BOMBER",
            slot: "especial",
            tipo: "rajada_rapida",
            tier: 4,
            danoBase: 21,
            danoTotalBarrage: true,
            qtdProjeteis: 7,
            projeteis: 7,
            intervaloDisparo: 0.06,
            velocidade: 880,
            custoKi: 43,
            cooldown: 1.4,
            corNucleo: "#fef9c3",
            corAura: "#eab308"
        },
        electro_eclipse_bomb: {
            id: "electro_eclipse_bomb",
            nome: "ELECTRO ECLIPSE BOMB",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 35,
            raioExplosao: 230,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.32,
            velocidade: 620,
            corNucleo: "#fde047",
            corAura: "#18181b"
        },
        nova_burst_shot: {
            id: "nova_burst_shot",
            nome: "NOVA BURST SHOT",
            slot: "especial",
            tipo: "feixe",
            tier: 3,
            danoBase: 21,
            larguraFeixe: 34,
            custoKi: 43,
            cooldown: 1.4,
            tempoCargaMax: 0.95,
            corNucleo: "#ffedd5",
            corAura: "#f97316"
        },
        burning_spin_nova: {
            id: "burning_spin_nova",
            nome: "BURNING SPIN NOVA",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 33,
            raioBase: 190,
            raioMax: 325,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.28,
            corNucleo: "#fef3c7",
            corAura: "#f59e0b"
        },
        ice_claw_ray: {
            id: "ice_claw_ray",
            nome: "ICE CLAW RAY",
            slot: "especial",
            tipo: "perfurante",
            tier: 3,
            danoBase: 20,
            penetracaoDefesa: 0.44,
            larguraFina: 13,
            velocidadeExtensao: 5400,
            custoKi: 42,
            cooldown: 1.4,
            corNucleo: "#e0f2fe",
            corAura: "#38bdf8"
        },
        absolute_zero_eis: {
            id: "absolute_zero_eis",
            nome: "ABSOLUTE ZERO",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 32,
            raioBase: 185,
            raioMax: 315,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.28,
            corNucleo: "#ecfeff",
            corAura: "#06b6d4"
        },
        dragon_thunder: {
            id: "dragon_thunder",
            nome: "DRAGON THUNDER",
            slot: "especial",
            tipo: "perfurante",
            tier: 4,
            danoBase: 22,
            penetracaoDefesa: 0.46,
            larguraFina: 14,
            velocidadeExtensao: 5500,
            custoKi: 44,
            cooldown: 1.45,
            corNucleo: "#f3e8ff",
            corAura: "#9333ea"
        },
        minus_energy_power_ball: {
            id: "minus_energy_power_ball",
            nome: "MINUS ENERGY POWER BALL",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 36,
            raioExplosao: 245,
            custoKi: 50,
            cooldown: 4.2,
            tempoCargaMax: 1.35,
            velocidade: 600,
            corNucleo: "#ef4444",
            corAura: "#1e1b4b"
        },

        // --- v15.0 (FILMES & ESPECIAIS — 8 NOVOS LUTADORES) ---
        final_spirit_cannon: {
            id: "final_spirit_cannon",
            nome: "FINAL SPIRIT CANNON",
            slot: "especial",
            tipo: "esfera",
            tier: 4,
            danoBase: 21,
            raioExplosao: 175,
            custoKi: 44,
            cooldown: 1.4,
            velocidade: 860,
            raio: 25,
            corNucleo: "#e0f2fe",
            corAura: "#06b6d4"
        },
        riot_javelin_ultima: {
            id: "riot_javelin_ultima",
            nome: "RIOT JAVELIN ULTIMA",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 33,
            larguraFeixe: 36,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.28,
            corNucleo: "#fef08a",
            corAura: "#0284c7"
        },
        kill_driver: {
            id: "kill_driver",
            nome: "KILL DRIVER",
            slot: "especial",
            tipo: "esfera",
            tier: 4,
            danoBase: 21,
            raioExplosao: 175,
            custoKi: 44,
            cooldown: 1.4,
            velocidade: 840,
            raio: 25,
            corNucleo: "#fbcfe8",
            corAura: "#9f1239"
        },
        meteor_burst_turles: {
            id: "meteor_burst_turles",
            nome: "METEOR BURST",
            slot: "ultimate",
            tipo: "explosao_area",
            tier: 5,
            danoBase: 33,
            raioBase: 185,
            raioMax: 315,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.28,
            corNucleo: "#fda4af",
            corAura: "#881337"
        },
        lock_on_buster_metal: {
            id: "lock_on_buster_metal",
            nome: "LOCK-ON BUSTER",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 34,
            larguraFeixe: 38,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.30,
            corNucleo: "#d1fae5",
            corAura: "#10b981"
        },
        silent_assassin_13: {
            id: "silent_assassin_13",
            nome: "SILENT ASSASSIN 13",
            slot: "especial",
            tipo: "perfurante",
            tier: 4,
            danoBase: 20,
            penetracaoDefesa: 0.44,
            larguraFina: 13,
            velocidadeExtensao: 5400,
            custoKi: 42,
            cooldown: 1.4,
            corNucleo: "#e0f2fe",
            corAura: "#0284c7"
        },
        ss_deadly_bomber: {
            id: "ss_deadly_bomber",
            nome: "S.S. DEADLY BOMBER",
            slot: "ultimate",
            tipo: "esfera",
            tier: 5,
            danoBase: 35,
            raioExplosao: 230,
            teleguiadaForte: true,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.32,
            velocidade: 650,
            corNucleo: "#fecaca",
            corAura: "#dc2626"
        },
        energy_blade_14: {
            id: "energy_blade_14",
            nome: "ENERGY BLADE 14",
            slot: "especial",
            tipo: "cortante",
            tier: 4,
            danoBase: 21,
            ignoraGuardaPct: 0.55,
            penetracaoDefesa: 0.55,
            custoKi: 44,
            cooldown: 1.45,
            velocidade: 880,
            raio: 26,
            formaProjetil: "onda_lamina",
            corNucleo: "#dcfce7",
            corAura: "#22c55e"
        },
        mega_buster_14: {
            id: "mega_buster_14",
            nome: "MEGA BUSTER 14",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 32,
            larguraFeixe: 36,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.28,
            corNucleo: "#bbf7d0",
            corAura: "#16a34a"
        },
        murder_ball_15: {
            id: "murder_ball_15",
            nome: "MURDER BALL 15",
            slot: "especial",
            tipo: "esfera",
            tier: 3,
            danoBase: 20,
            raioExplosao: 165,
            custoKi: 42,
            cooldown: 1.35,
            velocidade: 850,
            raio: 24,
            corNucleo: "#f3e8ff",
            corAura: "#9333ea"
        },
        cyber_laser_barrage_15: {
            id: "cyber_laser_barrage_15",
            nome: "CYBER LASER BARRAGE",
            slot: "ultimate",
            tipo: "rajada_rapida",
            tier: 5,
            danoBase: 31,
            danoTotalBarrage: true,
            qtdProjeteis: 7,
            projeteis: 7,
            intervaloDisparo: 0.06,
            velocidade: 890,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.18,
            corNucleo: "#ffedd5",
            corAura: "#f97316"
        },
        grand_smasher: {
            id: "grand_smasher",
            nome: "GRAND SMASHER",
            slot: "especial",
            tipo: "esfera",
            tier: 4,
            danoBase: 22,
            raioExplosao: 180,
            custoKi: 44,
            cooldown: 1.45,
            velocidade: 840,
            raio: 26,
            corNucleo: "#d1fae5",
            corAura: "#10b981"
        },
        galactic_tyrant_buster: {
            id: "galactic_tyrant_buster",
            nome: "GALACTIC TYRANT BUSTER",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 35,
            larguraFeixe: 40,
            custoKi: 50,
            cooldown: 4.1,
            tempoCargaMax: 1.32,
            corNucleo: "#dcfce7",
            corAura: "#22c55e"
        },
        brave_sword_slash: {
            id: "brave_sword_slash",
            nome: "BRAVE SWORD SLASH",
            slot: "especial",
            tipo: "cortante",
            tier: 4,
            danoBase: 21,
            ignoraGuardaPct: 0.55,
            penetracaoDefesa: 0.55,
            custoKi: 43,
            cooldown: 1.4,
            velocidade: 890,
            raio: 27,
            formaProjetil: "onda_lamina",
            somEspada: true,
            corNucleo: "#fef9c3",
            corAura: "#eab308"
        },
        brave_cannon_tapion: {
            id: "brave_cannon_tapion",
            nome: "BRAVE CANNON",
            slot: "ultimate",
            tipo: "feixe",
            tier: 5,
            danoBase: 32,
            larguraFeixe: 34,
            custoKi: 50,
            cooldown: 4.0,
            tempoCargaMax: 1.26,
            corNucleo: "#fef9c3",
            corAura: "#f59e0b"
        }
    };

    /**
     * Fichas de Raças padronizadas com valores em pontos fixos.
     */
    const RACAS = {
        saiyajin: {
            id: "saiyajin",
            tag: "SAIYAJIN",
            nomeExibicao: "GUERREIRO SAIYAJIN",
            vidaMax: 100,
            kiMax: 100,
            kiRegenCarga: 38,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 100,
            defesaDelay: 1.8,
            defesaRegen: 18,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "projetil",
            corAura: "#38bdf8",
            corEnergia: "#38bdf8",
            corEnergiaNucleo: "#f0f9ff",
            corTraje: "#f97316",
            corDetalhe: "#1d4ed8",
            corFaixa: "#eab308",
            corPele: "#f7c797",
            corCabelo: "#111827",
            estiloCabelo: "saiyajin",
            estiloRacial: {
                personalidadeIA: "fervor",
                investidaFinalJ: true,
                tremorCargaHpRatio: 0.50,
                fervorKiComboBonus: 2
            },
            passivaConfig: {
                limiar1: 0.50,
                danoBonus1: 0.06,
                limiar2: 0.25,
                danoBonus2: 0.12,
                cargaKiMult2: 1.15
            },
            passiva: {
                nome: "Zenkai",
                descricaoCurta: "Zenkai: <50% +6% Dano | <25% +12% Dano & +15% Ki"
            }
        },
        majin: {
            id: "majin",
            tag: "MAJIN",
            nomeExibicao: "RIVAL MAJIN",
            vidaMax: 100,
            kiMax: 115,
            kiRegenCarga: 35,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 100,
            defesaDelay: 1.5,
            defesaRegen: 20,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "elastico",
            corAura: "#c084fc",
            corEnergia: "#ec4899",
            corEnergiaNucleo: "#fdf2f8",
            corTraje: "#18181b",
            corDetalhe: "#9333ea",
            corFaixa: "#f472b6",
            corPele: "#f9a8d4",
            corCabelo: "#db2777",
            estiloCabelo: "majin",
            estiloRacial: {
                personalidadeIA: "caotico",
                quiqueElasticoRecMult: 0.85
            },
            passivaConfig: {
                delaySemDano: 2.8,
                kiMinRatio: 0.30,
                regenHpPorSeg: 2.0,
                tetoHpPorLuta: 20
            },
            passiva: {
                nome: "Corpo Regenerativo",
                descricaoCurta: "Regen: 2.8s s/ dano & Ki>30% (+2.0 HP/s, máx 20)"
            }
        },
        namekuseijin: {
            id: "namekuseijin",
            tag: "NAMEK",
            nomeExibicao: "GUERREIRO NAMEK",
            vidaMax: 105,
            kiMax: 110,
            kiRegenCarga: 42,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 115,
            defesaDelay: 1.2,
            defesaRegen: 26,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "projetil",
            corAura: "#4ade80",
            corEnergia: "#22c55e",
            corEnergiaNucleo: "#f0fdf4",
            corTraje: "#581c87",
            corDetalhe: "#f8fafc",
            corFaixa: "#dc2626",
            corPele: "#4ade80",
            corCabelo: "#16a34a",
            estiloCabelo: "namekuseijin",
            estiloRacial: {
                personalidadeIA: "disciplinado",
                alcanceAgarraoMult: 1.35
            },
            passivaConfig: {
                limiarHpRatio: 0.35,
                curaInstantanea: 12
            },
            passiva: {
                nome: "Regeneração Namekuseijin",
                descricaoCurta: "1x/luta <35% HP: +12 HP & zera Guard Decay"
            }
        },
        androide: {
            id: "androide",
            tag: "ANDROIDE",
            nomeExibicao: "ANDROIDE DE COMBATE",
            vidaMax: 100,
            kiMax: 120,
            kiRegenCarga: 28,
            kiRegenPassivo: 4.8,
            passivaKiAoDano: 0,
            imuneDrenoKi: true,
            defesaMax: 122,
            defesaDelay: 2.0,
            defesaRegen: 15,
            reducaoDanoDefesa: 0.80,
            defesaExaustaoMin: 40,
            tipoK: "projetil",
            corAura: "#38bdf8",
            corEnergia: "#06b6d4",
            corEnergiaNucleo: "#ecfeff",
            corTraje: "#1e293b",
            corDetalhe: "#94a3b8",
            corFaixa: "#f59e0b",
            corPele: "#f1d2b6",
            corCabelo: "#0f172a",
            estiloCabelo: "rival",
            estiloRacial: {
                personalidadeIA: "eficiente",
                barreiraCineticaParry: true,
                parryEnergiaKiBonus: 10,
                parryEnergiaDefBonus: 8,
                sobrecargaEspacoDefRegen: 9
            },
            passiva: {
                nome: "Reator de Energia Infinita",
                descricaoCurta: "Ki +4.8/s | Escudo 80% | Imune a Dreno de Ki"
            }
        },
        freeza: {
            id: "freeza",
            tag: "ICEJIN",
            nome: "Icejin / Clã do Freeza",
            nomeExibicao: "ICEJIN / CLÃ DO FREEZA",
            vidaMax: 102,
            kiMax: 110,
            kiRegenCarga: 36,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 102,
            defesaDelay: 1.6,
            defesaRegen: 19,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "death_beam",
            corAura: "#c084fc",
            corEnergia: "#a855f7",
            corEnergiaNucleo: "#fdf4ff",
            corTraje: "#f8fafc",
            corDetalhe: "#7e22ce",
            corFaixa: "#eab308",
            corPele: "#e2e8f0",
            corCabelo: "#7e22ce",
            estiloCabelo: "freeza",
            estiloRacial: {
                personalidadeIA: "arrogante",
                chicoteCaudaFinalJ: true,
                alcanceFinalJMult: 1.18,
                empurraoDeathBeamDist: 460
            },
            passivaConfig: {
                limiarHpRatio: 0.25,
                reducaoDano: 0.15,
                invulnSobrevivencia: 0.40
            },
            passiva: {
                nome: "Sobrevivência Imperial",
                descricaoCurta: "Sobrevivência: <25% HP -15% Dano | 1x/luta resiste c/ 1 HP"
            }
        },
        humano: {
            id: "humano",
            tag: "HUMANO",
            nome: "Humanos",
            nomeExibicao: "GUERREIRO HUMANO",
            vidaMax: 98,
            kiMax: 105,
            kiRegenCarga: 40,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 110,
            defesaDelay: 1.35,
            defesaRegen: 23,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "projetil",
            corAura: "#38bdf8",
            corEnergia: "#38bdf8",
            corEnergiaNucleo: "#f0f9ff",
            corTraje: "#f97316",
            corDetalhe: "#1d4ed8",
            corFaixa: "#0f172a",
            corPele: "#f7c797",
            corCabelo: "#111827",
            estiloCabelo: "humano",
            estiloRacial: {
                personalidadeIA: "cauteloso",
                zanzokenDuracao: 0.45,
                curvaKMult: 1.35,
                instintoContraBonus: 0.08,
                instintoRecuoVelMult: 1.06
            },
            passivaConfig: {
                teleporteCustoMult: 0.85,
                parryJanela: 0.18
            },
            passiva: {
                nome: "Mestria Técnica",
                descricaoCurta: "Mestria: Teleporte [L] -15% Ki | Parry Perfeito 180ms"
            }
        },
        demonio: {
            id: "demonio",
            tag: "DEMÔNIO",
            nome: "Demônios",
            nomeExibicao: "DEMÔNIO DO REINO SOMBRIO",
            vidaMax: 105,
            kiMax: 105,
            kiRegenCarga: 35,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 110,
            defesaDelay: 1.6,
            defesaRegen: 19,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "projetil_sombrio",
            corAura: "#a855f7",
            corEnergia: "#9333ea",
            corEnergiaNucleo: "#f5d0fe",
            corTraje: "#0ea5e9",
            corDetalhe: "#f8fafc",
            corFaixa: "#eab308",
            corPele: "#dc2626",
            corCabelo: "#f8fafc",
            estiloCabelo: "demonio",
            estiloRacial: {
                personalidadeIA: "predador",
                corteSombrioArcoMult: 1.20,
                teleporteSombrioVisual: true
            },
            passivaConfig: {
                corrupcaoDuracao: 3.5,
                corrupcaoRegenMult: 0.60,
                danoGuardaExtraK: 3
            },
            passiva: {
                nome: "Energia Sombria",
                descricaoCurta: "Sombria: 4º J, U e I corrompem guarda (-40% regen 3.5s)"
            }
        },
        shin_jin: {
            id: "shin_jin",
            tag: "SHIN-JIN",
            nome: "Shin-jin / Kais",
            nomeExibicao: "SHIN-JIN / KAIOHSHIN",
            vidaMax: 95,
            kiMax: 120,
            kiRegenCarga: 44,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 115,
            defesaDelay: 1.3,
            defesaRegen: 24,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "projetil",
            corAura: "#fde047",
            corEnergia: "#38bdf8",
            corEnergiaNucleo: "#fef9c3",
            corTraje: "#1d4ed8",
            corDetalhe: "#eab308",
            corFaixa: "#f59e0b",
            corPele: "#d8b4fe",
            corCabelo: "#f8fafc",
            estiloCabelo: "shin_jin",
            estiloRacial: {
                personalidadeIA: "sereno",
                kaiTeleporteCustoMult: 0.88,
                ondaEspiritualU: true
            },
            passivaConfig: {
                cargaKiMult: 1.15,
                imuneCegueira: true,
                limiarHpRatio: 0.30,
                curaPctBarra: 0.10,
                curaMinima: 10
            },
            passiva: {
                nome: "Serenidade Divina",
                descricaoCurta: "Serenidade: +15% Ki | Imune Cegueira | 1x <30% HP: +10 HP"
            }
        },
        hakaishin: {
            id: "hakaishin",
            tag: "HAKAISHIN",
            nome: "Deuses da Destruição",
            nomeExibicao: "DEUS DA DESTRUIÇÃO",
            vidaMax: 104,
            kiMax: 115,
            kiRegenCarga: 38,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 115,
            defesaDelay: 1.5,
            defesaRegen: 20,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "hakai_orb",
            corAura: "#9333ea",
            corEnergia: "#a855f7",
            corEnergiaNucleo: "#f5d0fe",
            corTraje: "#1e3a8a",
            corDetalhe: "#eab308",
            corFaixa: "#38bdf8",
            corPele: "#a78bfa",
            corCabelo: "#7c3aed",
            estiloCabelo: "hakaishin",
            estiloRacial: {
                personalidadeIA: "soberano",
                hakaiAuraAnulaK: true
            },
            passivaConfig: {
                penetracaoBonusI: 0.25,
                erosaoDuracao: 2.5,
                erosaoDanoMult: 1.08,
                hakaiOrbDano: 6,
                hakaiOrbGuarda: 11,
                hakaiOrbPenetracao: 0.25
            },
            passiva: {
                nome: "Aura da Destruição",
                descricaoCurta: "Hakai: +25% Penet. [I] | 4º J/U: Erosão +8% Dano (2.5s)"
            }
        },
        anjo: {
            id: "anjo",
            tag: "ANJO",
            nome: "Anjos",
            nomeExibicao: "ANJO GUIA",
            vidaMax: 90,
            kiMax: 125,
            kiRegenCarga: 45,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 120,
            defesaDelay: 1.25,
            defesaRegen: 26,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "projetil",
            corAura: "#7dd3fc",
            corEnergia: "#38bdf8",
            corEnergiaNucleo: "#f8fafc",
            corTraje: "#7f1d1d",
            corDetalhe: "#111827",
            corFaixa: "#38bdf8",
            corPele: "#bae6fd",
            corCabelo: "#f8fafc",
            estiloCabelo: "anjo",
            estiloRacial: {
                personalidadeIA: "angelical",
                teleporteCustoMult: 0.80,
                autoDodgeKiCost: 8,
                autoDodgeCooldown: 1.8
            },
            passivaConfig: {
                autoDodgeKiCost: 8,
                autoDodgeCooldown: 1.8,
                autoDodgeInvuln: 0.22
            },
            passiva: {
                nome: "Instinto Angelical",
                descricaoCurta: "Instinto: Esquiva auto em LIVRE (-8 Ki, CD 1.8s) | TP -20% Ki"
            }
        },
        tsufurujin: {
            id: "tsufurujin",
            tag: "TSUFURUJIN",
            nome: "Tsufurujins",
            nomeExibicao: "GUERREIRO TSUFURUJIN",
            vidaMax: 105,
            kiMax: 115,
            kiRegenCarga: 37,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 110,
            defesaDelay: 1.5,
            defesaRegen: 21,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            tipoK: "projetil",
            corAura: "#dc2626",
            corEnergia: "#ef4444",
            corEnergiaNucleo: "#fef08a",
            corTraje: "#18181b",
            corDetalhe: "#eab308",
            corFaixa: "#dc2626",
            corPele: "#cbd5e1",
            corCabelo: "#f8fafc",
            estiloCabelo: "tsufurujin",
            estiloRacial: {
                personalidadeIA: "vingativo",
                curvaKMult: 1.25,
                drenoKiAlvo: 8,
                ganhoKiParasita: 6,
                bonusContraSaiyajin: 0.08
            },
            passivaConfig: {
                drenoKiAlvo: 8,
                ganhoKiParasita: 6,
                bonusContraSaiyajin: 0.08
            },
            passiva: {
                nome: "Parasita & Ódio Saiyajin",
                descricaoCurta: "Parasita: 4º J/U/I drena 8 Ki (+6 Ki) | +8% Dano vs Saiyajin"
            }
        },
        mutante_galactico: {
            id: "mutante_galactico",
            tag: "MUTANTE",
            nome: "Mutante Galáctico",
            nomeExibicao: "MUTANTE GALÁCTICO",
            vidaMax: 102,
            hpMax: 102,
            kiMax: 110,
            kiRegenCarga: 38,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 105,
            defesaDelay: 1.5,
            defesaRegen: 20,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            velMod: 1.04,
            kiCargaMod: 1.05,
            tipoK: "padrao",
            corAura: "#a855f7",
            corEnergia: "#c084fc",
            corEnergiaNucleo: "#faf5ff",
            corTraje: "#f8fafc",
            corDetalhe: "#1e293b",
            corFaixa: "#eab308",
            corPele: "#a855f7",
            corCabelo: "#1e293b",
            estiloCabelo: "mutante_galactico",
            estiloRacial: {
                personalidadeIA: "esquadrao",
                aliadoVivoKiCargaMult: 1.10,
                encadeadoDanoBonus: 0.08
            },
            passivaConfig: {
                aliadoVivoKiCargaMult: 1.10,
                encadeadoDanoBonus: 0.08
            },
            passiva: {
                nome: "Formação de Elite",
                descricaoCurta: "Formação: +10% Ki c/ aliado vivo | +8% Dano pós-TP [L] ou Cancel (J->I/U)"
            }
        },
        dragao_maligno: {
            id: "dragao_maligno",
            tag: "DRAGÃO",
            nome: "Dragão Maligno",
            nomeExibicao: "DRAGÃO MALIGNO",
            vidaMax: 106,
            hpMax: 106,
            kiMax: 110,
            kiRegenCarga: 38,
            kiRegenPassivo: 0,
            passivaKiAoDano: 0,
            defesaMax: 108,
            defesaDelay: 1.5,
            defesaRegen: 20,
            reducaoDanoDefesa: 0.75,
            defesaExaustaoMin: 40,
            velMod: 1.03,
            kiCargaMod: 1.04,
            tipoK: "padrao",
            corAura: "#9333ea",
            corEnergia: "#c084fc",
            corEnergiaNucleo: "#f3e8ff",
            corTraje: "#334155",
            corDetalhe: "#a855f7",
            corFaixa: "#dc2626",
            corPele: "#e2e8f0",
            corCabelo: "#0f172a",
            estiloCabelo: "dragao_maligno",
            estiloRacial: {
                personalidadeIA: "negativo",
                negativeEnergyDur: 3.0,
                negativeEnergyKiRegenMult: 0.75
            },
            passivaConfig: {
                negativeEnergyDur: 3.0,
                negativeEnergyKiRegenMult: 0.75,
                gtCorruptDanoBonus: 0.10,
                gtCorruptDanoDur: 6.0
            },
            passiva: {
                nome: "Energia Negativa",
                descricaoCurta: "U/I aplicam -25% carga Ki (3s) | Imune dreno GT & +10% Dano (6s) c/ Esferas"
            }
        }
    };

    /**
     * Classes de Combate definitivas com multiplicadores sobre a Raça.
     */
    const CLASSES = {
        duelista: {
            id: "duelista",
            nome: "DUELISTA",
            hp: 0.85,
            def: 0.85,
            defRegen: 0.95,
            defDelay: 1.00,
            danoGuardaRecebido: 1.05,
            vel: 1.13,
            velCombo: 1.12,
            danoFisico: 0.92,
            danoGuardaU: 0.90,
            cdU: 1.00,
            danoEnergia: 0.90,
            custoKi: 1.00,
            custoTeleporte: 0.85,
            knockbackRecebido: 1.15,
            cdParry: 1.00,
            parryKi: 8,
            parryDef: 0
        },
        guerreiro: {
            id: "guerreiro",
            nome: "GUERREIRO",
            hp: 1.05,
            def: 1.05,
            defRegen: 1.00,
            defDelay: 1.00,
            danoGuardaRecebido: 1.00,
            vel: 0.98,
            velCombo: 1.00,
            danoFisico: 1.10,
            danoGuardaU: 1.05,
            cdU: 1.00,
            danoEnergia: 1.00,
            custoKi: 1.00,
            custoTeleporte: 1.00,
            knockbackRecebido: 0.95,
            cdParry: 1.00,
            parryKi: 8,
            parryDef: 0
        },
        mago: {
            id: "mago",
            nome: "MAGO DE KI",
            hp: 0.90,
            def: 0.90,
            defRegen: 0.90,
            defDelay: 1.00,
            danoGuardaRecebido: 1.05,
            vel: 0.95,
            velCombo: 0.95,
            danoFisico: 0.80,
            danoGuardaU: 0.85,
            cdU: 1.10,
            danoEnergia: 1.25,
            custoKi: 0.80,
            custoTeleporte: 1.00,
            knockbackRecebido: 1.10,
            cdParry: 1.00,
            parryKi: 8,
            parryDef: 0
        },
        juggernaut: {
            id: "juggernaut",
            nome: "JUGGERNAUT",
            hp: 1.20,
            def: 1.20,
            defRegen: 1.00,
            defDelay: 0.75,
            danoGuardaRecebido: 0.70,
            vel: 0.90,
            velCombo: 0.96,
            danoFisico: 1.28,
            danoGuardaU: 1.25,
            cdU: 0.70,
            danoEnergia: 0.90,
            custoKi: 1.20,
            custoTeleporte: 1.25,
            knockbackRecebido: 0.70,
            cdParry: 1.00,
            parryKi: 8,
            parryDef: 0
        },
        tatico: {
            id: "tatico",
            nome: "TÁTICO",
            hp: 1.00,
            def: 1.15,
            defRegen: 1.30,
            defDelay: 1.00,
            danoGuardaRecebido: 0.95,
            vel: 1.02,
            velCombo: 1.05,
            danoFisico: 1.02,
            danoGuardaU: 1.05,
            cdU: 0.95,
            danoEnergia: 1.05,
            custoKi: 0.95,
            custoTeleporte: 0.90,
            knockbackRecebido: 0.95,
            cdParry: 0.70,
            parryKi: 14,
            parryDef: 10
        }
    };

    const ARENAS = {
        tenkaichi: {
            id: "tenkaichi",
            nome: "Tenkaichi Budokai",
            subtitulo: "Torneio Mundial",
            corChip: "#38bdf8",
            skyStops: ["#0b3d91", "#2589e6", "#a5e1ff"],
            sunColor: "rgba(255, 253, 232, 0.96)",
            glowColor: "rgba(254, 240, 138, 0.44)",
            cloudColor: "rgba(255, 255, 255, 0.9)",
            cloudShadow: "#bae6fd",
            farMountainColor: "#3b8268",
            farMountainShadow: "#285e4b",
            midPillarColor: "#e7dfd1",
            midPillarShadow: "#b8ae9c",
            groundTop: "#f5efe6",
            groundMid: "#e2d7c5",
            groundBot: "#cbbca4",
            groundRim: "#dc2626",
            rockColor: "#94a3b8",
            craterColor: "#57534e"
        },
        namekusei: {
            id: "namekusei",
            nome: "Namekusei",
            subtitulo: "Planeta Namekusei",
            corChip: "#2dd4bf",
            skyStops: ["#0d4f4f", "#14b8a6", "#a7f3d0"],
            sunColor: "rgba(236, 253, 245, 0.96)",
            glowColor: "rgba(110, 231, 183, 0.45)",
            cloudColor: "rgba(236, 253, 245, 0.88)",
            cloudShadow: "#6ee7b7",
            farMountainColor: "#115e59",
            farMountainShadow: "#0f3f3c",
            midPillarColor: "#0f766e",
            midPillarShadow: "#134e4a",
            groundTop: "#10b981",
            groundMid: "#059669",
            groundBot: "#047857",
            groundRim: "#6ee7b7",
            rockColor: "#1e6b65",
            craterColor: "#064e3b"
        },
        vale_rochoso: {
            id: "vale_rochoso",
            nome: "Vale Rochoso",
            subtitulo: "Terra Devastada",
            corChip: "#fb923c",
            skyStops: ["#1e1b4b", "#c2410c", "#fbbf24"],
            sunColor: "rgba(255, 247, 214, 0.96)",
            glowColor: "rgba(251, 146, 60, 0.46)",
            cloudColor: "rgba(254, 215, 170, 0.85)",
            cloudShadow: "#ea580c",
            farMountainColor: "#59475d",
            farMountainShadow: "#3b2c3f",
            midPillarColor: "#9a5b3c",
            midPillarShadow: "#5e331e",
            groundTop: "#b87a44",
            groundMid: "#8e582e",
            groundBot: "#5c361a",
            groundRim: "#d99a5b",
            rockColor: "#78492a",
            craterColor: "#3e2210"
        },
        sala_tempo: {
            id: "sala_tempo",
            nome: "Sala do Tempo",
            subtitulo: "Horizonte Infinito",
            corChip: "#e2e8f0",
            skyStops: ["#dbeafe", "#eff6ff", "#ffffff"],
            sunColor: "rgba(255, 255, 255, 0.95)",
            glowColor: "rgba(191, 219, 254, 0.4)",
            cloudColor: "rgba(255, 255, 255, 0.7)",
            cloudShadow: "#dbeafe",
            farMountainColor: "#e2e8f0",
            farMountainShadow: "#cbd5e1",
            midPillarColor: "#f1f5f9",
            midPillarShadow: "#cbd5e1",
            groundTop: "#f8fafc",
            groundMid: "#e2e8f0",
            groundBot: "#cbd5e1",
            groundRim: "#94a3b8",
            rockColor: "#cbd5e1",
            craterColor: "#94a3b8"
        },
        namekusei_chamas: {
            id: "namekusei_chamas",
            nome: "Namekusei em Chamas",
            subtitulo: "5 Minutos para a Explosão",
            corChip: "#ef4444",
            skyStops: ["#1a0524", "#7f1d1d", "#ea580c"],
            sunColor: "rgba(254, 215, 170, 0.92)",
            glowColor: "rgba(239, 68, 68, 0.50)",
            cloudColor: "rgba(74, 25, 44, 0.88)",
            cloudShadow: "#2e1065",
            farMountainColor: "#451a2b",
            farMountainShadow: "#250c18",
            midPillarColor: "#3b1c26",
            midPillarShadow: "#1f0d14",
            groundTop: "#332226",
            groundMid: "#24161a",
            groundBot: "#140a0d",
            groundRim: "#f97316",
            rockColor: "#442c30",
            craterColor: "#ea580c"
        },
        jogos_cell: {
            id: "jogos_cell",
            nome: "Arena dos Jogos de Cell",
            subtitulo: "Ringue de Pedra Perfeito",
            corChip: "#38bdf8",
            skyStops: ["#075985", "#0ea5e9", "#bae6fd"],
            sunColor: "rgba(255, 253, 232, 0.96)",
            glowColor: "rgba(254, 240, 138, 0.40)",
            cloudColor: "rgba(255, 255, 255, 0.92)",
            cloudShadow: "#bae6fd",
            farMountainColor: "#78716c",
            farMountainShadow: "#57534e",
            midPillarColor: "#a88664",
            midPillarShadow: "#785a3d",
            groundTop: "#d6d3d1",
            groundMid: "#a8a29e",
            groundBot: "#78716c",
            groundRim: "#e7e5e4",
            rockColor: "#8c7a6b",
            craterColor: "#44403c"
        },
        planeta_supremo: {
            id: "planeta_supremo",
            nome: "Planeta Supremo",
            subtitulo: "Mundo Sagrado dos Kaiohshins",
            corChip: "#c084fc",
            skyStops: ["#581c87", "#c06c9b", "#fde68a"],
            sunColor: "rgba(255, 251, 235, 0.96)",
            glowColor: "rgba(251, 191, 36, 0.46)",
            cloudColor: "rgba(253, 244, 255, 0.88)",
            cloudShadow: "#e9d5ff",
            farMountainColor: "#6d28d9",
            farMountainShadow: "#4c1d95",
            midPillarColor: "#8b5cf6",
            midPillarShadow: "#5b21b6",
            groundTop: "#10b981",
            groundMid: "#059669",
            groundBot: "#065f46",
            groundRim: "#facc15",
            rockColor: "#7c3aed",
            craterColor: "#064e3b"
        },
        torneio_poder: {
            id: "torneio_poder",
            nome: "Arena do Torneio do Poder",
            subtitulo: "Reino do Vazio • Katchi-Katchin",
            corChip: "#a855f7",
            skyStops: ["#07051a", "#1e1042", "#0f3d3e"],
            sunColor: "rgba(167, 243, 208, 0.92)",
            glowColor: "rgba(168, 85, 247, 0.48)",
            cloudColor: "rgba(196, 181, 253, 0.45)",
            cloudShadow: "#312e81",
            farMountainColor: "#312e81",
            farMountainShadow: "#1e1b4b",
            midPillarColor: "#4c1d95",
            midPillarShadow: "#2e1065",
            groundTop: "#64748b",
            groundMid: "#475569",
            groundBot: "#334155",
            groundRim: "#34d399",
            rockColor: "#475569",
            craterColor: "#1e293b"
        }
    };

    /**
     * Elenco de Personagens organizados por Raça com habilidades próprias e silhueta/linhagem.
     */
    const PERSONAGENS = [
        // Saiyajins
        {
            id: "goku_jovem",
            nome: "Goku (Clássico)",
            saga: "Clássico",
            propulsaoAerea: "nuvem_voadora",
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "kamehameha",
            ultimateId: "janken_impacto",
            silhueta: "pequeno",
            linhagem: "saiyajin",
            corPrimaria: "#f97316",
            corSecundaria: "#1d4ed8",
            corCabelo: "#111827"
        },
        {
            id: "goku_inicio",
            nome: "Goku (Saga Saiyajin)",
            saga: "Saga Saiyajin",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "kamehameha",
            ultimateId: "genki_dama",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#f97316",
            corSecundaria: "#1d4ed8",
            corCabelo: "#111827"
        },
        {
            id: "goku_meio",
            nome: "Goku (Saga Freeza)",
            saga: "Saga Freeza",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "kamehameha",
            ultimateId: "genki_dama",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#f97316",
            corSecundaria: "#1d4ed8",
            corCabelo: "#111827"
        },
        {
            id: "goku_fim",
            nome: "Goku (Saga Majin Buu)",
            saga: "Saga Majin Buu",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "kamehameha",
            ultimateId: "genki_dama",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#f97316",
            corSecundaria: "#1d4ed8",
            corCabelo: "#111827"
        },
        {
            id: "gohan_jovem",
            nome: "Gohan (Saga Cell)",
            saga: "Saga Cell",
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "masenko",
            ultimateId: "kamehameha_pai_filho",
            silhueta: "pequeno",
            linhagem: "saiyajin",
            corPrimaria: "#6b21a8",
            corSecundaria: "#f8fafc",
            corCabelo: "#111827"
        },
        {
            id: "gohan_adulto",
            nome: "Gohan (Saga Majin Buu)",
            saga: "Saga Majin Buu",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "masenko",
            ultimateId: "kamehameha",
            silhueta: "esbelto",
            linhagem: "saiyajin",
            corPrimaria: "#7e22ce",
            corSecundaria: "#dc2626",
            corCabelo: "#111827"
        },
        {
            id: "vegeta_scouter",
            nome: "Vegeta (Saga Saiyajin)",
            saga: "Saga Saiyajin",
            racaId: "saiyajin",
            classeId: "mago",
            especialId: "galick_ho",
            ultimateId: "explosao_galick",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#1e3a8a",
            corSecundaria: "#f8fafc",
            corCabelo: "#0f172a"
        },
        {
            id: "vegeta_z",
            nome: "Vegeta (Saga Cell/Buu)",
            saga: "Saga Cell/Buu",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "rajada_vegeta",
            ultimateId: "explosao_final",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#1e3a8a",
            corSecundaria: "#f8fafc",
            corCabelo: "#0f172a"
        },
        {
            id: "broly",
            nome: "Broly",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "galick_ho",
            ultimateId: "super_esfera",
            silhueta: "esbelto",
            linhagem: "saiyajin",
            corPrimaria: "#6d28d9",
            corSecundaria: "#22c55e",
            corCabelo: "#14532d"
        },
        {
            id: "raditz",
            nome: "Raditz",
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "double_sunday",
            ultimateId: "saturday_crush",
            silhueta: "padrao",
            cabeloLongo: true,
            linhagem: "saiyajin",
            corPrimaria: "#18181b",
            corSecundaria: "#78350f",
            corCabelo: "#0f172a"
        },
        {
            id: "nappa",
            nome: "Nappa",
            racaId: "saiyajin",
            classeId: "juggernaut",
            especialId: "bomber_dx",
            ultimateId: "break_cannon",
            silhueta: "gigante",
            escalaBase: 1.15,
            linhagem: "saiyajin",
            corPrimaria: "#18181b",
            corSecundaria: "#d97706",
            corCabelo: "#111827"
        },

        // Majins
        {
            id: "buu_gordo",
            nome: "Buu Gordo",
            racaId: "majin",
            classeId: "juggernaut",
            especialId: "energia_majin",
            ultimateId: "explosao_majin",
            silhueta: "gordo",
            linhagem: "majin",
            corPrimaria: "#18181b",
            corSecundaria: "#7e22ce",
            corCabelo: "#f472b6"
        },
        {
            id: "super_buu",
            nome: "Super Buu",
            racaId: "majin",
            classeId: "guerreiro",
            especialId: "energia_majin",
            ultimateId: "explosao_majin",
            silhueta: "esbelto",
            linhagem: "majin",
            corPrimaria: "#f8fafc",
            corSecundaria: "#18181b",
            corCabelo: "#ec4899"
        },
        {
            id: "kid_buu",
            nome: "Kid Buu",
            racaId: "majin",
            classeId: "duelista",
            especialId: "energia_majin",
            ultimateId: "super_esfera",
            silhueta: "pequeno",
            linhagem: "majin",
            corPrimaria: "#e2e8f0",
            corSecundaria: "#eab308",
            corCabelo: "#f472b6"
        },
        {
            id: "majin_kuu",
            nome: "Majin Kuu",
            racaId: "majin",
            classeId: "duelista",
            especialId: "energia_majin",
            ultimateId: "super_esfera",
            silhueta: "esbelto",
            linhagem: "majin",
            corPrimaria: "#65a30d",
            corSecundaria: "#1e293b",
            corCabelo: "#4d7c0f"
        },
        {
            id: "majin_duu",
            nome: "Majin Duu",
            racaId: "majin",
            classeId: "juggernaut",
            especialId: "energia_majin",
            ultimateId: "super_esfera",
            silhueta: "gordo",
            linhagem: "majin",
            corPrimaria: "#84cc16",
            corSecundaria: "#dc2626",
            corCabelo: "#65a30d"
        },

        // Namekuseijins
        {
            id: "piccolo",
            nome: "Piccolo",
            racaId: "namekuseijin",
            classeId: "tatico",
            especialId: "makankosappo",
            ultimateId: "bomba_energia",
            silhueta: "esbelto",
            linhagem: "namekuseijin",
            corPrimaria: "#581c87",
            corSecundaria: "#f8fafc",
            corCabelo: "#16a34a"
        },
        {
            id: "lord_slug",
            nome: "Lord Slug",
            racaId: "namekuseijin",
            classeId: "guerreiro",
            especialId: "makankosappo",
            ultimateId: "super_esfera",
            silhueta: "esbelto",
            linhagem: "namekuseijin",
            corPrimaria: "#991b1b",
            corSecundaria: "#334155",
            corCabelo: "#15803d"
        },
        {
            id: "nail",
            nome: "Nail",
            racaId: "namekuseijin",
            classeId: "tatico",
            especialId: "makankosappo",
            ultimateId: "bomba_energia",
            silhueta: "esbelto",
            linhagem: "namekuseijin",
            corPrimaria: "#1e293b",
            corSecundaria: "#e2e8f0",
            corCabelo: "#22c55e"
        },

        // Androides
        {
            id: "androide_17",
            nome: "Androide 17",
            racaId: "androide",
            classeId: "tatico",
            especialId: "canhao_androide",
            ultimateId: "bomba_energia",
            silhueta: "esbelto",
            linhagem: "androide",
            corPrimaria: "#1e293b",
            corSecundaria: "#ea580c",
            corCabelo: "#0f172a"
        },
        {
            id: "androide_18",
            nome: "Androide 18",
            racaId: "androide",
            classeId: "guerreiro",
            especialId: "canhao_duplo",
            ultimateId: "bomba_energia",
            silhueta: "esbelto",
            linhagem: "androide",
            corPrimaria: "#2563eb",
            corSecundaria: "#111827",
            corCabelo: "#facc15"
        },
        {
            id: "androide_16",
            nome: "Androide 16",
            racaId: "androide",
            classeId: "juggernaut",
            especialId: "canhao_androide",
            ultimateId: "bomba_energia",
            silhueta: "gigante",
            linhagem: "androide",
            corPrimaria: "#15803d",
            corSecundaria: "#18181b",
            corCabelo: "#ea580c"
        },
        {
            id: "cell",
            nome: "Cell",
            racaId: "androide",
            classeId: "guerreiro",
            especialId: "kamehameha_solar",
            ultimateId: "super_esfera",
            silhueta: "esbelto",
            linhagem: "cell",
            corPrimaria: "#16a34a",
            corSecundaria: "#18181b",
            corCabelo: "#14532d",
            corPele: "#22c55e"
        },

        // Icejins / Clã do Freeza
        {
            id: "freeza",
            nome: "Freeza",
            racaId: "freeza",
            classeId: "mago",
            especialId: "disco_destruidor",
            ultimateId: "supernova",
            silhueta: "pequeno",
            linhagem: "freeza",
            corPrimaria: "#f8fafc",
            corSecundaria: "#7e22ce",
            corCabelo: "#7e22ce"
        },
        {
            id: "cooler",
            nome: "Cooler",
            racaId: "freeza",
            classeId: "guerreiro",
            especialId: "raio_perfurante",
            ultimateId: "supernova_cooler",
            silhueta: "esbelto",
            linhagem: "freeza",
            corPrimaria: "#6b21a8",
            corSecundaria: "#f8fafc",
            corCabelo: "#7e22ce"
        },
        {
            id: "rei_cold",
            nome: "Rei Cold",
            racaId: "freeza",
            classeId: "juggernaut",
            especialId: "raio_imperial",
            ultimateId: "supernova_real",
            silhueta: "gigante",
            escalaBase: 1.16,
            linhagem: "freeza",
            corPrimaria: "#1e293b",
            corSecundaria: "#dc2626",
            corCabelo: "#581c87"
        },

        // Humanos
        {
            id: "kuririn",
            nome: "Kuririn",
            racaId: "humano",
            classeId: "tatico",
            especialId: "kienzan",
            ultimateId: "rajada_dispersa",
            silhueta: "pequeno",
            linhagem: "humano",
            corPrimaria: "#f97316",
            corSecundaria: "#1e3a8a",
            corCabelo: "#f7c797"
        },
        {
            id: "tenshinhan",
            nome: "Tenshinhan",
            racaId: "humano",
            classeId: "guerreiro",
            especialId: "dodonpa",
            ultimateId: "shin_kikoho",
            silhueta: "esbelto",
            linhagem: "humano",
            corPrimaria: "#15803d",
            corSecundaria: "#dc2626",
            corCabelo: "#f7c797"
        },
        {
            id: "mestre_kame",
            nome: "Mestre Kame",
            propulsaoAerea: "tartaruga_voadora",
            racaId: "humano",
            classeId: "tatico",
            especialId: "kamehameha_classico",
            ultimateId: "kamehameha_maximo",
            silhueta: "pequeno",
            linhagem: "humano",
            corPrimaria: "#f97316",
            corSecundaria: "#1d4ed8",
            corCabelo: "#f8fafc"
        },

        // Demônios
        {
            id: "dabura",
            nome: "Dabura",
            racaId: "demonio",
            classeId: "guerreiro",
            especialId: "chama_demoniaca",
            ultimateId: "explosao_sombria",
            silhueta: "esbelto",
            linhagem: "demonio",
            marcaMajin: true,
            corPrimaria: "#0284c7",
            corSecundaria: "#f8fafc",
            corCabelo: "#f8fafc",
            corPele: "#dc2626"
        },
        {
            id: "super_janemba",
            nome: "Super Janemba",
            racaId: "demonio",
            classeId: "duelista",
            especialId: "corte_dimensional",
            ultimateId: "orbe_dimensional",
            silhueta: "esbelto",
            linhagem: "demonio",
            corPrimaria: "#7e22ce",
            corSecundaria: "#be123c",
            corCabelo: "#be123c",
            corPele: "#a855f7"
        },

        // Shin-jin / Kais
        {
            id: "shin",
            nome: "Shin",
            racaId: "shin_jin",
            classeId: "tatico",
            especialId: "onda_telecinetica",
            ultimateId: "explosao_divina",
            silhueta: "pequeno",
            linhagem: "shin_jin",
            corPrimaria: "#1d4ed8",
            corSecundaria: "#eab308",
            corCabelo: "#f8fafc",
            corPele: "#d8b4fe"
        },
        {
            id: "kibito",
            nome: "Kibito",
            racaId: "shin_jin",
            classeId: "guerreiro",
            especialId: "rajada_sagrada",
            ultimateId: "esfera_sagrada",
            silhueta: "esbelto",
            linhagem: "shin_jin",
            corPrimaria: "#1e3a8a",
            corSecundaria: "#eab308",
            corCabelo: "#f8fafc",
            corPele: "#dc6868"
        },
        {
            id: "zamasu",
            nome: "Zamasu",
            racaId: "shin_jin",
            classeId: "tatico",
            especialId: "lamina_divina",
            ultimateId: "ira_divina",
            silhueta: "esbelto",
            linhagem: "shin_jin",
            corPrimaria: "#1e293b",
            corSecundaria: "#64748b",
            corCabelo: "#f8fafc",
            corPele: "#86efac"
        },

        // Deuses da Destruição
        {
            id: "beerus",
            nome: "Beerus",
            racaId: "hakaishin",
            classeId: "duelista",
            especialId: "hakai_ray",
            ultimateId: "esfera_destruicao",
            silhueta: "esbelto",
            linhagem: "hakaishin",
            corPrimaria: "#1e3a8a",
            corSecundaria: "#eab308",
            corCabelo: "#7c3aed",
            corPele: "#a78bfa"
        },
        {
            id: "toppo",
            nome: "Toppo",
            racaId: "hakaishin",
            classeId: "juggernaut",
            especialId: "justice_flash",
            ultimateId: "justice_tornado",
            silhueta: "gigante",
            linhagem: "hakaishin",
            corPrimaria: "#dc2626",
            corSecundaria: "#111827",
            corCabelo: "#f8fafc",
            corPele: "#f0b48a"
        },

        // Anjos
        {
            id: "whis",
            nome: "Whis",
            racaId: "anjo",
            classeId: "tatico",
            especialId: "sinfonia_celestial",
            ultimateId: "julgamento_cajado",
            silhueta: "esbelto",
            linhagem: "anjo",
            corPrimaria: "#7f1d1d",
            corSecundaria: "#111827",
            corCabelo: "#f8fafc",
            corPele: "#bae6fd"
        },
        {
            id: "vados",
            nome: "Vados",
            racaId: "anjo",
            classeId: "mago",
            especialId: "orbes_angelicais",
            ultimateId: "requiem_cosmico",
            silhueta: "esbelto",
            linhagem: "anjo",
            corPrimaria: "#15803d",
            corSecundaria: "#7f1d1d",
            corCabelo: "#f8fafc",
            corPele: "#bae6fd"
        },

        // Tsufurujins
        {
            id: "baby_vegeta",
            nome: "Baby Vegeta",
            racaId: "tsufurujin",
            classeId: "guerreiro",
            especialId: "final_flash_sombrio",
            ultimateId: "revenge_death_ball",
            silhueta: "padrao",
            linhagem: "tsufurujin",
            corPrimaria: "#18181b",
            corSecundaria: "#eab308",
            corCabelo: "#f8fafc",
            corPele: "#cbd5e1"
        },
        {
            id: "hatchiyack",
            nome: "Hatchiyack",
            racaId: "tsufurujin",
            classeId: "juggernaut",
            especialId: "revenger_cannon",
            ultimateId: "explosao_odio",
            silhueta: "gigante",
            escalaBase: 1.15,
            linhagem: "tsufurujin",
            corPrimaria: "#b91c1c",
            corSecundaria: "#16a34a",
            corCabelo: "#16a34a",
            corPele: "#dc2626"
        },

        // Dragon Ball Super & Super Hero (v12.5)
        {
            id: "goku_super",
            nome: "Goku (Saga Super)",
            saga: "Saga Super",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "kamehameha",
            ultimateId: "genki_dama",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#f97316",
            corSecundaria: "#2563eb",
            corCabelo: "#111827"
        },
        {
            id: "goku_ui",
            nome: "Goku (Instinto Superior)",
            saga: "Saga Super",
            racaId: "saiyajin",
            classeId: "tatico",
            especialId: "kamehameha_supremo",
            ultimateId: "genki_dama",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#1e3a8a",
            corSecundaria: "#38bdf8",
            corCabelo: "#111827"
        },
        {
            id: "vegeta_super",
            nome: "Vegeta (Saga Super)",
            saga: "Saga Super",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "galick_ho",
            ultimateId: "final_flash",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#334155",
            corSecundaria: "#2563eb",
            corCabelo: "#0f172a"
        },
        {
            id: "freeza_super",
            nome: "Freeza (Saga Super)",
            saga: "Saga Super",
            racaId: "freeza",
            classeId: "mago",
            especialId: "death_beam_barragem",
            ultimateId: "supernova",
            silhueta: "pequeno",
            linhagem: "freeza",
            corPrimaria: "#f8fafc",
            corSecundaria: "#7e22ce",
            corCabelo: "#7e22ce"
        },
        {
            id: "goku_black",
            nome: "Goku Black",
            saga: "Saga Super",
            racaId: "shin_jin",
            classeId: "duelista",
            especialId: "kamehameha",
            ultimateId: "super_esfera",
            silhueta: "padrao",
            linhagem: "shin_jin",
            corPrimaria: "#1f2937",
            corSecundaria: "#dc2626",
            corCabelo: "#111827",
            corPele: "#f7c797"
        },
        {
            id: "gohan_beast",
            nome: "Gohan Beast",
            saga: "Super Hero",
            racaId: "saiyajin",
            classeId: "juggernaut",
            especialId: "makankosappo_beast",
            ultimateId: "explosao_definitiva",
            silhueta: "esbelto",
            linhagem: "saiyajin",
            corPrimaria: "#6b21a8",
            corSecundaria: "#dc2626",
            corCabelo: "#e2e8f0"
        },
        {
            id: "jiren",
            nome: "Jiren",
            saga: "Saga Super",
            racaId: "hakaishin",
            classeId: "juggernaut",
            especialId: "power_impact",
            ultimateId: "colossal_slash",
            silhueta: "musculoso",
            linhagem: "hakaishin",
            corPrimaria: "#dc2626",
            corSecundaria: "#111827",
            corCabelo: "#94a3b8",
            corPele: "#cbd5e1"
        },

        // Fusões (v13.5)
        {
            id: "vegito_z",
            nome: "Vegito (Saga Buu)",
            saga: "Saga Majin Buu",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "espada_ki",
            ultimateId: "final_kamehameha",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#1e3a8a",
            corSecundaria: "#f97316",
            corCabelo: "#0f172a"
        },
        {
            id: "gogeta_z",
            nome: "Gogeta (Z)",
            saga: "Filmes / Fusões",
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "kamehameha",
            ultimateId: "punidor_de_almas",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#111827",
            corSecundaria: "#f59e0b",
            corCabelo: "#0f172a"
        },
        {
            id: "vegito_super",
            nome: "Vegito (Saga Super)",
            saga: "Saga Super",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "espada_ki",
            ultimateId: "final_kamehameha_divino",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#1e3a8a",
            corSecundaria: "#f97316",
            corCabelo: "#0f172a"
        },
        {
            id: "gogeta_super",
            nome: "Gogeta (Saga Super)",
            saga: "Saga Super",
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "stardust_fall",
            ultimateId: "full_force_kamehameha",
            silhueta: "padrao",
            linhagem: "saiyajin",
            corPrimaria: "#111827",
            corSecundaria: "#f59e0b",
            corCabelo: "#0f172a"
        },
        {
            id: "zamasu_fundido",
            nome: "Zamasu Fundido",
            saga: "Saga Super",
            racaId: "shin_jin",
            classeId: "mago",
            especialId: "espada_julgamento",
            ultimateId: "relampago_absolvicao",
            silhueta: "padrao",
            linhagem: "shin_jin",
            corPrimaria: "#1f2937",
            corSecundaria: "#dc2626",
            corCabelo: "#f8fafc",
            corPele: "#a7f3d0"
        },

        // Elenco Clássico, Humanos & Androides Clássicos (v13.6b)
        {
            id: "yamcha",
            nome: "Yamcha",
            saga: "Saga Saiyajin",
            racaId: "humano",
            classeId: "duelista",
            especialId: "sokidan",
            ultimateId: "neo_rogafufuken",
            silhueta: "padrao",
            linhagem: "humano",
            corPrimaria: "#ea580c",
            corSecundaria: "#1d4ed8",
            corCabelo: "#111827",
            corPele: "#f5c29b"
        },
        {
            id: "yajirobe",
            nome: "Yajirobe",
            saga: "Saga Saiyajin",
            racaId: "humano",
            classeId: "guerreiro",
            propulsaoAerea: "jetpack_capsule",
            especialId: "golpe_katana_corte",
            ultimateId: "golpe_katana_corte",
            silhueta: "robusto",
            linhagem: "humano",
            corPrimaria: "#b45309",
            corSecundaria: "#991b1b",
            corCabelo: "#0f172a",
            corPele: "#f5c29b"
        },
        {
            id: "chaos",
            nome: "Chaos",
            saga: "Saga Saiyajin",
            racaId: "humano",
            classeId: "mago",
            especialId: "dodonpa_chaos",
            ultimateId: "sacrificio_telecinetico",
            silhueta: "pequeno",
            linhagem: "humano",
            corPrimaria: "#15803d",
            corSecundaria: "#dc2626",
            corCabelo: "#111827",
            corPele: "#f8fafc"
        },
        {
            id: "tao_pai_pai",
            nome: "Tao Pai Pai",
            saga: "Dragon Ball Clássico",
            racaId: "humano",
            classeId: "duelista",
            propulsaoAerea: "pilar_voador",
            especialId: "dodonpa_tao",
            ultimateId: "super_dodonpa_cyborg",
            silhueta: "esbelto",
            linhagem: "humano",
            corPrimaria: "#ec4899",
            corSecundaria: "#1e293b",
            corCabelo: "#0f172a",
            corPele: "#f3bf96"
        },
        {
            id: "general_blue",
            nome: "General Blue",
            saga: "Dragon Ball Clássico",
            racaId: "humano",
            classeId: "tatico",
            propulsaoAerea: "jetpack_rr",
            especialId: "super_ondas_psiquicas",
            ultimateId: "super_ondas_psiquicas",
            silhueta: "padrao",
            linhagem: "humano",
            corPrimaria: "#1d4ed8",
            corSecundaria: "#dc2626",
            corCabelo: "#facc15",
            corPele: "#f8caa4"
        },
        {
            id: "robo_pilaf",
            nome: "Robô Pilaf",
            saga: "Dragon Ball Clássico",
            racaId: "androide",
            classeId: "mago",
            propulsaoAerea: "propulsor_mecha",
            colosso: true,
            escalaVisual: 1.35,
            escalaBase: 1.15,
            especialId: "canhao_pilaf",
            ultimateId: "missel_pilaf_giga",
            silhueta: "gigante",
            linhagem: "androide",
            corPrimaria: "#2563eb",
            corSecundaria: "#dc2626",
            corCabelo: "#1e293b",
            corPele: "#60a5fa"
        },
        {
            id: "mr_satan",
            nome: "Mr. Satan",
            saga: "Saga Majin Buu",
            racaId: "humano",
            classeId: "tatico",
            propulsaoAerea: "jetpack_capsule",
            especialId: "dinamite_kick",
            ultimateId: "presente_bomba_satan",
            silhueta: "padrao",
            linhagem: "humano",
            corPrimaria: "#78350f",
            corSecundaria: "#dc2626",
            corCabelo: "#111827",
            corPele: "#e2a478"
        },
        {
            id: "androide_8",
            nome: "Androide 8 (Oitavo)",
            saga: "Dragon Ball Clássico",
            racaId: "androide",
            classeId: "juggernaut",
            propulsaoAerea: "botas_jato_rr",
            colosso: true,
            escalaVisual: 1.25,
            escalaBase: 1.10,
            especialId: "soco_furia_oitavo",
            ultimateId: "soco_furia_oitavo",
            silhueta: "musculoso",
            linhagem: "androide",
            corPrimaria: "#1f2937",
            corSecundaria: "#334155",
            corCabelo: "#111827",
            corPele: "#cbd5e1"
        },
        {
            id: "sargento_metalico",
            nome: "Sargento Metálico",
            saga: "Dragon Ball Clássico",
            racaId: "androide",
            classeId: "juggernaut",
            propulsaoAerea: "botas_jato_rr",
            colosso: true,
            escalaVisual: 1.30,
            escalaBase: 1.12,
            especialId: "rajada_canhao_metalico",
            ultimateId: "missel_peito_metalico",
            silhueta: "gigante",
            linhagem: "androide",
            corPrimaria: "#3f6212",
            corSecundaria: "#dc2626",
            corCabelo: "#dc2626",
            corPele: "#94a3b8"
        },
        {
            id: "capitao_ginyu",
            nome: "Capitão Ginyu",
            saga: "Saga Namekusei / Freeza",
            racaId: "mutante_galactico",
            classeId: "guerreiro",
            especialId: "milky_cannon",
            ultimateId: "ginyu_galaxy_dynamite",
            silhueta: "musculoso",
            linhagem: "mutante_galactico",
            corPrimaria: "#f8fafc",
            corSecundaria: "#1e293b",
            corCabelo: "#111827",
            corPele: "#a855f7"
        },
        {
            id: "recoome",
            nome: "Recoome",
            saga: "Saga Namekusei / Freeza",
            racaId: "mutante_galactico",
            classeId: "juggernaut",
            especialId: "recoome_eraser_gun",
            ultimateId: "recoome_ultra_bomber",
            silhueta: "gigante",
            escalaVisual: 1.12,
            escalaBase: 1.06,
            linhagem: "mutante_galactico",
            corPrimaria: "#f8fafc",
            corSecundaria: "#111827",
            corCabelo: "#ea580c",
            corPele: "#f7c797"
        },
        {
            id: "burter",
            nome: "Burter",
            saga: "Saga Namekusei / Freeza",
            racaId: "mutante_galactico",
            classeId: "duelista",
            especialId: "blue_hurricane",
            ultimateId: "purple_comet_attack",
            silhueta: "esbelto",
            escalaVisual: 1.08,
            linhagem: "mutante_galactico",
            corPrimaria: "#f8fafc",
            corSecundaria: "#0f172a",
            corCabelo: "#1d4ed8",
            corPele: "#3b82f6"
        },
        {
            id: "jeice",
            nome: "Jeice",
            saga: "Saga Namekusei / Freeza",
            racaId: "mutante_galactico",
            classeId: "mago",
            especialId: "crusher_ball",
            ultimateId: "purple_comet_attack",
            silhueta: "padrao",
            cabeloLongo: true,
            linhagem: "mutante_galactico",
            corPrimaria: "#f8fafc",
            corSecundaria: "#1e293b",
            corCabelo: "#f8fafc",
            corPele: "#dc2626"
        },
        {
            id: "guldo",
            nome: "Guldo",
            saga: "Saga Namekusei / Freeza",
            racaId: "mutante_galactico",
            classeId: "tatico",
            especialId: "psycho_javelin",
            ultimateId: "guldo_time_bind",
            silhueta: "gordo",
            escalaVisual: 0.86,
            escalaBase: 0.92,
            linhagem: "mutante_galactico",
            corPrimaria: "#f8fafc",
            corSecundaria: "#1e293b",
            corCabelo: "#166534",
            corPele: "#65a30d"
        },
        {
            id: "androide_20",
            nome: "Dr. Gero (Androide 20)",
            saga: "Saga Androides / Cell",
            racaId: "androide",
            classeId: "tatico",
            especialId: "eye_laser_gero",
            ultimateId: "photon_wave_gero",
            silhueta: "padrao",
            cabeloLongo: true,
            linhagem: "androide",
            corPrimaria: "#ea580c",
            corSecundaria: "#111827",
            corCabelo: "#f1f5f9",
            corPele: "#f1d2b6"
        },
        {
            id: "androide_19",
            nome: "Androide 19",
            saga: "Saga Androides / Cell",
            racaId: "androide",
            classeId: "juggernaut",
            especialId: "cyber_photon_blast",
            ultimateId: "energy_drain_crush",
            silhueta: "gordo",
            linhagem: "androide",
            corPrimaria: "#111827",
            corSecundaria: "#dc2626",
            corCabelo: "#f8fafc",
            corPele: "#f8fafc"
        },
        {
            id: "yakon",
            nome: "Yakon",
            saga: "Saga Majin Buu",
            racaId: "demonio",
            classeId: "juggernaut",
            colosso: true,
            escalaVisual: 1.32,
            escalaBase: 1.12,
            especialId: "dark_claw_slash",
            ultimateId: "beast_darkness_rush",
            silhueta: "gigante",
            linhagem: "demonio",
            corPrimaria: "#3f6212",
            corSecundaria: "#4c1d95",
            corCabelo: "#1a2e05",
            corPele: "#4d7c0f"
        },
        {
            id: "evil_buu",
            nome: "Evil Buu",
            saga: "Saga Majin Buu",
            racaId: "majin",
            classeId: "duelista",
            especialId: "chocolate_beam_evil",
            ultimateId: "guilty_flash_evil",
            silhueta: "esbelto",
            escalaVisual: 1.06,
            linhagem: "majin",
            corPrimaria: "#6d28d9",
            corSecundaria: "#1e1b4b",
            corCabelo: "#6b7280",
            corPele: "#64748b"
        },

        // --- v14.5 (DRAGON BALL GT — 8 LUTADORES) ---
        {
            id: "goku_gt",
            nome: "Goku (GT)",
            saga: "Saga Dragon Ball GT",
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "kamehameha",
            ultimateId: "ryuken_super_dragon_fist",
            silhueta: "pequeno",
            escalaVisual: 0.84,
            linhagem: "saiyajin",
            corPrimaria: "#2563eb",
            corSecundaria: "#eab308",
            corCabelo: "#111827",
            corPele: "#f7c797"
        },
        {
            id: "vegeta_gt",
            nome: "Vegeta (GT)",
            saga: "Saga Dragon Ball GT",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "final_flash",
            ultimateId: "final_shine_attack",
            linhagem: "saiyajin",
            corPrimaria: "#1e293b",
            corSecundaria: "#dc2626",
            corCabelo: "#1f2937",
            corPele: "#f7c797"
        },
        {
            id: "gogeta_ssj4",
            nome: "Gogeta SSJ4",
            saga: "Saga Dragon Ball GT",
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "bluff_kamehameha_clone",
            ultimateId: "big_bang_kamehameha_100x",
            cabeloLongo: true,
            escalaVisual: 1.06,
            linhagem: "saiyajin",
            corPrimaria: "#111827",
            corSecundaria: "#f97316",
            corCabelo: "#dc2626",
            corPele: "#f2be90"
        },
        {
            id: "uub",
            nome: "Uub",
            saga: "Saga Dragon Ball GT",
            racaId: "humano",
            classeId: "duelista",
            especialId: "kamehameha",
            ultimateId: "lightning_arrow_uub",
            linhagem: "humano",
            corPrimaria: "#38bdf8",
            corSecundaria: "#f8fafc",
            corCabelo: "#111827",
            corPele: "#b47b56"
        },
        {
            id: "super_17",
            nome: "Super 17",
            saga: "Saga Dragon Ball GT",
            racaId: "androide",
            classeId: "guerreiro",
            especialId: "flash_bomber_17",
            ultimateId: "electro_eclipse_bomb",
            silhueta: "esbelto",
            escalaVisual: 1.08,
            cabeloLongo: true,
            linhagem: "androide",
            corPrimaria: "#111827",
            corSecundaria: "#f97316",
            corCabelo: "#0f172a",
            corPele: "#f3d6bc"
        },
        {
            id: "nuova_shenron",
            nome: "Nuova Shenron (4★)",
            saga: "Saga Dragon Ball GT",
            racaId: "dragao_maligno",
            classeId: "duelista",
            especialId: "nova_burst_shot",
            ultimateId: "burning_spin_nova",
            silhueta: "esbelto",
            escalaVisual: 1.04,
            linhagem: "dragao_maligno",
            corPrimaria: "#dc2626",
            corSecundaria: "#facc15",
            corCabelo: "#facc15",
            corPele: "#ef4444"
        },
        {
            id: "eis_shenron",
            nome: "Eis Shenron (3★)",
            saga: "Saga Dragon Ball GT",
            racaId: "dragao_maligno",
            classeId: "tatico",
            especialId: "ice_claw_ray",
            ultimateId: "absolute_zero_eis",
            silhueta: "esbelto",
            escalaVisual: 1.04,
            linhagem: "dragao_maligno",
            corPrimaria: "#38bdf8",
            corSecundaria: "#e2e8f0",
            corCabelo: "#bae6fd",
            corPele: "#60a5fa"
        },
        {
            id: "omega_shenron",
            nome: "Syn Shenron",
            saga: "Saga Dragon Ball GT",
            racaId: "dragao_maligno",
            classeId: "juggernaut",
            especialId: "dragon_thunder",
            ultimateId: "minus_energy_power_ball",
            silhueta: "musculoso",
            escalaVisual: 1.14,
            linhagem: "dragao_maligno",
            corPrimaria: "#e2e8f0",
            corSecundaria: "#0f172a",
            corCabelo: "#0f172a",
            corPele: "#f1f5f9"
        },

        // --- v15.0 (FILMES & ESPECIAIS — 8 LUTADORES) ---
        {
            id: "bardock",
            nome: "Bardock",
            saga: "Filmes & Especiais",
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "final_spirit_cannon",
            ultimateId: "riot_javelin_ultima",
            linhagem: "saiyajin",
            corPrimaria: "#14532d",
            corSecundaria: "#dc2626",
            corCabelo: "#111827",
            corPele: "#f2bf91"
        },
        {
            id: "turles",
            nome: "Turles",
            saga: "Filmes & Especiais",
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "kill_driver",
            ultimateId: "meteor_burst_turles",
            linhagem: "saiyajin",
            corPrimaria: "#374151",
            corSecundaria: "#7e22ce",
            corCabelo: "#111827",
            corPele: "#c6906b"
        },
        {
            id: "metal_cooler",
            nome: "Metal Cooler",
            saga: "Filmes & Especiais",
            racaId: "freeza",
            classeId: "tatico",
            especialId: "supernova_cooler",
            ultimateId: "lock_on_buster_metal",
            silhueta: "esbelto",
            escalaVisual: 1.06,
            linhagem: "freeza",
            corPrimaria: "#94a3b8",
            corSecundaria: "#38bdf8",
            corCabelo: "#cbd5e1",
            corPele: "#cbd5e1"
        },
        {
            id: "androide_13",
            nome: "Androide 13",
            saga: "Filmes & Especiais",
            racaId: "androide",
            classeId: "guerreiro",
            especialId: "silent_assassin_13",
            ultimateId: "ss_deadly_bomber",
            cabeloLongo: true,
            linhagem: "androide",
            corPrimaria: "#2563eb",
            corSecundaria: "#f8fafc",
            corCabelo: "#78350f",
            corPele: "#f3cfb0"
        },
        {
            id: "androide_14",
            nome: "Androide 14",
            saga: "Filmes & Especiais",
            racaId: "androide",
            classeId: "juggernaut",
            colosso: true,
            silhueta: "musculoso",
            escalaVisual: 1.22,
            especialId: "energy_blade_14",
            ultimateId: "mega_buster_14",
            linhagem: "androide",
            corPrimaria: "#1e293b",
            corSecundaria: "#dc2626",
            corCabelo: "#0f172a",
            corPele: "#cbd5e1"
        },
        {
            id: "androide_15",
            nome: "Androide 15",
            saga: "Filmes & Especiais",
            racaId: "androide",
            classeId: "duelista",
            silhueta: "pequeno",
            escalaVisual: 0.86,
            especialId: "murder_ball_15",
            ultimateId: "cyber_laser_barrage_15",
            linhagem: "androide",
            corPrimaria: "#f8fafc",
            corSecundaria: "#a855f7",
            corCabelo: "#3b0764",
            corPele: "#a855f7"
        },
        {
            id: "bojack",
            nome: "Bojack",
            saga: "Filmes & Especiais",
            racaId: "mutante_galactico",
            classeId: "guerreiro",
            escalaVisual: 1.08,
            especialId: "grand_smasher",
            ultimateId: "galactic_tyrant_buster",
            linhagem: "mutante_galactico",
            corPrimaria: "#1e3a5f",
            corSecundaria: "#f59e0b",
            corCabelo: "#f97316",
            corPele: "#2dd4bf"
        },
        {
            id: "tapion",
            nome: "Tapion",
            saga: "Filmes & Especiais",
            racaId: "shin_jin",
            classeId: "tatico",
            especialId: "brave_sword_slash",
            ultimateId: "brave_cannon_tapion",
            linhagem: "shin_jin",
            corPrimaria: "#1d4ed8",
            corSecundaria: "#dc2626",
            corCabelo: "#dc2626",
            corPele: "#f5caa0"
        },
        // --- E SE...? (FANBASE / NÃO-CANÔNICO - DESBLOQUEÁVEIS v16.3b) ---
        {
            id: "zaiko_xicor",
            nome: "Zaiko / Xicor",
            saga: "E Se...?",
            whatIf: true,
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "kamehameha_divino",
            ultimateId: "esfera_sagrada",
            linhagem: "saiyajin",
            corPrimaria: "#e2e8f0",
            corSecundaria: "#1e1b4b",
            corCabelo: "#f8fafc",
            corPele: "#f5caa0",
            unlockRule: { anyIds: ["goku_super", "gohan_adulto"], minDiff: 3 }
        },
        {
            id: "majin_broly",
            nome: "Majin Broly",
            saga: "E Se...?",
            whatIf: true,
            racaId: "saiyajin",
            classeId: "juggernaut",
            especialId: "kamehameha_supremo",
            ultimateId: "explosao_final",
            linhagem: "saiyajin",
            marcaMajin: true,
            silhueta: "musculoso",
            corPrimaria: "#16a34a",
            corSecundaria: "#7e22ce",
            corCabelo: "#86efac",
            corPele: "#f5caa0",
            unlockRule: { anyIds: ["broly", "vegeta_z"], minDiff: 3 }
        },
        {
            id: "goku_black_rose_kaioken",
            nome: "Goku Black Rosé Kaioken",
            saga: "E Se...?",
            whatIf: true,
            racaId: "shin_jin",
            classeId: "duelista",
            especialId: "foice_sombria",
            ultimateId: "ira_divina",
            linhagem: "saiyajin",
            corPrimaria: "#18181b",
            corSecundaria: "#ec4899",
            corCabelo: "#f43f5e",
            corPele: "#f5caa0",
            unlockRule: { anyIds: ["goku_black"], minDiff: 3 }
        },
        {
            id: "gohan_ssj4_whatif",
            nome: "Gohan SSJ4 (What-If)",
            saga: "E Se...?",
            whatIf: true,
            racaId: "saiyajin",
            classeId: "guerreiro",
            especialId: "kamehameha_10x",
            ultimateId: "kamehameha_pai_filho",
            linhagem: "saiyajin",
            corPrimaria: "#991b1b",
            corSecundaria: "#1d4ed8",
            corCabelo: "#111827",
            corPele: "#f5caa0",
            unlockRule: { anyIds: ["gohan_jovem", "goku_gt"], minDiff: 3 }
        },
        {
            id: "vegeta_ultra_ego",
            nome: "Vegeta Ultra Ego",
            saga: "E Se...?",
            whatIf: true,
            racaId: "saiyajin",
            classeId: "juggernaut",
            especialId: "hakai_ray",
            ultimateId: "esfera_destruicao",
            linhagem: "saiyajin",
            corPrimaria: "#1e3a8a",
            corSecundaria: "#9333ea",
            corCabelo: "#a855f7",
            corPele: "#f5caa0",
            unlockRule: { anyIds: ["vegeta_super", "beerus"], minDiff: 3 }
        },
        {
            id: "raditz_ssj",
            nome: "Raditz Super Saiyajin",
            saga: "E Se...?",
            whatIf: true,
            racaId: "saiyajin",
            classeId: "duelista",
            especialId: "double_sunday",
            ultimateId: "saturday_crush",
            linhagem: "saiyajin",
            corPrimaria: "#1e293b",
            corSecundaria: "#eab308",
            corCabelo: "#facc15",
            corPele: "#f5caa0",
            unlockRule: { anyIds: ["raditz"], minDiff: 3 }
        }
    ];

    const CONFIG = {
        VERSAO: "v17.2",
        // --- v16.2a: Barras de Vida Múltiplas + Timer Dinâmico ---
        hpBarsDefault: 2,         // 1 a 5 barras; timer = 60 + (hpBars - 1) * 30 s
        hpBarsLongModeDefault: 3, // 2v2 / Esferas do Dragão: 3 barras / 120 s
        hpBarColors: ['#38bdf8', '#22c55e', '#facc15', '#fb923c', '#ef4444'],
        // --- v16.2a: Disputa de Força [U] vs [U] ---
        powerClashWindow: 0.20,
        powerClashDuration: 1.20,
        powerClashRange: 115,
        // --- v16.2a: Troca de Socos Simultâneos ---
        meleeClashDuration: 0.45,
        meleeClashKiGain: 8,
        meleeClashWindow: 0.08,
        // --- v16.2a: Perseguição Instantânea (Dragon Pursuit) ---
        dragonPursuitWindow: 0.45,
        dragonPursuitKiCost: 10,
        // --- v16.2a: Contra-Teleporte em Cadeia (Z-Vanish Wars) ---
        vanishWarWindow: 0.30,
        vanishWarMaxExchanges: 2,
        parryJanela: 0.15,        // Exatos 150ms de Parry Perfeito
        parryCooldown: 2.0,       // 2.0s anti-spam de Parry
        grabRangeBase: 108,
        grabStartup: 0.11,
        comboBreakerKiCost: 22,
        comboBreakerCooldown: 4.5,
        comboBreakerMinHits: 2,
        comboBreakerInvuln: 0.35,
        hitstopLightFinal: 0.035,
        hitstopHeavy: 0.065,
        hitstopUltimate: 0.090,
        ARENA: {
            WIDTH: 2400,
            HEIGHT: 1400,
            GROUND_Y: 1220,       // Chão sólido em y = 1220
            CEILING_MARGIN: 75,
            WALL_MARGIN: 68
        },
        combate: {
            danoK: 6,
            multKamehameha: 3,    // 6 * 3 = 18
            multGenkiDama: 5,     // 6 * 5 = 30
            custoK: 8,
            custoTeleporte: 12,
            custoDashPorSeg: 14,
            custoKamehameha: 50,
            kiMinimoGenkiDama: 50,
            penalidadeInterrupcaoGenki: 25,
            danosComboJ: [4, 5, 6, 9]
        },
        danoGuarda: {
            J: 10,
            K: 10,
            U: 80,
            especialToqueI: 45,
            especialCarregadoI: "MAX"
        },
        DEFESA: {
            STUN_QUEBRA: 1.3,
            BONUS_ESQUIVA_PERFEITA: 25,
            LIMIAR_CONTRA_U: 80,
            PARRY_NORMAL_KI_BONUS: 8,
            PARRY_DEFLECT_KI_BONUS: 8,
            PARRY_GENKI_PUSHBACK: 920
        },
        DEFESA_ATIVA: {
            gracePeriod: 0.45,
            gracePeriodTatico: 0.65,
            guardDecayPerSec: 12,
            guardDecayTaticoPerSec: 6,
            lowGuardThreshold: 0.30,
            lowGuardReductionPenalty: 0.15
        },
        BONUS_TATICOS: {
            costasBonus: 0.05,         // +5% ao acertar pelas costas
            posTeleporteDuracao: 1.0,  // 1.0s de janela após Teleporte [L]
            posParryTaticoDuracao: 2.5, // 2.5s de janela após Parry Perfeito ou Deflect
            magoDistanciaMin: 380,     // > 380 px para bônus do Mago de Ki
            magoClashImpulsoMult: 1.12, // +12% impulso por toque no Beam Clash
            picoAscensaoDuracao: 4.0,  // 4.0s de bônus ao transformar em [O]
            picoAscensaoDanoMult: 1.08, // +8% dano extra
            porClasse: {
                duelista: { combo4Bonus: 0.12, posTeleporteBonus: 0.15 },
                guerreiro: { comboCancelBonus: 0.12 },
                mago: { longaDistBonus: 0.12, clashImpulsoMult: 1.12 },
                juggernaut: { pesadoUBonus: 0.15, quedaBonus: 0.15 },
                tatico: { posParryBonus: 0.25, reducaoDanoGuarda: 0.20 }
            }
        },
        QUEDA_ALTURA: {
            danoBaseSolo: 8,              // Dano base ao atingir o solo
            danoMaxExtraAltura: 14,       // Dano extra linear conforme altura em relação a y = 1220
            velQuedaBase: 760,            // Velocidade base da queda de arremesso
            velQuedaJuggernautMult: 1.45, // Juggernaut arremessa muito mais rápido
            comboHitsParaQueda: 10,       // Combo de 10 hits derruba o alvo em queda
            tempoMinAirRecovery: 0.30,    // Tempo mínimo de atordoamento antes da recuperação aérea
            custoKiAirRecovery: 10        // Custo de Ki para recuperação aérea
        },
        BEAM_CLASH: {
            duracaoMax: 3.5,              // Duração máxima da disputa de feixes (s)
            forcaBaseToque: 6.5,          // Força por toque na disputa de poder
            danoVencedorBonus: 1.25,      // +25% de dano bônus para o vencedor do clash
            counterChargeTime: 0.09,
            clashConeDeg: 35,
            clashPerpDist: 90,
            aiCounterChance: {
                mago: 0.65,
                guerreiro: 0.45,
                juggernaut: 0.30,
                tatico: 0.25,
                duelista: 0.20
            }
        },
        FLIGHT: {
            ACCELERATION: 2450,
            MAX_SPEED: 635,
            DEFEND_MAX_SPEED: 190,
            DEFEND_ACCEL: 950,
            AIR_DRAG: 5.4,
            CHARGE_DRAG: 8.5,
            HEAVY_CHARGE_DRAG: 7.8,
            HITSTUN_DRAG: 4.0,
            KNOCKBACK_DRAG: 1.5,
            KNOCKBACK_BOUNCE: 0.68,
            TILT_MAX: 0.44,
            TILT_SPEED: 11.0,
            IDLE_FLOAT_AMP: 7,
            IDLE_FLOAT_FREQ: 2.7
        },
        KI: {
            TELEPORT_COOLDOWN: 0.34,
            TELEPORT_IFRAMES: 0.24,
            TELEPORT_DIST: 275,
            TELEPORT_BACKSTAB_RANGE: 420,
            PERFECT_DODGE_PROJ_DIST: 255,
            DASH_HOLD_THRESHOLD: 0.18,
            DASH_SPEED: 1320,
            DASH_ACCEL: 6500
        },
        COMBO: {
            BLOCK_KNOCKBACK_MULT: 0.26,
            COMBO_WINDOW: 0.48,
            COMBO_HUD_TIMEOUT: 2.0,
            MAGNET_RANGE: 225,
            MAGNET_PULL_SPEED: 880,
            MELEE_BUFFER_TIME: 0.18
        },
        KI_BLAST: {
            COOLDOWN: 0.18,
            SPEED: 600,           // 600 px/s
            DEFLECT_SPEED: 920,   // Velocidade do projétil após Deflect lateral
            RADIUS: 15,
            LIFETIME: 2.9,
            HITSTUN: 0.28,
            HITSTOP: 0.032,
            KNOCKBACK: 285,
            CONE_HALF_ANGLE: (35 * Math.PI) / 180,
            TURN_RATE: 1.45
        },
        ELASTICO_K: {
            alcance: 320,
            tempoIda: 0.14,
            tempoVolta: 0.14,
            cooldown: 0.70,
            custoKi: 8,
            dano: 7,
            danoGuarda: 10,
            puxaoDist: 90,
            distanciaMinimaPuxao: 125,
            imunidadePuxao: 0.45,
            hitstun: 0.34,
            aberturaParry: 0.35
        },
        DEATH_BEAM_K: {
            velocidade: 1350,
            custoKi: 7,
            dano: 6,
            danoGuarda: 8,
            cooldown: 0.42,
            radius: 8,
            lifetime: 1.8,
            hitstun: 0.24,
            hitstop: 0.025,
            knockback: 210
        },
        HEAVY_U: {
            COOLDOWN: 3.0,
            HOLD_THRESHOLD: 0.17,
            MAX_CHARGE_TIME: 0.70,
            COST: 10,
            GRAB_RANGE: 108,
            GRAB_STARTUP: 0.11,
            GRAB_CAPTURE_TIME: 0.20,
            GRAB_SPIN_TIME: 0.35,
            GRAB_RECOIL_TIME: 0.24,
            GRAB_CAPTURE_DAMAGE: 4,
            GRAB_SLAM_DAMAGE: 14,
            GRAB_SLAM_SPEED_Y: 1620,
            GRAB_SLAM_SPEED_X: 460,
            GRAB_SLAM_HITSTOP: 0.065,
            SPIN_DURATION: 0.42,
            SPIN_BASE_DAMAGE: 10,
            SPIN_MAX_BONUS_DAMAGE: 6,
            SPIN_DASH_SPEED: 1040,
            SPIN_HIT_RADIUS: 78,
            SPIN_KNOCKBACK: 1160,
            CRATER_DURATION: 8.0
        },
        ESPECIAL_I: {
            HOLD_THRESHOLD: 0.22,
            // A) Feixes (I toque curto)
            BEAM_COOLDOWN: 1.5,
            BEAM_PREP_TIME: 0.18,
            BEAM_DURATION: 0.62,
            BEAM_EXTEND_SPEED: 3800,
            BEAM_MAX_LENGTH: 1550,
            BEAM_HALF_WIDTH: 28,
            BEAM_TURN_RATE: (14 * Math.PI) / 180,
            BEAM_KNOCKBACK: 580,
            BEAM_HITSTUN: 0.48,
            BEAM_HITSTOP: 0.068,
            // B) Esferas / Ultimates (I segurar) — raios +30%
            GENKI_MIN_CHARGE: 0.25,
            GENKI_MAX_CHARGE: 1.40,
            GENKI_THROW_TIME: 0.16,
            GENKI_COOLDOWN: 4.0,
            GENKI_MIN_RADIUS: 42,          // 32 * 1.30
            GENKI_MAX_RADIUS: 143,         // 110 * 1.30
            GENKI_OUTER_RING_MAX: 169,     // 130 * 1.30
            GENKI_AOE_MAX_RADIUS: 286,     // 220 * 1.30
            parryEmergenciaDanoRatio: 0.20, // 20% de dano no Parry de Emergência
            GENKI_CRATER_DURATION: 10.0,
            GENKI_SPEED: 600,
            GENKI_LIFETIME: 4.4,
            GENKI_CONE_HALF_ANGLE: (38 * Math.PI) / 180,
            GENKI_TURN_RATE: 1.02,
            GENKI_KNOCKBACK: 1220,
            GENKI_ENEMY_CHARGE_TIME: 1.30
        },
        CAMERA: {
            SMOOTHNESS: 6.5,
            ZOOM_SMOOTHNESS: 4.8,
            MIN_ZOOM: 0.64,
            MAX_ZOOM: 1.08
        },
        DROPS: {
            intervalos: { DESLIGADO: 0, NORMAL: 20.0, CAOS: 12.0 },
            telegrafiaDuracao: 2.2,
            expiracaoDuracao: 12.0,
            maxAtivos: 1,
            raioColeta: 30,
            hpDestruicao: 2
        },
        DRAGON_BALLS: {
            spawnInterval: 8.0,
            telegrafiaDuracao: 1.5,
            raioColeta: 26,
            raioFisica: 18,
            pickupLockDuracao: 0.60,
            quedaForteMinDano: 14,
            gravidade: 520,
            dragAr: 0.985,
            quiqueFator: 0.72,
            rebateImpulsoK: 620,
            rebateImpulsoI: 950,
            defaultHpBars: 3,
            defaultTimerSec: 180,
            shenlongSeqDuracao: 4.4,
            barColors: ["#ef4444", "#f59e0b", "#22c55e", "#06b6d4", "#a855f7"],
            stealLockDuracao: 1.5,
            wishDuration: 4.0,
            powerWishDuration: 12.0,
            powerWishDamageMult: 1.20,
            scatterCooldown: 10.0,
            containerRadius: 28,
            namekRadiusScale: 1.20,
            gtPurifyKiBonus: 15,
            gtCorruptKiDrain: 4,
            gtVillainBonusMult: 1.08,
            gtVillainBonusDuracao: 5.0
        },
        TAG_2V2: {
            tagCooldown: 5.0,
            assistCooldown: 7.0,
            assistHoldThreshold: 0.22,
            assistKiCost: 25,
            assistDuration: 0.95,
            benchKiRegenPerSec: 2.5,
            benchDefRegenPerSec: 4.5,
            teamHealSharePct: 0.10
        }
    };

    const DROPS_ARENA = {
        semente_deuses: {
            id: "semente_deuses",
            nome: "Semente dos Deuses",
            nomeCurto: "SENZU",
            peso: 12,
            raridade: "Raro",
            cor: "#22c55e",
            corSec: "#bbf7d0",
            duracao: 0,
            descricaoCurta: "+22% HP • +35% DEF • Limpa Guard Decay"
        },
        capsula_barreira: {
            id: "capsula_barreira",
            nome: "Cápsula de Barreira",
            nomeCurto: "BARREIRA",
            peso: 18,
            raridade: "Incomum",
            cor: "#06b6d4",
            corSec: "#cffafe",
            duracao: 7.0,
            escudoHp: 25,
            descricaoCurta: "Escudo 25 HP (7s) • +40% DEF"
        },
        orbe_genki: {
            id: "orbe_genki",
            nome: "Orbe de Genki Pura",
            nomeCurto: "GENKI",
            peso: 22,
            raridade: "Comum",
            cor: "#38bdf8",
            corSec: "#e0f2fe",
            duracao: 6.0,
            descricaoCurta: "+50 Ki • +35% Carga Ki • -25% Custo Ki (6s)"
        },
        fruta_poder: {
            id: "fruta_poder",
            nome: "Fruta da Árvore do Poder",
            nomeCurto: "FRUTA",
            peso: 18,
            raridade: "Incomum",
            cor: "#dc2626",
            corSec: "#fecaca",
            duracao: 7.0,
            descricaoCurta: "+18% Dano Total (7s)"
        },
        fragmento_katchin: {
            id: "fragmento_katchin",
            nome: "Fragmento de Katchin",
            nomeCurto: "KATCHIN",
            peso: 16,
            raridade: "Incomum",
            cor: "#94a3b8",
            corSec: "#f1f5f9",
            duracao: 7.0,
            descricaoCurta: "-25% Dano HP • Imune Guard Decay • -30% Recuo (7s)"
        },
        agua_sagrada: {
            id: "agua_sagrada",
            nome: "Água Ultra Sagrada",
            nomeCurto: "ÁGUA",
            peso: 14,
            raridade: "Raro",
            cor: "#f59e0b",
            corSec: "#fef3c7",
            duracao: 6.5,
            descricaoCurta: "+18% Vel/Combo J • -20% CD U/L/Parry (6.5s)"
        }
    };

    // 4 passos do Combo Corpo a Corpo J
    const COMBO_STEPS = [
        {
            id: 1, nome: "Soco Direto", duracao: 0.21,
            janelaHitInicio: 0.05, janelaHitFim: 0.14,
            alcance: 78, raioHit: 40, dano: CONFIG.combate.danosComboJ[0],
            hitstun: 0.44, hitstop: 0.016, knockback: 175, liftY: -20,
            finalizador: false, shake: 4.5, corArco: "#fde047"
        },
        {
            id: 2, nome: "Chute Cruzado", duracao: 0.24,
            janelaHitInicio: 0.06, janelaHitFim: 0.16,
            alcance: 86, raioHit: 44, dano: CONFIG.combate.danosComboJ[1],
            hitstun: 0.48, hitstop: 0.018, knockback: 215, liftY: -35,
            finalizador: false, shake: 5.5, corArco: "#fb923c"
        },
        {
            id: 3, nome: "Gancho Ascendente", duracao: 0.27,
            janelaHitInicio: 0.07, janelaHitFim: 0.18,
            alcance: 82, raioHit: 46, dano: CONFIG.combate.danosComboJ[2],
            hitstun: 0.56, hitstop: 0.022, knockback: 240, liftY: -175,
            finalizador: false, shake: 7.0, corArco: "#38bdf8"
        },
        {
            id: 4, nome: "Finalizador Pesado", duracao: 0.38,
            janelaHitInicio: 0.10, janelaHitFim: 0.22,
            alcance: 96, raioHit: 54, dano: CONFIG.combate.danosComboJ[3],
            hitstun: 0.92, hitstop: 0.035, knockback: 980, liftY: -130,
            finalizador: true, shake: 13.5, corArco: "#f97316"
        }
    ];

    const PESADOS_U = {
        byRace: {
            saiyajin: {
                grabName: "Giro pela Cauda",
                spinName: "Cotovelada Meteoro",
                visualType: "meteor_dive",
                slamAngleBias: 1.15
            },
            namekuseijin: {
                grabName: "Agarrão Esticado",
                spinName: "Investida Mística",
                visualType: "mystic_palm",
                rangedGrab: true
            },
            majin: {
                grabName: "Abraço Elástico",
                spinName: "Bola de Demolição",
                visualType: "majin_ball",
                missRecoilMult: 0.55
            },
            freeza: {
                grabName: "Estrangulamento de Cauda",
                spinName: "Investida Imperial",
                visualType: "imperial_pierce",
                postHitPushDist: 440
            },
            androide: {
                grabName: "Dreno Cibernético",
                spinName: "Choque Cinético",
                visualType: "kinetic_bash",
                kiGainOnGrab: 4
            },
            humano: {
                grabName: "Arremesso de Artes Marciais",
                spinName: "Palma do Dragão",
                visualType: "dragon_palm",
                missRecoilMult: 0.65
            },
            demonio: {
                grabName: "Garra Dimensional",
                spinName: "Talho Abissal",
                visualType: "abyssal_slash",
                applyCorruption: true
            },
            shin_jin: {
                grabName: "Prisão Telecinética",
                spinName: "Onda de Choque Divina",
                visualType: "telekinetic_hold",
                rangedGrab: true,
                grabReachMult: 1.35
            },
            hakaishin: {
                grabName: "Toque Hakai",
                spinName: "Investida da Destruição",
                visualType: "hakai_rush",
                applyHakaiErosion: true
            },
            anjo: {
                grabName: "Desvio & Projeção",
                spinName: "Pulso do Cajado",
                visualType: "staff_pulse",
                noSpinBody: true
            },
            tsufurujin: {
                grabName: "Parasita Constritor",
                spinName: "Investida Vingativa",
                visualType: "vengeful_charge",
                kiDrainOnGrab: 6
            },
            mutante_galactico: {
                grabName: "Investida de Elite",
                spinName: "Impacto Estelar",
                visualType: "elite_squad",
                slamAngleBias: 1.25
            },
            dragao_maligno: {
                grabName: "Garra do Dragão Sombrio",
                spinName: "Explosão Negativa",
                visualType: "dark_dragon",
                quebraGuardaMult: 1.35,
                slamAngleBias: 1.20
            }
        },
        overrides: {
            goku_jovem: {
                grabName: "Captura com Bastão Mágico",
                spinName: "Investida do Bastão",
                visualType: "power_pole"
            },
            colosso: {
                grabName: "Esmagamento Colossal",
                spinName: "Investida Titânica",
                visualType: "colossus_slam",
                rangedGrab: false
            },
            super_janemba: {
                grabName: "Prisão de Cubos",
                spinName: "Choque Dimensional",
                visualType: "janemba_cubes"
            },
            broly: {
                grabName: "Esmagamento Brutal",
                spinName: "Aríete Brutal",
                visualType: "brutal_ram"
            },
            nappa: {
                grabName: "Esmagamento Brutal",
                spinName: "Aríete Brutal",
                visualType: "brutal_ram"
            },
            goku_ui: {
                grabName: "Projeção Instintiva",
                spinName: "Impacto Prateado",
                visualType: "meteor_dive"
            },
            goku_black: {
                grabName: "Julgamento Sombrio",
                spinName: "Talho Rosé",
                visualType: "abyssal_slash"
            },
            gohan_beast: {
                grabName: "Agarrão Selvagem",
                spinName: "Investida Beast",
                visualType: "brutal_ram"
            },
            jiren: {
                grabName: "Impacto Absoluto",
                spinName: "Aríete do Orgulho",
                visualType: "brutal_ram",
                applyHakaiErosion: false
            },
            vegito_z: {
                grabName: "Chute Relâmpago",
                spinName: "Lâmina Espiritual",
                visualType: "meteor_dive"
            },
            gogeta_z: {
                grabName: "Joelhada Estelar",
                spinName: "Impacto Stardust",
                visualType: "meteor_dive"
            },
            vegito_super: {
                grabName: "Chute Final Divino",
                spinName: "Espada de Ki Suprema",
                visualType: "meteor_dive"
            },
            gogeta_super: {
                grabName: "Investida Meteorito",
                spinName: "Explosão Estelar",
                visualType: "meteor_dive"
            },
            zamasu_fundido: {
                grabName: "Prisão Divina",
                spinName: "Ira da Absolvição",
                visualType: "telekinetic_hold",
                rangedGrab: true,
                grabReachMult: 1.35,
                applyCorruption: true
            },
            yamcha: {
                grabName: "Presa do Lobo",
                spinName: "Rôgafûfûken Giratório",
                visualType: "meteor_dive"
            },
            yajirobe: {
                grabName: "Corte Furtivo",
                spinName: "Giro da Katana",
                visualType: "abyssal_slash",
                cutTailU: true
            },
            chaos: {
                grabName: "Preensão Psíquica",
                spinName: "Impacto Telecinético",
                visualType: "telekinetic_hold",
                rangedGrab: true,
                grabReachMult: 1.25
            },
            tao_pai_pai: {
                grabName: "Golpe de Pressão Mortal",
                spinName: "Investida Pilar Escarlate",
                visualType: "imperial_pierce"
            },
            general_blue: {
                grabName: "Amarração Telecinética",
                spinName: "Choque da Red Ribbon",
                visualType: "telekinetic_hold"
            },
            robo_pilaf: {
                grabName: "Pinça Hidráulica",
                spinName: "Turbina Esférica Pilaf",
                visualType: "colossus_slam",
                rangedGrab: false
            },
            mr_satan: {
                grabName: "Rolamento do Campeão",
                spinName: "Satan Miracle Punch",
                visualType: "meteor_dive"
            },
            androide_8: {
                grabName: "Abraço de Aço",
                spinName: "Investida do Oitavo",
                visualType: "colossus_slam",
                rangedGrab: false
            },
            sargento_metalico: {
                grabName: "Prensa Blindada RR",
                spinName: "Aríete Cibernético",
                visualType: "colossus_slam",
                rangedGrab: false
            },
            capitao_ginyu: {
                grabName: "Investida de Elite",
                spinName: "Impacto Estelar Ginyu",
                visualType: "elite_squad",
                slamAngleBias: 1.25
            },
            recoome: {
                grabName: "Investida de Elite Recoome",
                spinName: "Impacto Estelar Recoome",
                visualType: "elite_squad",
                slamAngleBias: 1.30
            },
            burter: {
                grabName: "Investida Supersônica",
                spinName: "Impacto Estelar Mach",
                visualType: "elite_squad",
                slamAngleBias: 1.25
            },
            jeice: {
                grabName: "Investida Escarlate",
                spinName: "Impacto Estelar Magma",
                visualType: "elite_squad",
                slamAngleBias: 1.22
            },
            guldo: {
                grabName: "Investida Psíquica de Elite",
                spinName: "Impacto Estelar Temporal",
                visualType: "elite_squad",
                rangedGrab: true,
                grabReachMult: 1.25
            },
            androide_20: {
                grabName: "Dreno Cibernético A20",
                spinName: "Choque Cibernético",
                visualType: "kinetic_bash",
                kiGainOnGrab: 12,
                kiDrainOnGrab: 12,
                hpDrainOnGrab: 6
            },
            androide_19: {
                grabName: "Sucção de Energia A19",
                spinName: "Esmagamento Cibernético",
                visualType: "kinetic_bash",
                kiGainOnGrab: 14,
                kiDrainOnGrab: 14,
                hpDrainOnGrab: 7
            },
            yakon: {
                grabName: "Garra das Trevas",
                spinName: "Aríete Feral Abissal",
                visualType: "colossus_slam",
                rangedGrab: false,
                applyCorruption: true
            },
            evil_buu: {
                grabName: "Abraço da Pura Maldade",
                spinName: "Bola Sombria Majin",
                visualType: "majin_ball",
                missRecoilMult: 0.55
            },
            bardock: {
                grabName: "Investida do Rebelde",
                spinName: "Impacto Saiyajin Brutal",
                visualType: "saiyan_impact",
                slamAngleBias: 1.08
            },
            turles: {
                grabName: "Joelhada Sombria da Shinseiju",
                spinName: "Ciclone Destruidor",
                visualType: "saiyan_impact",
                slamAngleBias: 1.04
            },
            metal_cooler: {
                grabName: "Aperto Metálico da Estrela Gete",
                spinName: "Impacto Cromado",
                visualType: "kinetic_bash",
                rangedGrab: true,
                grabReachMult: 1.15
            },
            androide_13: {
                grabName: "Quebra-Coluna Cibernético",
                spinName: "Martelo S.S. 13",
                visualType: "kinetic_bash",
                slamAngleBias: 1.16
            },
            androide_14: {
                grabName: "Esmagamento do Exterminador",
                spinName: "Aríete Blindado 14",
                visualType: "colossus_slam",
                slamAngleBias: 1.24
            },
            androide_15: {
                grabName: "Investida Relâmpago 15",
                spinName: "Choque Cibernético Rápido",
                visualType: "kinetic_bash",
                missRecoilMult: 0.65
            },
            bojack: {
                grabName: "Abraço do Tirano Galáctico",
                spinName: "Impacto do Clã Hera",
                visualType: "colossus_slam",
                slamAngleBias: 1.14
            },
            tapion: {
                grabName: "Corte Giratório da Espada Valente",
                spinName: "Investida do Herói de Konats",
                visualType: "saiyan_impact",
                rangedGrab: true,
                grabReachMult: 1.14
            },
            zaiko_xicor: {
                grabName: "Impacto do Semideus",
                spinName: "Ruptura Mística",
                visualType: "saiyan_impact",
                slamAngleBias: 1.12
            },
            majin_broly: {
                grabName: "Agarrão Titânico Majin",
                spinName: "Avalanche do LENDÁRIO",
                visualType: "colossus_slam",
                slamAngleBias: 1.18
            },
            goku_black_rose_kaioken: {
                grabName: "Corte Carmesim ×20",
                spinName: "Giro da Foice Sombria",
                visualType: "saiyan_impact",
                rangedGrab: true,
                grabReachMult: 1.12
            },
            gohan_ssj4_whatif: {
                grabName: "Arremesso Selvagem ×10",
                spinName: "Chute Furacão Rubro",
                visualType: "saiyan_impact",
                slamAngleBias: 1.15
            },
            vegeta_ultra_ego: {
                grabName: "Agarrão do Destruidor",
                spinName: "Pressão Hakai",
                visualType: "hakai_impact",
                slamAngleBias: 1.16
            },
            raditz_ssj: {
                grabName: "Queda Dupla Dourada",
                spinName: "Ciclone da Cabeleira SSJ",
                visualType: "saiyan_impact",
                slamAngleBias: 1.10
            }
        }
    };

    const MODIFICADORES = {
        seloMajin: {
            id: "seloMajin",
            nome: "Selo Majin",
            danoMult: 1.15,
            knockbackRecebidoMult: 0.80,
            defMaxMult: 0.85
        }
    };

    /**
     * Perfis de Assinatura por Personagem e Forma (v9.1)
     * ------------------------------------------------------------------
     * Ajustes sutis canônicos aplicados sobre golpes/habilidades e preferência tática da IA,
     * preservando integralmente os multiplicadores base das 5 classes e o equilíbrio geral.
     * Para expandir futuras raças/personagens, basta adicionar uma entrada com a chave `personagem.id`
     * e, opcionalmente, um mapa `formas` indexado pelo `nome` da forma em TRANSFORMACOES_E_RECURSOS.
     */
    const DEFAULT_PERFIL_PERSONAGEM = Object.freeze({
        titulo: "Padrão",
        comboDanoMult: 1.0,
        comboVelMult: 1.0,
        comboAlcanceMult: 1.0,
        comboKnockbackMult: 1.0,
        projetilDanoMult: 1.0,
        projetilVelMult: 1.0,
        projetilCooldownMult: 1.0,
        projetilConeMult: 1.0,
        elasticoVelMult: 1.0,
        elasticoCooldownMult: 1.0,
        elasticoAlcanceMult: 1.0,
        elasticoDanoMult: 1.0,
        elasticoPuxaoMult: 1.0,
        uDanoMult: 1.0,
        especialDanoMult: 1.0,
        especialVelMult: 1.0,
        especialPrepMult: 1.0,
        especialCooldownMult: 1.0,
        especialLarguraMult: 1.0,
        ultimateLarguraMult: 1.0,
        especialPenetracaoBonus: 0,
        rajadaQtdBonus: 0,
        rajadaIntervaloMult: 1.0,
        ultimateDanoMult: 1.0,
        ultimateRaioMult: 1.0,
        ultimateCargaMult: 1.0,
        ultimateVelMult: 1.0,
        danoGuardaRecebidoMult: 1.0,
        teleporteCustoMult: 1.0,
        curaMult: 1.0,
        barreiraDuracaoBonus: 0,
        iaPreferencia: {
            meleeBias: 1.0,
            kiBias: 1.0,
            beamBias: 1.0,
            ultimateBias: 1.0,
            heavyBias: 1.0,
            guardBias: 1.0,
            preferredDistMinMult: 1.0,
            preferredDistMaxMult: 1.0
        }
    });

    const PERFIL_PERSONAGEM = {
        // --- SAIYAJINS ---
        goku_jovem: {
            titulo: "Bastão Mágico & Janken",
            comboVelMult: 1.05,
            comboAlcanceMult: 1.04,
            especialPrepMult: 0.94,
            ultimateRaioMult: 1.04,
            iaPreferencia: { meleeBias: 1.16, beamBias: 1.06, ultimateBias: 1.08 }
        },
        goku_inicio: {
            titulo: "Kaioken & Artes Marciais",
            comboVelMult: 1.03,
            especialVelMult: 1.04,
            especialPrepMult: 0.94,
            ultimateRaioMult: 1.04,
            iaPreferencia: { meleeBias: 1.08, beamBias: 1.06 },
            formas: {
                "KAIOKEN": {
                    comboVelMult: 1.06,
                    especialPrepMult: 0.91,
                    iaPreferencia: { meleeBias: 1.12, beamBias: 1.08 }
                },
                "KAIOKEN x4": {
                    comboVelMult: 1.09,
                    especialDanoMult: 1.06,
                    especialVelMult: 1.08,
                    iaPreferencia: { meleeBias: 1.15, beamBias: 1.16 }
                }
            }
        },
        goku_meio: {
            titulo: "Lendário Super Saiyajin de Namek",
            comboVelMult: 1.03,
            especialVelMult: 1.05,
            especialPrepMult: 0.93,
            ultimateRaioMult: 1.05,
            iaPreferencia: { meleeBias: 1.08, beamBias: 1.10 },
            formas: {
                "SSJ1": {
                    comboVelMult: 1.06,
                    especialPrepMult: 0.88,
                    especialVelMult: 1.10,
                    iaPreferencia: { meleeBias: 1.14, beamBias: 1.16 }
                }
            }
        },
        goku_fim: {
            titulo: "Versatilidade Saiyajin",
            comboVelMult: 1.03,
            especialVelMult: 1.05,
            especialPrepMult: 0.94,
            ultimateRaioMult: 1.06,
            iaPreferencia: { meleeBias: 1.06, beamBias: 1.08 },
            formas: {
                "SSJ1": {
                    comboVelMult: 1.04,
                    especialPrepMult: 0.92,
                    iaPreferencia: { meleeBias: 1.08, beamBias: 1.08 }
                },
                "SSJ2": {
                    comboVelMult: 1.07,
                    teleporteCustoMult: 0.92,
                    especialPrepMult: 0.90,
                    iaPreferencia: { meleeBias: 1.12, heavyBias: 1.06 }
                },
                "SSJ3": {
                    comboDanoMult: 1.05,
                    comboKnockbackMult: 1.08,
                    especialDanoMult: 1.06,
                    ultimateDanoMult: 1.05,
                    iaPreferencia: { meleeBias: 1.14, heavyBias: 1.12, beamBias: 1.08 }
                }
            }
        },
        gohan_jovem: {
            titulo: "Potencial Oculto & Fúria SSJ2",
            comboVelMult: 1.05,
            especialPrepMult: 0.92,
            ultimateRaioMult: 1.06,
            iaPreferencia: { meleeBias: 1.14, beamBias: 1.10, ultimateBias: 1.12 },
            formas: {
                "SSJ1": {
                    comboVelMult: 1.07,
                    especialPrepMult: 0.90,
                    iaPreferencia: { meleeBias: 1.16, beamBias: 1.12 }
                },
                "SSJ2": {
                    comboDanoMult: 1.06,
                    comboVelMult: 1.10,
                    teleporteCustoMult: 0.90,
                    ultimateDanoMult: 1.08,
                    ultimateRaioMult: 1.10,
                    iaPreferencia: { meleeBias: 1.22, heavyBias: 1.12, ultimateBias: 1.24 }
                }
            }
        },
        gohan_adulto: {
            titulo: "Potencial Desperto & Forma Mística",
            comboVelMult: 1.04,
            especialPrepMult: 0.94,
            ultimateRaioMult: 1.05,
            iaPreferencia: { meleeBias: 1.12, beamBias: 1.10, guardBias: 1.05 },
            formas: {
                "SSJ1": {
                    comboVelMult: 1.07,
                    especialPrepMult: 0.92,
                    iaPreferencia: { meleeBias: 1.15, beamBias: 1.12 }
                },
                "MÍSTICO": {
                    comboDanoMult: 1.06,
                    comboVelMult: 1.10,
                    especialDanoMult: 1.06,
                    especialPrepMult: 0.88,
                    teleporteCustoMult: 0.90,
                    ultimateDanoMult: 1.08,
                    ultimateRaioMult: 1.10,
                    iaPreferencia: { meleeBias: 1.20, beamBias: 1.18, guardBias: 1.15, ultimateBias: 1.22 }
                }
            }
        },
        vegeta_scouter: {
            titulo: "Invasor Saiyajin & Oozaru",
            projetilVelMult: 1.06,
            especialVelMult: 1.08,
            especialPrepMult: 0.94,
            ultimateRaioMult: 1.06,
            iaPreferencia: { beamBias: 1.18, kiBias: 1.14 },
            formas: {
                "OOZARU": {
                    comboDanoMult: 1.06,
                    comboKnockbackMult: 1.14,
                    uDanoMult: 1.08,
                    especialDanoMult: 1.05,
                    especialLarguraMult: 1.12,
                    iaPreferencia: { meleeBias: 1.16, heavyBias: 1.22, beamBias: 1.14, guardBias: 0.85 }
                }
            }
        },
        vegeta_z: {
            titulo: "Cadência Agressiva de Rajadas",
            projetilVelMult: 1.08,
            especialVelMult: 1.08,
            especialCooldownMult: 0.92,
            rajadaQtdBonus: 1,
            rajadaIntervaloMult: 0.84,
            iaPreferencia: { beamBias: 1.22, kiBias: 1.12, preferredDistMaxMult: 0.92 },
            formas: {
                "SSJ1": {
                    especialVelMult: 1.08,
                    rajadaQtdBonus: 1,
                    rajadaIntervaloMult: 0.84,
                    iaPreferencia: { beamBias: 1.24, kiBias: 1.14 }
                },
                "SUPER VEGETA": {
                    especialDanoMult: 1.06,
                    especialVelMult: 1.10,
                    rajadaQtdBonus: 1,
                    rajadaIntervaloMult: 0.84,
                    ultimateRaioMult: 1.06,
                    iaPreferencia: { beamBias: 1.25, heavyBias: 1.10 }
                },
                "MAJIN VEGETA SSJ2": {
                    rajadaQtdBonus: 2,
                    rajadaIntervaloMult: 0.78,
                    especialDanoMult: 1.06,
                    ultimateDanoMult: 1.07,
                    ultimateRaioMult: 1.10,
                    ultimateCargaMult: 0.90,
                    iaPreferencia: { beamBias: 1.28, ultimateBias: 1.25, meleeBias: 1.10, preferredDistMaxMult: 0.88 }
                }
            }
        },
        broly: {
            titulo: "Força Esmagadora",
            comboDanoMult: 1.05,
            comboKnockbackMult: 1.10,
            uDanoMult: 1.06,
            especialLarguraMult: 1.10,
            iaPreferencia: { meleeBias: 1.14, heavyBias: 1.16, guardBias: 0.85 },
            formas: {
                "LENDÁRIO SSJ": {
                    comboDanoMult: 1.07,
                    comboKnockbackMult: 1.15,
                    uDanoMult: 1.08,
                    especialDanoMult: 1.05,
                    especialLarguraMult: 1.16,
                    ultimateRaioMult: 1.08,
                    iaPreferencia: { meleeBias: 1.18, heavyBias: 1.24, guardBias: 0.80 }
                }
            }
        },
        raditz: {
            titulo: "Invasor Ágil & Double Sunday",
            comboVelMult: 1.04,
            projetilVelMult: 1.06,
            rajadaIntervaloMult: 0.90,
            especialCooldownMult: 0.94,
            iaPreferencia: { meleeBias: 1.12, beamBias: 1.16, kiBias: 1.12 }
        },
        nappa: {
            titulo: "Força Bruta & Bomber DX",
            comboDanoMult: 1.05,
            comboKnockbackMult: 1.12,
            uDanoMult: 1.08,
            especialDanoMult: 1.04,
            ultimateLarguraMult: 1.08,
            danoGuardaRecebidoMult: 0.94,
            iaPreferencia: { meleeBias: 1.14, heavyBias: 1.22, beamBias: 1.12, ultimateBias: 1.12 }
        },

        // --- MAJINS ---
        buu_gordo: {
            titulo: "Resistência e Regeneração",
            curaMult: 1.18,
            danoGuardaRecebidoMult: 0.90,
            elasticoPuxaoMult: 1.12,
            ultimateRaioMult: 1.06,
            iaPreferencia: { guardBias: 1.12, heavyBias: 1.08, ultimateBias: 1.12 }
        },
        super_buu: {
            titulo: "Predador Versátil",
            elasticoAlcanceMult: 1.08,
            comboAlcanceMult: 1.05,
            especialDanoMult: 1.05,
            ultimateRaioMult: 1.05,
            iaPreferencia: { meleeBias: 1.08, kiBias: 1.10, ultimateBias: 1.10 },
            formas: {
                "BUUCCOLO": {
                    especialVelMult: 1.16,
                    especialPenetracaoBonus: 0.10,
                    especialPrepMult: 0.88,
                    iaPreferencia: { beamBias: 1.22, guardBias: 1.12 }
                },
                "BUUTENKS": {
                    comboVelMult: 1.14,
                    teleporteCustoMult: 0.85,
                    rajadaQtdBonus: 1,
                    rajadaIntervaloMult: 0.88,
                    iaPreferencia: { meleeBias: 1.14, kiBias: 1.16, beamBias: 1.14 }
                },
                "BUUHAN": {
                    especialDanoMult: 1.06,
                    ultimateDanoMult: 1.06,
                    ultimateRaioMult: 1.12,
                    iaPreferencia: { beamBias: 1.16, ultimateBias: 1.20, meleeBias: 1.12 }
                }
            }
        },
        kid_buu: {
            titulo: "Pressão Ágil e Soco Elástico Veloz",
            elasticoVelMult: 1.24,
            elasticoCooldownMult: 0.84,
            comboVelMult: 1.06,
            especialCooldownMult: 0.92,
            ultimateCargaMult: 0.90,
            iaPreferencia: { meleeBias: 1.18, kiBias: 1.22, ultimateBias: 1.15, preferredDistMaxMult: 0.85 }
        },
        majin_kuu: {
            titulo: "Agilidade Imprevisível",
            projetilConeMult: 1.15,
            elasticoVelMult: 1.12,
            teleporteCustoMult: 0.92,
            comboVelMult: 1.04,
            iaPreferencia: { kiBias: 1.15, meleeBias: 1.06 }
        },
        majin_duu: {
            titulo: "Impacto Elástico Pesado",
            elasticoDanoMult: 1.07,
            comboKnockbackMult: 1.10,
            uDanoMult: 1.06,
            ultimateDanoMult: 1.05,
            iaPreferencia: { heavyBias: 1.14, meleeBias: 1.10 }
        },

        // --- NAMEKUSEIJINS ---
        piccolo: {
            titulo: "Makankosappo Perfurante de Alta Velocidade",
            especialVelMult: 1.20,
            especialPenetracaoBonus: 0.12,
            especialPrepMult: 0.86,
            comboAlcanceMult: 1.05,
            ultimateCargaMult: 0.92,
            iaPreferencia: { beamBias: 1.24, guardBias: 1.10 },
            formas: {
                "POTENCIAL DESBLOQUEADO": {
                    especialVelMult: 1.24,
                    especialPenetracaoBonus: 0.15,
                    especialPrepMult: 0.82,
                    comboVelMult: 1.05,
                    iaPreferencia: { beamBias: 1.25, meleeBias: 1.10 }
                },
                "ORANGE PICCOLO": {
                    especialVelMult: 1.16,
                    especialPenetracaoBonus: 0.14,
                    comboDanoMult: 1.07,
                    comboKnockbackMult: 1.10,
                    uDanoMult: 1.08,
                    iaPreferencia: { meleeBias: 1.15, heavyBias: 1.18, beamBias: 1.15 }
                }
            }
        },
        lord_slug: {
            titulo: "Conquistador Implacável",
            especialPenetracaoBonus: 0.08,
            especialDanoMult: 1.05,
            uDanoMult: 1.06,
            ultimateDanoMult: 1.05,
            iaPreferencia: { meleeBias: 1.08, heavyBias: 1.12, beamBias: 1.10 },
            formas: {
                "FORMA GIGANTE": {
                    comboDanoMult: 1.06,
                    comboKnockbackMult: 1.14,
                    uDanoMult: 1.08,
                    especialPenetracaoBonus: 0.10,
                    iaPreferencia: { meleeBias: 1.15, heavyBias: 1.20 }
                }
            }
        },
        nail: {
            titulo: "Guardião Namekuseijin",
            comboVelMult: 1.05,
            especialPenetracaoBonus: 0.08,
            especialPrepMult: 0.92,
            danoGuardaRecebidoMult: 0.94,
            iaPreferencia: { guardBias: 1.14, beamBias: 1.12 }
        },

        // --- ANDROIDES ---
        androide_17: {
            titulo: "Controle e Pressão Constante",
            projetilVelMult: 1.10,
            projetilCooldownMult: 0.88,
            especialCooldownMult: 0.90,
            comboVelMult: 1.04,
            barreiraDuracaoBonus: 0.25,
            iaPreferencia: { kiBias: 1.18, guardBias: 1.10, beamBias: 1.12 }
        },
        androide_18: {
            titulo: "Pressão Contínua e Canhão Duplo",
            projetilVelMult: 1.10,
            projetilCooldownMult: 0.88,
            rajadaQtdBonus: 1,
            rajadaIntervaloMult: 0.84,
            especialCooldownMult: 0.92,
            comboVelMult: 1.05,
            iaPreferencia: { kiBias: 1.20, beamBias: 1.22, meleeBias: 1.08 }
        },
        androide_16: {
            titulo: "Blindagem e Poder Pesado",
            uDanoMult: 1.08,
            comboKnockbackMult: 1.10,
            danoGuardaRecebidoMult: 0.92,
            especialLarguraMult: 1.12,
            ultimateDanoMult: 1.06,
            iaPreferencia: { heavyBias: 1.16, guardBias: 1.10, beamBias: 1.08 }
        },
        cell: {
            titulo: "Bio-Androide Perfeito",
            comboVelMult: 1.04,
            especialVelMult: 1.08,
            especialPrepMult: 0.92,
            iaPreferencia: { meleeBias: 1.10, beamBias: 1.16, kiBias: 1.12 },
            formas: {
                "CELL PERFEITO": {
                    comboDanoMult: 1.05,
                    especialDanoMult: 1.05,
                    ultimateDanoMult: 1.05,
                    iaPreferencia: { meleeBias: 1.14, beamBias: 1.20, ultimateBias: 1.16 }
                },
                "CELL SUPER PERFEITO": {
                    comboDanoMult: 1.07,
                    uDanoMult: 1.08,
                    especialDanoMult: 1.06,
                    ultimateDanoMult: 1.08,
                    ultimateRaioMult: 1.10,
                    iaPreferencia: { meleeBias: 1.18, heavyBias: 1.18, beamBias: 1.22, ultimateBias: 1.24 }
                }
            }
        },

        // --- ICEJINS / CLÃ DO FREEZA ---
        freeza: {
            titulo: "Precisão Cruel e Disco Cortante",
            projetilVelMult: 1.04,
            especialVelMult: 1.06,
            especialPenetracaoBonus: 0,
            ultimateRaioMult: 1.05,
            iaPreferencia: { kiBias: 1.16, beamBias: 1.18, ultimateBias: 1.12, preferredDistMinMult: 1.05 },
            formas: {
                "100% PODER": {
                    comboDanoMult: 1.05,
                    uDanoMult: 1.06,
                    comboKnockbackMult: 1.08,
                    iaPreferencia: { meleeBias: 1.16, heavyBias: 1.14, beamBias: 1.06 }
                }
            }
        },
        cooler: {
            titulo: "Ofensiva Implacável e Raio Perfurante",
            comboVelMult: 1.04,
            especialVelMult: 1.10,
            especialPenetracaoBonus: 0.05,
            ultimateDanoMult: 1.04,
            iaPreferencia: { meleeBias: 1.10, beamBias: 1.12, heavyBias: 1.08 },
            formas: {
                "5ª FORMA": {
                    comboDanoMult: 1.06,
                    uDanoMult: 1.08,
                    comboKnockbackMult: 1.10,
                    especialPenetracaoBonus: 0.08,
                    iaPreferencia: { meleeBias: 1.18, heavyBias: 1.16, beamBias: 1.10 }
                }
            }
        },
        rei_cold: {
            titulo: "Soberania Imperial e Poder Esmagador",
            comboDanoMult: 1.05,
            uDanoMult: 1.08,
            comboKnockbackMult: 1.12,
            especialLarguraMult: 1.14,
            ultimateDanoMult: 1.06,
            ultimateRaioMult: 1.08,
            danoGuardaRecebidoMult: 0.94,
            iaPreferencia: { meleeBias: 1.12, heavyBias: 1.18, beamBias: 1.10, guardBias: 1.08 }
        },

        // --- HUMANOS ---
        kuririn: {
            titulo: "Mestre Tático e Kienzan Cortante",
            especialVelMult: 1.06,
            comboVelMult: 1.04,
            teleporteCustoMult: 0.95,
            iaPreferencia: { guardBias: 1.12, beamBias: 1.16, kiBias: 1.10 }
        },
        tenshinhan: {
            titulo: "Artes Marciais e Foco do Terceiro Olho",
            comboDanoMult: 1.04,
            comboVelMult: 1.04,
            especialVelMult: 1.12,
            ultimateDanoMult: 1.04,
            iaPreferencia: { meleeBias: 1.12, beamBias: 1.14, ultimateBias: 1.08 }
        },
        mestre_kame: {
            titulo: "Mestre Tartaruga e Forma 100%",
            especialDanoMult: 1.05,
            ultimateDanoMult: 1.05,
            danoGuardaRecebidoMult: 0.94,
            iaPreferencia: { guardBias: 1.14, beamBias: 1.16, ultimateBias: 1.12 },
            formas: {
                "100% MUSCULOSO": {
                    comboDanoMult: 1.06,
                    uDanoMult: 1.08,
                    comboKnockbackMult: 1.12,
                    iaPreferencia: { meleeBias: 1.16, heavyBias: 1.18, beamBias: 1.08 }
                }
            }
        },

        // --- DEMÔNIOS ---
        dabura: {
            titulo: "Rei do Mundo dos Demônios",
            comboDanoMult: 1.05,
            uDanoMult: 1.06,
            especialLarguraMult: 1.08,
            ultimateRaioMult: 1.05,
            iaPreferencia: { meleeBias: 1.12, heavyBias: 1.12, beamBias: 1.10, kiBias: 1.08 }
        },
        super_janemba: {
            titulo: "Corte Dimensional e Teleporte em Blocos",
            comboVelMult: 1.06,
            especialVelMult: 1.08,
            teleporteCustoMult: 0.94,
            iaPreferencia: { meleeBias: 1.16, beamBias: 1.14, kiBias: 1.10, preferredDistMaxMult: 0.88 }
        },

        // --- SHIN-JIN / KAIS ---
        shin: {
            titulo: "Kaiohshin do Leste",
            especialVelMult: 1.08,
            teleporteCustoMult: 0.94,
            curaMult: 1.05,
            iaPreferencia: { guardBias: 1.16, beamBias: 1.16, ultimateBias: 1.08, preferredDistMinMult: 1.06 }
        },
        kibito: {
            titulo: "Guardião Supremo do Kai Kai",
            comboVelMult: 1.04,
            teleporteCustoMult: 0.92,
            especialVelMult: 1.06,
            iaPreferencia: { meleeBias: 1.08, beamBias: 1.12, guardBias: 1.08 }
        },
        zamasu: {
            titulo: "Aprendiz Kaiohshin Imortal",
            comboVelMult: 1.04,
            especialPenetracaoBonus: 0.05,
            danoGuardaRecebidoMult: 0.95,
            iaPreferencia: { guardBias: 1.15, beamBias: 1.14, meleeBias: 1.08 }
        },

        // --- DEUSES DA DESTRUIÇÃO ---
        beerus: {
            titulo: "Deus da Destruição do Universo 7",
            comboVelMult: 1.08,
            comboDanoMult: 1.04,
            especialVelMult: 1.10,
            ultimateDanoMult: 1.05,
            iaPreferencia: { meleeBias: 1.16, heavyBias: 1.12, beamBias: 1.16, ultimateBias: 1.10 }
        },
        toppo: {
            titulo: "Líder da Tropa do Orgulho",
            uDanoMult: 1.06,
            comboKnockbackMult: 1.10,
            danoGuardaRecebidoMult: 0.95,
            iaPreferencia: { meleeBias: 1.12, heavyBias: 1.16, beamBias: 1.10 },
            formas: {
                "TOPPO (GoD)": {
                    comboDanoMult: 1.06,
                    uDanoMult: 1.10,
                    especialVelMult: 1.10,
                    ultimateDanoMult: 1.08,
                    iaPreferencia: { meleeBias: 1.18, heavyBias: 1.22, beamBias: 1.18, ultimateBias: 1.15 }
                }
            }
        },

        // --- ANJOS ---
        whis: {
            titulo: "Mestre Angelical do Universo 7",
            comboVelMult: 1.06,
            especialVelMult: 1.08,
            especialPenetracaoBonus: 0.04,
            danoGuardaRecebidoMult: 0.94,
            iaPreferencia: { guardBias: 1.18, beamBias: 1.16, preferredDistMinMult: 1.08 }
        },
        vados: {
            titulo: "Guia Angelical do Universo 6",
            projetilVelMult: 1.04,
            especialVelMult: 1.05,
            ultimateDanoMult: 1.02,
            iaPreferencia: { kiBias: 1.12, beamBias: 1.14, ultimateBias: 1.10, preferredDistMinMult: 1.10 }
        },

        // --- TSUFURUJINS ---
        baby_vegeta: {
            titulo: "Parasita Tsufurujin & Oozaru Dourado",
            comboVelMult: 1.04,
            especialDanoMult: 1.05,
            ultimateRaioMult: 1.05,
            iaPreferencia: { meleeBias: 1.14, beamBias: 1.14, heavyBias: 1.10 },
            formas: {
                "SUPER BABY 2": {
                    comboDanoMult: 1.06,
                    uDanoMult: 1.08,
                    especialDanoMult: 1.06,
                    ultimateDanoMult: 1.05,
                    iaPreferencia: { meleeBias: 1.18, heavyBias: 1.16, beamBias: 1.18, ultimateBias: 1.14 }
                },
                "OOZARU DOURADO": {
                    comboDanoMult: 1.08,
                    comboKnockbackMult: 1.15,
                    uDanoMult: 1.10,
                    especialDanoMult: 1.06,
                    especialLarguraMult: 1.14,
                    iaPreferencia: { meleeBias: 1.20, heavyBias: 1.24, beamBias: 1.16, guardBias: 0.85 }
                }
            }
        },
        hatchiyack: {
            titulo: "Máquina de Ódio Tsufurujin",
            uDanoMult: 1.08,
            comboKnockbackMult: 1.12,
            especialLarguraMult: 1.10,
            ultimateRaioMult: 1.06,
            danoGuardaRecebidoMult: 0.94,
            iaPreferencia: { meleeBias: 1.14, heavyBias: 1.20, beamBias: 1.12, ultimateBias: 1.12 }
        },

        // --- DRAGON BALL SUPER & SUPER HERO (v12.5) ---
        goku_super: {
            titulo: "Ascensão Divina Saiyajin",
            comboVelMult: 1.04,
            especialVelMult: 1.06,
            especialPrepMult: 0.93,
            ultimateRaioMult: 1.06,
            iaPreferencia: { meleeBias: 1.10, beamBias: 1.12, ultimateBias: 1.08 },
            formas: {
                "SSJ GOD": {
                    comboVelMult: 1.08,
                    teleporteCustoMult: 0.92,
                    especialPrepMult: 0.90,
                    iaPreferencia: { meleeBias: 1.14, guardBias: 1.10, beamBias: 1.10 }
                },
                "SSJ BLUE": {
                    comboDanoMult: 1.05,
                    especialDanoMult: 1.07,
                    especialVelMult: 1.10,
                    especialLarguraMult: 1.08,
                    iaPreferencia: { meleeBias: 1.16, beamBias: 1.18, heavyBias: 1.08 }
                },
                "BLUE KAIOKEN": {
                    comboDanoMult: 1.08,
                    comboVelMult: 1.12,
                    especialDanoMult: 1.10,
                    especialVelMult: 1.12,
                    iaPreferencia: { meleeBias: 1.24, beamBias: 1.20, heavyBias: 1.14, guardBias: 0.92 }
                }
            }
        },
        goku_ui: {
            titulo: "Instinto Superior & Autonomia",
            comboVelMult: 1.08,
            teleporteCustoMult: 0.90,
            especialVelMult: 1.10,
            especialPrepMult: 0.88,
            danoGuardaRecebidoMult: 0.94,
            iaPreferencia: { meleeBias: 1.16, guardBias: 1.18, beamBias: 1.14 },
            formas: {
                "INSTINTO SUPERIOR COMPLETO": {
                    comboDanoMult: 1.06,
                    comboVelMult: 1.14,
                    teleporteCustoMult: 0.85,
                    especialDanoMult: 1.08,
                    especialVelMult: 1.14,
                    especialPrepMult: 0.85,
                    iaPreferencia: { meleeBias: 1.24, guardBias: 1.22, beamBias: 1.20, ultimateBias: 1.12 }
                }
            }
        },
        vegeta_super: {
            titulo: "Orgulho Divino & Gamma Burst",
            projetilVelMult: 1.08,
            especialVelMult: 1.08,
            especialCooldownMult: 0.92,
            ultimateDanoMult: 1.06,
            iaPreferencia: { beamBias: 1.18, meleeBias: 1.10, ultimateBias: 1.14 },
            formas: {
                "SSJ GOD": {
                    comboVelMult: 1.08,
                    teleporteCustoMult: 0.92,
                    especialVelMult: 1.10,
                    iaPreferencia: { meleeBias: 1.16, beamBias: 1.16 }
                },
                "SSJ BLUE": {
                    comboDanoMult: 1.05,
                    especialDanoMult: 1.06,
                    ultimateDanoMult: 1.08,
                    iaPreferencia: { meleeBias: 1.14, beamBias: 1.20, ultimateBias: 1.16 }
                },
                "BLUE EVOLUTION": {
                    comboDanoMult: 1.07,
                    uDanoMult: 1.10,
                    comboKnockbackMult: 1.12,
                    especialDanoMult: 1.08,
                    especialLarguraMult: 1.12,
                    ultimateDanoMult: 1.10,
                    iaPreferencia: { meleeBias: 1.18, heavyBias: 1.20, beamBias: 1.24, ultimateBias: 1.20 }
                }
            }
        },
        freeza_super: {
            titulo: "Imperador Dourado",
            projetilVelMult: 1.06,
            especialVelMult: 1.10,
            rajadaQtdBonus: 1,
            rajadaIntervaloMult: 0.88,
            ultimateRaioMult: 1.06,
            iaPreferencia: { kiBias: 1.18, beamBias: 1.20, ultimateBias: 1.14, preferredDistMinMult: 1.05 },
            formas: {
                "GOLDEN FREEZA": {
                    comboDanoMult: 1.06,
                    comboVelMult: 1.10,
                    especialDanoMult: 1.07,
                    especialVelMult: 1.14,
                    rajadaQtdBonus: 2,
                    rajadaIntervaloMult: 0.82,
                    iaPreferencia: { meleeBias: 1.18, kiBias: 1.20, beamBias: 1.22, ultimateBias: 1.16 }
                }
            }
        },
        goku_black: {
            titulo: "Foice Sombria & Justiça Divina",
            comboVelMult: 1.06,
            especialVelMult: 1.08,
            especialPenetracaoBonus: 0.04,
            teleporteCustoMult: 0.92,
            iaPreferencia: { meleeBias: 1.14, beamBias: 1.16, guardBias: 1.08 },
            formas: {
                "SSJ ROSÉ": {
                    comboDanoMult: 1.06,
                    comboVelMult: 1.08,
                    especialDanoMult: 1.08,
                    especialVelMult: 1.12,
                    especialPenetracaoBonus: 0.08,
                    ultimateDanoMult: 1.06,
                    iaPreferencia: { meleeBias: 1.20, beamBias: 1.24, kiBias: 1.14 }
                }
            }
        },
        gohan_beast: {
            titulo: "Despertar Beast & Makankosappo",
            comboDanoMult: 1.06,
            comboKnockbackMult: 1.10,
            uDanoMult: 1.08,
            especialDanoMult: 1.07,
            especialPenetracaoBonus: 0.05,
            ultimateDanoMult: 1.06,
            ultimateRaioMult: 1.08,
            iaPreferencia: { meleeBias: 1.18, heavyBias: 1.18, beamBias: 1.20, ultimateBias: 1.18 }
        },
        jiren: {
            titulo: "Muralha Absoluta do Universo 11",
            comboDanoMult: 1.06,
            comboKnockbackMult: 1.12,
            uDanoMult: 1.08,
            especialDanoMult: 1.06,
            ultimateDanoMult: 1.08,
            ultimateRaioMult: 1.10,
            danoGuardaRecebidoMult: 0.92,
            iaPreferencia: { meleeBias: 1.18, heavyBias: 1.22, beamBias: 1.16, guardBias: 1.12, ultimateBias: 1.18 },
            formas: {
                "FULL POWER": {
                    comboDanoMult: 1.09,
                    comboKnockbackMult: 1.16,
                    uDanoMult: 1.12,
                    especialDanoMult: 1.09,
                    ultimateDanoMult: 1.12,
                    ultimateRaioMult: 1.14,
                    danoGuardaRecebidoMult: 0.88,
                    iaPreferencia: { meleeBias: 1.24, heavyBias: 1.26, beamBias: 1.22, ultimateBias: 1.24 }
                }
            }
        },

        // --- FUSÕES (v13.5) ---
        vegito_z: {
            titulo: "Espada de Ki & Orgulho Potara",
            comboDanoMult: 1.05,
            comboVelMult: 1.08,
            especialDanoMult: 1.06,
            especialPenetracaoBonus: 0.05,
            ultimateDanoMult: 1.06,
            iaPreferencia: { meleeBias: 1.18, heavyBias: 1.12, beamBias: 1.16, ultimateBias: 1.16 },
            formas: {
                "SUPER VEGITO": {
                    comboDanoMult: 1.08,
                    comboVelMult: 1.10,
                    especialDanoMult: 1.08,
                    ultimateDanoMult: 1.09,
                    ultimateLarguraMult: 1.08,
                    iaPreferencia: { meleeBias: 1.22, beamBias: 1.20, ultimateBias: 1.20 }
                }
            }
        },
        gogeta_z: {
            titulo: "Punidor de Almas & Velocidade Metamoru",
            comboVelMult: 1.10,
            teleporteCustoMult: 0.90,
            especialVelMult: 1.08,
            ultimateDanoMult: 1.06,
            ultimateRaioMult: 1.08,
            iaPreferencia: { meleeBias: 1.20, beamBias: 1.16, ultimateBias: 1.20, preferredDistMaxMult: 0.92 },
            formas: {
                "SUPER GOGETA": {
                    comboDanoMult: 1.07,
                    comboVelMult: 1.12,
                    teleporteCustoMult: 0.86,
                    ultimateDanoMult: 1.10,
                    ultimateRaioMult: 1.12,
                    iaPreferencia: { meleeBias: 1.24, heavyBias: 1.14, beamBias: 1.18, ultimateBias: 1.24 }
                }
            }
        },
        vegito_super: {
            titulo: "Final Kamehameha Divino & Potara Azul",
            comboDanoMult: 1.06,
            comboVelMult: 1.08,
            especialDanoMult: 1.07,
            especialPenetracaoBonus: 0.06,
            ultimateDanoMult: 1.08,
            iaPreferencia: { meleeBias: 1.20, beamBias: 1.22, ultimateBias: 1.20 },
            formas: {
                "VEGITO BLUE": {
                    comboDanoMult: 1.09,
                    comboVelMult: 1.10,
                    especialDanoMult: 1.10,
                    ultimateDanoMult: 1.12,
                    ultimateLarguraMult: 1.10,
                    iaPreferencia: { meleeBias: 1.24, beamBias: 1.25, ultimateBias: 1.22 }
                }
            }
        },
        gogeta_super: {
            titulo: "Stardust Fall & Full Force Kamehameha",
            comboVelMult: 1.10,
            teleporteCustoMult: 0.90,
            especialVelMult: 1.10,
            rajadaQtdBonus: 1,
            rajadaIntervaloMult: 0.88,
            ultimateDanoMult: 1.08,
            iaPreferencia: { meleeBias: 1.20, kiBias: 1.16, beamBias: 1.22, ultimateBias: 1.20 },
            formas: {
                "GOGETA BLUE": {
                    comboDanoMult: 1.08,
                    comboVelMult: 1.14,
                    teleporteCustoMult: 0.85,
                    especialDanoMult: 1.08,
                    rajadaQtdBonus: 2,
                    rajadaIntervaloMult: 0.82,
                    ultimateDanoMult: 1.12,
                    ultimateLarguraMult: 1.10,
                    iaPreferencia: { meleeBias: 1.24, beamBias: 1.26, ultimateBias: 1.24 }
                }
            }
        },
        zamasu_fundido: {
            titulo: "Divindade Absoluta & Relâmpago da Absolvição",
            especialDanoMult: 1.06,
            especialPenetracaoBonus: 0.06,
            ultimateDanoMult: 1.08,
            ultimateRaioMult: 1.08,
            danoGuardaRecebidoMult: 0.94,
            curaMult: 1.08,
            iaPreferencia: { beamBias: 1.20, guardBias: 1.14, ultimateBias: 1.20, preferredDistMinMult: 1.05 },
            formas: {
                "CORPO CORROMPIDO": {
                    comboDanoMult: 1.08,
                    uDanoMult: 1.12,
                    comboKnockbackMult: 1.14,
                    especialDanoMult: 1.08,
                    ultimateDanoMult: 1.10,
                    ultimateRaioMult: 1.12,
                    danoGuardaRecebidoMult: 0.90,
                    iaPreferencia: { meleeBias: 1.20, heavyBias: 1.22, beamBias: 1.18, ultimateBias: 1.22 }
                }
            }
        },
        yamcha: {
            titulo: "Estilo Lobo & Controle do Sokidan",
            comboVelMult: 1.08,
            especialDanoMult: 1.05,
            ultimateDanoMult: 1.06,
            iaPreferencia: { meleeBias: 1.16, beamBias: 1.10, dashBias: 1.12 }
        },
        yajirobe: {
            titulo: "Espadachim Rústico & Semente de Bolso",
            comboDanoMult: 1.05,
            uDanoMult: 1.10,
            especialDanoMult: 1.06,
            iaPreferencia: { meleeBias: 1.12, heavyBias: 1.18, guardBias: 1.08 }
        },
        chaos: {
            titulo: "Telecinese & Escola da Garça",
            especialVelMult: 1.08,
            especialDanoMult: 1.05,
            ultimateRaioMult: 1.10,
            iaPreferencia: { beamBias: 1.18, guardBias: 1.10, preferredDistMinMult: 1.08 }
        },
        tao_pai_pai: {
            titulo: "Assassino Profissional & Cyborg",
            comboDanoMult: 1.06,
            comboVelMult: 1.06,
            especialDanoMult: 1.06,
            iaPreferencia: { meleeBias: 1.16, beamBias: 1.12, heavyBias: 1.12 },
            formas: {
                "CYBORG TAO PAI PAI": {
                    comboDanoMult: 1.10,
                    uDanoMult: 1.14,
                    ultimateDanoMult: 1.10,
                    iaPreferencia: { meleeBias: 1.20, heavyBias: 1.22, beamBias: 1.14 }
                }
            }
        },
        general_blue: {
            titulo: "Oficial da Red Ribbon & Paralisia Ocular",
            comboVelMult: 1.04,
            especialDanoMult: 1.04,
            teleporteCustoMult: 0.94,
            iaPreferencia: { beamBias: 1.14, guardBias: 1.14, heavyBias: 1.08 }
        },
        robo_pilaf: {
            titulo: "Mecha Blindado do Imperador Pilaf",
            especialDanoMult: 1.06,
            especialLarguraMult: 1.10,
            danoGuardaRecebidoMult: 0.92,
            iaPreferencia: { beamBias: 1.22, ultimateBias: 1.16, preferredDistMinMult: 1.10 }
        },
        mr_satan: {
            titulo: "Campeão Mundial & Blefe Dramático",
            comboVelMult: 1.06,
            teleporteCustoMult: 0.90,
            danoGuardaRecebidoMult: 0.95,
            iaPreferencia: { guardBias: 1.18, meleeBias: 1.08, dashBias: 1.14 }
        },
        androide_8: {
            titulo: "Gigante Gentil & Fúria Protetora",
            comboDanoMult: 1.06,
            uDanoMult: 1.10,
            danoGuardaRecebidoMult: 0.88,
            iaPreferencia: { heavyBias: 1.20, guardBias: 1.16, meleeBias: 1.12 }
        },
        sargento_metalico: {
            titulo: "Blindagem Pesada da Torre Músculo",
            uDanoMult: 1.08,
            especialDanoMult: 1.06,
            danoGuardaRecebidoMult: 0.86,
            comboKnockbackMult: 1.14,
            iaPreferencia: { heavyBias: 1.18, beamBias: 1.16, guardBias: 1.14 }
        },
        capitao_ginyu: {
            titulo: "Líder Tático das Forças Especiais Ginyu",
            comboDanoMult: 1.05,
            uDanoMult: 1.06,
            especialDanoMult: 1.06,
            ultimateDanoMult: 1.06,
            iaPreferencia: { meleeBias: 1.16, beamBias: 1.14, heavyBias: 1.12, ultimateBias: 1.12 }
        },
        recoome: {
            titulo: "Força Bruta & Resistência de Elite",
            uDanoMult: 1.12,
            comboKnockbackMult: 1.15,
            danoGuardaRecebidoMult: 0.88,
            especialDanoMult: 1.06,
            iaPreferencia: { heavyBias: 1.22, meleeBias: 1.14, guardBias: 1.12 }
        },
        burter: {
            titulo: "O Ser Mais Rápido do Universo",
            comboVelMult: 1.12,
            projetilVelMult: 1.10,
            teleporteCustoMult: 0.90,
            iaPreferencia: { meleeBias: 1.22, dashBias: 1.20, beamBias: 1.08 }
        },
        jeice: {
            titulo: "Cometa Escarlate de Energia",
            especialDanoMult: 1.08,
            especialVelMult: 1.08,
            ultimateDanoMult: 1.06,
            iaPreferencia: { beamBias: 1.22, kiBias: 1.16, ultimateBias: 1.16 }
        },
        guldo: {
            titulo: "Poder Psíquico & Controle Temporal",
            especialVelMult: 1.08,
            especialPenetracaoBonus: 0.05,
            danoGuardaRecebidoMult: 0.94,
            iaPreferencia: { beamBias: 1.18, guardBias: 1.16, preferredDistMinMult: 1.08 }
        },
        androide_20: {
            titulo: "Cientista Cibernético & Absorção de Energia",
            especialDanoMult: 1.06,
            especialVelMult: 1.08,
            danoGuardaRecebidoMult: 0.92,
            iaPreferencia: { beamBias: 1.16, guardBias: 1.18, heavyBias: 1.14 }
        },
        androide_19: {
            titulo: "Modelo de Absorção Blindado",
            uDanoMult: 1.08,
            danoGuardaRecebidoMult: 0.88,
            comboKnockbackMult: 1.12,
            iaPreferencia: { heavyBias: 1.18, guardBias: 1.16, meleeBias: 1.10 }
        },
        yakon: {
            titulo: "Fera Sombria Devoradora de Luz",
            comboDanoMult: 1.08,
            uDanoMult: 1.12,
            danoGuardaRecebidoMult: 0.90,
            iaPreferencia: { meleeBias: 1.22, heavyBias: 1.20, beamBias: 1.08 }
        },
        evil_buu: {
            titulo: "Pura Maldade Cinzenta",
            comboVelMult: 1.08,
            especialDanoMult: 1.06,
            teleporteCustoMult: 0.92,
            iaPreferencia: { meleeBias: 1.18, beamBias: 1.16, dashBias: 1.14 }
        },
        goku_gt: {
            titulo: "Instinto Saiyajin & Forma Primal SSJ4",
            comboDanoMult: 1.06,
            comboVelMult: 1.08,
            especialDanoMult: 1.06,
            ultimateDanoMult: 1.08,
            iaPreferencia: { meleeBias: 1.16, beamBias: 1.14, ultimateBias: 1.16 }
        },
        vegeta_gt: {
            titulo: "Orgulho Saiyajin & Final Shine",
            uDanoMult: 1.06,
            especialDanoMult: 1.08,
            ultimateDanoMult: 1.08,
            danoGuardaRecebidoMult: 0.92,
            iaPreferencia: { beamBias: 1.18, heavyBias: 1.14, meleeBias: 1.12 }
        },
        gogeta_ssj4: {
            titulo: "Poder Absoluto da Fusão SSJ4",
            comboVelMult: 1.10,
            comboDanoMult: 1.08,
            especialDanoMult: 1.08,
            ultimateDanoMult: 1.10,
            teleporteCustoMult: 0.88,
            iaPreferencia: { meleeBias: 1.20, beamBias: 1.20, ultimateBias: 1.22, dashBias: 1.16 }
        },
        uub: {
            titulo: "Reencarnação Pura & Poder Majuub",
            comboVelMult: 1.06,
            especialDanoMult: 1.05,
            curaMult: 1.08,
            iaPreferencia: { meleeBias: 1.14, beamBias: 1.12, kiBias: 1.10 }
        },
        super_17: {
            titulo: "Androide Supremo dos Dois Infernos",
            especialDanoMult: 1.08,
            danoGuardaRecebidoMult: 0.90,
            uDanoMult: 1.08,
            iaPreferencia: { beamBias: 1.18, guardBias: 1.18, heavyBias: 1.14 }
        },
        nuova_shenron: {
            titulo: "Chama Solar da Esfera de 4 Estrelas",
            comboVelMult: 1.10,
            especialVelMult: 1.10,
            especialDanoMult: 1.06,
            iaPreferencia: { meleeBias: 1.16, dashBias: 1.18, beamBias: 1.14 }
        },
        eis_shenron: {
            titulo: "Artimanha Criogênica da Esfera de 3 Estrelas",
            especialPenetracaoBonus: 0.06,
            danoGuardaRecebidoMult: 0.93,
            especialVelMult: 1.08,
            iaPreferencia: { beamBias: 1.16, guardBias: 1.16, preferredDistMinMult: 1.08 }
        },
        omega_shenron: {
            titulo: "Dragão Maligno Supremo da Energia Negativa",
            comboDanoMult: 1.08,
            uDanoMult: 1.12,
            ultimateDanoMult: 1.10,
            danoGuardaRecebidoMult: 0.86,
            iaPreferencia: { heavyBias: 1.20, meleeBias: 1.16, ultimateBias: 1.18 }
        },
        bardock: {
            titulo: "Guerreiro Rebelde & Vingador dos Saiyajins",
            comboDanoMult: 1.06,
            comboVelMult: 1.05,
            especialDanoMult: 1.06,
            ultimateDanoMult: 1.06,
            iaPreferencia: { meleeBias: 1.16, beamBias: 1.14, heavyBias: 1.12 }
        },
        turles: {
            titulo: "Pirata Saiyajin & Fruto da Árvore do Poder",
            comboVelMult: 1.07,
            especialVelMult: 1.08,
            especialDanoMult: 1.05,
            teleporteCustoMult: 0.94,
            iaPreferencia: { meleeBias: 1.14, beamBias: 1.14, kiBias: 1.10 }
        },
        metal_cooler: {
            titulo: "Corpo Cromado & Núcleo da Estrela Gete",
            especialDanoMult: 1.06,
            danoGuardaRecebidoMult: 0.90,
            curaMult: 1.08,
            iaPreferencia: { beamBias: 1.16, guardBias: 1.16, preferredDistMinMult: 1.08 }
        },
        androide_13: {
            titulo: "Fusão Cibernética & Super Androide 13",
            comboDanoMult: 1.06,
            uDanoMult: 1.08,
            ultimateDanoMult: 1.06,
            danoGuardaRecebidoMult: 0.92,
            iaPreferencia: { meleeBias: 1.15, heavyBias: 1.16, beamBias: 1.12 }
        },
        androide_14: {
            titulo: "Colosso Silencioso & Lâmina de Energia",
            comboDanoMult: 1.08,
            uDanoMult: 1.12,
            danoGuardaRecebidoMult: 0.88,
            especialPenetracaoBonus: 0.05,
            iaPreferencia: { heavyBias: 1.20, meleeBias: 1.16, guardBias: 1.12 }
        },
        androide_15: {
            titulo: "Velocidade Cibernética & Barragem Laser",
            comboVelMult: 1.08,
            projetilVelMult: 1.08,
            teleporteCustoMult: 0.90,
            especialCooldownMult: 0.94,
            iaPreferencia: { kiBias: 1.16, beamBias: 1.14, meleeBias: 1.10 }
        },
        bojack: {
            titulo: "Tirano do Clã Hera & Full Power",
            comboDanoMult: 1.07,
            uDanoMult: 1.08,
            especialDanoMult: 1.06,
            ultimateDanoMult: 1.08,
            iaPreferencia: { meleeBias: 1.16, heavyBias: 1.16, beamBias: 1.14 }
        },
        tapion: {
            titulo: "Herói de Konats, Espada Valente & Ocarina",
            especialPenetracaoBonus: 0.06,
            danoGuardaRecebidoMult: 0.92,
            barreiraDuracaoBonus: 0.15,
            iaPreferencia: { beamBias: 1.15, guardBias: 1.18, preferredDistMinMult: 1.06 }
        }
    };

    const EXPLOSAO_KI_PADRAO = {
        tipo: "recurso",
        subtipo: "explosao_ki",
        nome: "EXPLOSÃO DE KI",
        custoKi: 35,
        cooldown: 12.0,
        duracao: 6.0,
        danoMult: 1.12,
        velMult: 1.10,
        cor: "#fde047"
    };

    const TRANSFORMACOES_E_RECURSOS = {
        goku_jovem: {
            tipo: "recurso",
            subtipo: "bastao_magico",
            nome: "BASTÃO MÁGICO",
            custoKi: 30,
            cooldown: 11.0,
            duracao: 6.0,
            alcanceMult: 1.18,
            velComboMult: 1.12,
            cor: "#ef4444"
        },
        raditz: {
            tipo: "recurso",
            subtipo: "orgulho_saiyajin",
            nome: "ORGULHO SAIYAJIN",
            custoKi: 35,
            cooldown: 12.0,
            duracao: 6.0,
            danoMult: 1.12,
            velMult: 1.10,
            cor: "#d946ef"
        },
        nappa: {
            tipo: "recurso",
            subtipo: "furia_incontrolavel",
            nome: "FÚRIA INCONTROLÁVEL",
            custoKi: 35,
            cooldown: 12.0,
            duracao: 6.0,
            danoFisicoMult: 1.15,
            danoGuardaMult: 1.15,
            knockbackRecebidoMult: 0.75,
            cor: "#f59e0b"
        },
        goku_inicio: {
            tipo: "transformacao",
            custoKi: 35,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    auraKaioken: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    hpDrainPerSec: 0,
                    danoMult: 1.0,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "KAIOKEN",
                    custoKi: 35,
                    classeId: "guerreiro",
                    corAura: "#ef4444",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    auraKaioken: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    hpDrainPerSec: 1.5,
                    danoMult: 1.08,
                    velMult: 1.10,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "KAIOKEN x4",
                    custoKi: 45,
                    classeId: "guerreiro",
                    corAura: "#dc2626",
                    escalaVisual: 1.03,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    auraKaioken: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    hpDrainPerSec: 3.0,
                    danoMult: 1.16,
                    velMult: 1.16,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    especialIdOverride: "kaioken_kamehameha",
                    modificadores: []
                }
            ]
        },
        goku_meio: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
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
                    nome: "SSJ1",
                    custoKi: 45,
                    classeId: "guerreiro",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.06,
                    velMult: 1.05,
                    kiRegenMult: 1.05,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    especialIdOverride: "kamehameha_instantaneo",
                    modificadores: []
                }
            ]
        },
        gohan_jovem: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "duelista",
                    silhueta: "pequeno",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    velMult: 1.0,
                    velComboMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SSJ1",
                    custoKi: 45,
                    classeId: "duelista",
                    silhueta: "pequeno",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.06,
                    velMult: 1.05,
                    velComboMult: 1.05,
                    kiRegenMult: 1.04,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SSJ2",
                    custoKi: 55,
                    classeId: "duelista",
                    silhueta: "pequeno",
                    corCabelo: "#fde047",
                    corAura: "#facc15",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.10,
                    velComboMult: 1.10,
                    kiRegenMult: 1.06,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        gohan_adulto: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    silhueta: "esbelto",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    velMult: 1.0,
                    velComboMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SSJ1",
                    custoKi: 45,
                    classeId: "guerreiro",
                    silhueta: "esbelto",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.06,
                    velMult: 1.05,
                    velComboMult: 1.05,
                    kiRegenMult: 1.04,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "MÍSTICO",
                    custoKi: 60,
                    classeId: "tatico",
                    silhueta: "esbelto",
                    corCabelo: "#111827",
                    corAura: "#f8fafc",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.15,
                    velMult: 1.12,
                    velComboMult: 1.12,
                    kiRegenMult: 1.08,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    especialIdOverride: "kamehameha_mistico",
                    ultimateIdOverride: "explosao_definitiva",
                    modificadores: []
                }
            ]
        },
        goku_fim: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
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
                    nome: "SSJ1",
                    custoKi: 45,
                    classeId: "guerreiro",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.05,
                    velMult: 1.04,
                    kiRegenMult: 1.04,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SSJ2",
                    custoKi: 45,
                    classeId: "duelista",
                    corCabelo: "#facc15",
                    corAura: "#facc15",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.09,
                    velMult: 1.06,
                    kiRegenMult: 1.06,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SSJ3",
                    custoKi: 45,
                    classeId: "juggernaut",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: true,
                    kiDrainPerSec: 4.5,
                    danoMult: 1.15,
                    velMult: 1.08,
                    kiRegenMult: 1.0,
                    guardaMult: 1.08,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        vegeta_scouter: {
            tipo: "transformacao",
            custoKi: 70,
            cooldown: 3.5,
            formas: [
                {
                    nome: "BASE",
                    classeId: "mago",
                    silhueta: "padrao",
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
                    pontoFracoCortanteCostas: false,
                    modificadores: []
                },
                {
                    nome: "OOZARU",
                    custoKi: 70,
                    classeId: "juggernaut",
                    silhueta: "oozaru",
                    corPele: "#78350f",
                    corCabelo: "#451a03",
                    corAura: "#ef4444",
                    escalaVisual: 1.65,
                    escalaFisica: 1.65,
                    colosso: true,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.12,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.40,
                    especialIdOverride: "chou_makouhou",
                    pontoFracoCortanteCostas: true,
                    ativaLuaArtificial: true,
                    modificadores: []
                }
            ]
        },
        vegeta_z: {
            tipo: "transformacao_ramificada",
            custoKi: 45,
            cooldown: 3.0,
            defaultTapKey: "u",
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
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
                    nome: "SSJ1",
                    custoKi: 45,
                    classeId: "guerreiro",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.05,
                    velMult: 1.04,
                    kiRegenMult: 1.04,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SUPER VEGETA",
                    custoKi: 50,
                    classeId: "juggernaut",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.08,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.10,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "MAJIN VEGETA SSJ2",
                    custoKi: 55,
                    classeId: "mago",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: true,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: ["seloMajin"]
                }
            ],
            ramos: {
                j: { key: "J", formIndex: 2, nome: "SUPER VEGETA", custoKi: 50 },
                k: { key: "K", formIndex: 3, nome: "MAJIN VEGETA SSJ2", custoKi: 55 },
                u: { key: "U", formIndex: 1, nome: "SSJ1", custoKi: 45 },
                l: { key: "L", formIndex: 0, nome: "BASE", custoKi: 0, isRevert: true, kiRefund: 15 }
            }
        },
        broly: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    escalaVisual: 1.0,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "LENDÁRIO SSJ",
                    classeId: "juggernaut",
                    silhueta: "gigante",
                    corCabelo: "#4ade80",
                    corAura: "#22c55e",
                    escalaVisual: 1.16,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        piccolo: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "tatico",
                    escalaVisual: 1.0,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "POTENCIAL DESBLOQUEADO",
                    classeId: "duelista",
                    corPele: "#bef264",
                    corAura: "#fde047",
                    escalaVisual: 1.0,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "ORANGE PICCOLO",
                    classeId: "juggernaut",
                    silhueta: "gigante",
                    corPele: "#fb923c",
                    corAura: "#f97316",
                    escalaVisual: 1.18,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        lord_slug: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    escalaVisual: 1.0,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "FORMA GIGANTE",
                    classeId: "juggernaut",
                    silhueta: "gigante",
                    corAura: "#22c55e",
                    escalaVisual: 1.55,
                    escalaFisica: 1.55,
                    colosso: true,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    alcanceMult: 1.35,
                    modificadores: []
                }
            ]
        },
        buu_gordo: {
            tipo: "recurso",
            subtipo: "cura_majin",
            nome: "CURA MAJIN",
            custoKi: 35,
            cooldown: 9.5,
            curaPct: 0.26,
            cor: "#f472b6"
        },
        majin_duu: {
            tipo: "recurso",
            subtipo: "pico_acucar",
            nome: "PICO DE AÇÚCAR",
            custoKi: 24,
            cooldown: 11.5,
            duracao: 7.5,
            danoMult: 1.24,
            velMult: 1.20,
            debuffDuracao: 2.0,
            debuffKiPerda: 20,
            debuffVelMult: 0.88,
            cor: "#f472b6"
        },
        androide_17: {
            tipo: "recurso",
            subtipo: "barreira_energia",
            nome: "BARREIRA DE ENERGIA",
            custoKi: 35,
            cooldown: 10.0,
            duracao: 1.8,
            raioEmpurrao: 165,
            forcaEmpurrao: 560,
            cor: "#22c55e"
        },
        super_buu: {
            tipo: "transformacao_ramificada",
            custoKi: 45,
            cooldown: 3.0,
            defaultTapKey: "j",
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    silhueta: "esbelto",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    velMult: 1.0,
                    velComboMult: 1.0,
                    teleporteCustoMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "BUUCCOLO",
                    custoKi: 45,
                    classeId: "tatico",
                    silhueta: "esbelto",
                    corAura: "#4ade80",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    visualCapaBranca: true,
                    antenaLonga: true,
                    kiDrainPerSec: 0,
                    danoMult: 1.04,
                    velMult: 1.0,
                    velComboMult: 1.0,
                    teleporteCustoMult: 1.0,
                    regenDelayOverride: 2.2,
                    especialIdOverride: "makankosappo",
                    modificadores: []
                },
                {
                    nome: "BUUTENKS",
                    custoKi: 55,
                    classeId: "duelista",
                    silhueta: "esbelto",
                    corAura: "#facc15",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    visualColeteFusao: true,
                    antenaLonga: true,
                    kiDrainPerSec: 0,
                    danoMult: 1.06,
                    velMult: 1.14,
                    velComboMult: 1.14,
                    teleporteCustoMult: 0.85,
                    especialIdOverride: "ataque_fantasmas",
                    modificadores: []
                },
                {
                    nome: "BUUHAN",
                    custoKi: 75,
                    classeId: "guerreiro",
                    silhueta: "esbelto",
                    corAura: "#f472b6",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    visualGiGohan: true,
                    antenaLonga: true,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.04,
                    velComboMult: 1.04,
                    teleporteCustoMult: 1.0,
                    especialIdOverride: "super_kamehameha_buu",
                    ultimateIdOverride: "super_bola_morte",
                    modificadores: []
                }
            ],
            ramos: {
                j: { key: "J", formIndex: 1, nome: "BUUCCOLO", custoKi: 45 },
                k: { key: "K", formIndex: 2, nome: "BUUTENKS", custoKi: 55 },
                u: { key: "U", formIndex: 3, nome: "BUUHAN", custoKi: 75 },
                l: { key: "L", formIndex: 0, nome: "BASE", custoKi: 0, isRevert: true, kiRefund: 15 }
            }
        },
        kid_buu: { ...EXPLOSAO_KI_PADRAO },
        majin_kuu: { ...EXPLOSAO_KI_PADRAO },
        nail: { ...EXPLOSAO_KI_PADRAO },
        androide_18: { ...EXPLOSAO_KI_PADRAO },
        androide_16: { ...EXPLOSAO_KI_PADRAO },
        cell: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "CELL IMPERFEITO",
                    classeId: "guerreiro",
                    silhueta: "esbelto",
                    corPele: "#22c55e",
                    corAura: "#22c55e",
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
                    nome: "CELL PERFEITO",
                    custoKi: 45,
                    classeId: "guerreiro",
                    silhueta: "esbelto",
                    corPele: "#e2e8f0",
                    corAura: "#38bdf8",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.08,
                    velMult: 1.04,
                    kiRegenMult: 1.04,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    ultimateIdOverride: "kamehameha_perfeito",
                    modificadores: []
                },
                {
                    nome: "CELL SUPER PERFEITO",
                    custoKi: 55,
                    classeId: "juggernaut",
                    silhueta: "esbelto",
                    corPele: "#e2e8f0",
                    corAura: "#facc15",
                    escalaVisual: 1.06,
                    escalaFisica: 1.04,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.15,
                    velMult: 1.04,
                    kiRegenMult: 1.05,
                    guardaMult: 1.05,
                    alcanceMult: 1.0,
                    ultimateIdOverride: "kamehameha_perfeito",
                    modificadores: []
                }
            ]
        },
        freeza: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "FORMA FINAL",
                    classeId: "mago",
                    silhueta: "pequeno",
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
                    nome: "100% PODER",
                    classeId: "juggernaut",
                    silhueta: "padrao",
                    corAura: "#a855f7",
                    escalaVisual: 1.10,
                    escalaFisica: 1.10,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 3.5,
                    danoMult: 1.12,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        cooler: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "4ª FORMA",
                    classeId: "guerreiro",
                    silhueta: "esbelto",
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
                    nome: "5ª FORMA",
                    classeId: "juggernaut",
                    silhueta: "gigante",
                    corAura: "#d946ef",
                    escalaVisual: 1.14,
                    escalaFisica: 1.14,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.12,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        rei_cold: {
            tipo: "recurso",
            subtipo: "autoridade_imperial",
            nome: "AUTORIDADE IMPERIAL",
            custoKi: 28,
            cooldown: 9.5,
            duracao: 6.5,
            danoFisicoMult: 1.20,
            danoGuardaMult: 1.20,
            knockbackRecebidoMult: 0.65,
            raioEmpurrao: 190,
            forcaEmpurrao: 620,
            cor: "#a855f7"
        },
        kuririn: {
            tipo: "recurso",
            subtipo: "taiyoken",
            nome: "TAIYOKEN",
            custoKi: 25,
            cooldown: 11.0,
            raio: 340,
            stunDuracao: 1.1,
            cor: "#fef08a"
        },
        tenshinhan: {
            tipo: "recurso",
            subtipo: "foco_terceiro_olho",
            nome: "FOCO DO TERCEIRO OLHO",
            custoKi: 30,
            cooldown: 12.0,
            duracao: 6.0,
            danoComboMult: 1.12,
            velComboMult: 1.12,
            cor: "#facc15"
        },
        mestre_kame: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "tatico",
                    silhueta: "pequeno",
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
                    nome: "100% MUSCULOSO",
                    classeId: "juggernaut",
                    silhueta: "gigante",
                    propulsaoAereaOverride: null,
                    corAura: "#38bdf8",
                    escalaVisual: 1.15,
                    escalaFisica: 1.15,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 0.98,
                    kiRegenMult: 1.0,
                    guardaMult: 1.12,
                    danoRecebidoMult: 0.88,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        dabura: {
            tipo: "recurso",
            subtipo: "cuspe_petrificante",
            nome: "CUSPE PETRIFICANTE",
            custoKi: 35,
            cooldown: 13.0,
            alcance: 360,
            velocidade: 720,
            duracao: 1.4,
            danoGuarda: 28,
            cor: "#e2e8f0"
        },
        super_janemba: {
            tipo: "recurso",
            subtipo: "teleporte_blocos",
            nome: "TELEPORTE EM BLOCOS",
            custoKi: 30,
            cooldown: 9.0,
            invulnDuracao: 0.35,
            buffDuracao: 2.0,
            danoBonusMult: 1.15,
            cor: "#e879f9"
        },
        shin: {
            tipo: "recurso",
            subtipo: "cura_divina",
            nome: "CURA DIVINA",
            custoKi: 40,
            cooldown: 13.0,
            curaPct: 0.20,
            cor: "#fde047"
        },
        kibito: {
            tipo: "recurso",
            subtipo: "kai_kai",
            nome: "KAI KAI",
            custoKi: 25,
            cooldown: 9.0,
            invulnDuracao: 0.35,
            defBonus: 15,
            cor: "#38bdf8"
        },
        zamasu: {
            tipo: "recurso",
            subtipo: "corpo_imortal",
            nome: "CORPO IMORTAL",
            custoKi: 45,
            cooldown: 15.0,
            duracao: 6.5,
            regenHpPorSeg: 2.5,
            reducaoDano: 0.20,
            cor: "#4ade80"
        },
        beerus: {
            tipo: "recurso",
            subtipo: "instinto_destruidor",
            nome: "INSTINTO DESTRUIDOR",
            custoKi: 40,
            cooldown: 13.0,
            duracao: 6.0,
            danoMult: 1.14,
            velMult: 1.12,
            velComboMult: 1.12,
            cor: "#a855f7"
        },
        toppo: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "juggernaut",
                    silhueta: "gigante",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    auraAnulaProjK: false,
                    modificadores: []
                },
                {
                    nome: "TOPPO (GoD)",
                    custoKi: 55,
                    classeId: "juggernaut",
                    silhueta: "gigante",
                    corAura: "#7e22ce",
                    escalaVisual: 1.10,
                    escalaFisica: 1.10,
                    colosso: false,
                    temRaiosAura: true,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.04,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    especialIdOverride: "hakai_ray",
                    ultimateIdOverride: "esfera_destruicao",
                    auraAnulaProjK: true,
                    modificadores: []
                }
            ]
        },
        whis: {
            tipo: "recurso",
            subtipo: "retrocesso_temporal",
            nome: "RETROCESSO TEMPORAL",
            custoKi: 35,
            cooldown: 14.0,
            curaPctBarra: 0.16,
            defBonus: 30,
            lentidaoDuracao: 2.5,
            lentidaoVelMult: 0.80,
            lentidaoAlcance: 320,
            cor: "#7dd3fc"
        },
        vados: {
            tipo: "recurso",
            subtipo: "barreira_celestial",
            nome: "BARREIRA CELESTIAL",
            custoKi: 43,
            cooldown: 15.5,
            duracao: 2.2,
            raioEmpurrao: 165,
            forcaEmpurrao: 520,
            cor: "#38bdf8"
        },
        baby_vegeta: {
            tipo: "transformacao",
            custoKi: 45,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    silhueta: "padrao",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    pontoFracoCortanteCostas: false,
                    modificadores: []
                },
                {
                    nome: "SUPER BABY 2",
                    custoKi: 45,
                    classeId: "juggernaut",
                    silhueta: "padrao",
                    corCabelo: "#f8fafc",
                    corAura: "#ef4444",
                    escalaVisual: 1.06,
                    escalaFisica: 1.04,
                    colosso: false,
                    temRaiosAura: true,
                    kiDrainPerSec: 0,
                    danoMult: 1.10,
                    velMult: 1.06,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    pontoFracoCortanteCostas: false,
                    modificadores: []
                },
                {
                    nome: "OOZARU DOURADO",
                    custoKi: 70,
                    classeId: "juggernaut",
                    silhueta: "oozaru",
                    corPele: "#facc15",
                    corCabelo: "#eab308",
                    corAura: "#fde047",
                    escalaVisual: 1.65,
                    escalaFisica: 1.65,
                    colosso: true,
                    temRaiosAura: true,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.40,
                    especialIdOverride: "chou_makouhou",
                    pontoFracoCortanteCostas: true,
                    ativaLuaArtificial: true,
                    modificadores: []
                }
            ]
        },
        hatchiyack: {
            tipo: "recurso",
            subtipo: "sobrecarga_odio",
            nome: "SOBRECARGA DE ÓDIO",
            custoKi: 35,
            cooldown: 12.0,
            duracao: 6.0,
            danoMult: 1.16,
            knockbackRecebidoMult: 0.70,
            raioEmpurrao: 175,
            forcaEmpurrao: 580,
            cor: "#dc2626"
        },
        goku_super: {
            tipo: "transformacao_ramificada",
            custoKi: 45,
            cooldown: 3.0,
            defaultTapKey: "j",
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    auraKaioken: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    hpDrainPerSec: 0,
                    danoMult: 1.0,
                    velMult: 1.0,
                    velComboMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SSJ GOD",
                    custoKi: 45,
                    classeId: "tatico",
                    corCabelo: "#dc2626",
                    corAura: "#ef4444",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    auraKaioken: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    hpDrainPerSec: 0,
                    danoMult: 1.08,
                    velMult: 1.10,
                    velComboMult: 1.0,
                    kiRegenMult: 1.05,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SSJ BLUE",
                    custoKi: 55,
                    classeId: "guerreiro",
                    corCabelo: "#06b6d4",
                    corAura: "#38bdf8",
                    escalaVisual: 1.01,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    auraKaioken: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    hpDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.06,
                    velComboMult: 1.0,
                    kiRegenMult: 1.05,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    especialIdOverride: "kamehameha_divino",
                    modificadores: []
                },
                {
                    nome: "BLUE KAIOKEN",
                    custoKi: 70,
                    classeId: "duelista",
                    corCabelo: "#06b6d4",
                    corAura: "#38bdf8",
                    escalaVisual: 1.03,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    auraKaioken: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    hpDrainPerSec: 2.2,
                    danoMult: 1.18,
                    velMult: 1.14,
                    velComboMult: 1.14,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    especialIdOverride: "kamehameha_divino",
                    modificadores: []
                }
            ],
            ramos: {
                j: { key: "J", formIndex: 1, nome: "SSJ GOD", custoKi: 45 },
                k: { key: "K", formIndex: 2, nome: "SSJ BLUE", custoKi: 55 },
                u: { key: "U", formIndex: 3, nome: "BLUE KAIOKEN", custoKi: 70 },
                l: { key: "L", formIndex: 0, nome: "BASE", custoKi: 0, isRevert: true, kiRefund: 15 }
            }
        },
        goku_ui: {
            tipo: "transformacao",
            custoKi: 60,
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
                    velComboMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    esquivaInstintivaForma: false,
                    modificadores: []
                },
                {
                    nome: "INSTINTO SUPERIOR COMPLETO",
                    custoKi: 60,
                    classeId: "tatico",
                    corCabelo: "#e2e8f0",
                    corAura: "#bae6fd",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.16,
                    velMult: 1.16,
                    velComboMult: 1.12,
                    kiRegenMult: 1.08,
                    guardaMult: 1.05,
                    alcanceMult: 1.0,
                    esquivaInstintivaForma: true,
                    autoDodgeKiCost: 8,
                    autoDodgeCooldown: 1.8,
                    modificadores: []
                }
            ]
        },
        vegeta_super: {
            tipo: "transformacao_ramificada",
            custoKi: 45,
            cooldown: 3.0,
            defaultTapKey: "j",
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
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
                    nome: "SSJ GOD",
                    custoKi: 45,
                    classeId: "duelista",
                    corCabelo: "#dc2626",
                    corAura: "#ef4444",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.08,
                    velMult: 1.11,
                    kiRegenMult: 1.04,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SSJ BLUE",
                    custoKi: 55,
                    classeId: "guerreiro",
                    corCabelo: "#06b6d4",
                    corAura: "#38bdf8",
                    escalaVisual: 1.01,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.06,
                    kiRegenMult: 1.05,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "BLUE EVOLUTION",
                    custoKi: 70,
                    classeId: "juggernaut",
                    corCabelo: "#2563eb",
                    corAura: "#60a5fa",
                    escalaVisual: 1.04,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.16,
                    velMult: 1.04,
                    kiRegenMult: 1.04,
                    guardaMult: 1.06,
                    alcanceMult: 1.0,
                    especialIdOverride: "gamma_burst_flash",
                    modificadores: []
                }
            ],
            ramos: {
                j: { key: "J", formIndex: 1, nome: "SSJ GOD", custoKi: 45 },
                k: { key: "K", formIndex: 2, nome: "SSJ BLUE", custoKi: 55 },
                u: { key: "U", formIndex: 3, nome: "BLUE EVOLUTION", custoKi: 70 },
                l: { key: "L", formIndex: 0, nome: "BASE", custoKi: 0, isRevert: true, kiRefund: 15 }
            }
        },
        freeza_super: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "FORMA FINAL",
                    classeId: "mago",
                    silhueta: "pequeno",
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
                    nome: "GOLDEN FREEZA",
                    custoKi: 55,
                    classeId: "duelista",
                    silhueta: "pequeno",
                    corCabelo: "#7e22ce",
                    corPele: "#fde047",
                    corAura: "#facc15",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.12,
                    kiRegenMult: 1.06,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        goku_black: {
            tipo: "transformacao",
            custoKi: 50,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "duelista",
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
                    nome: "SSJ ROSÉ",
                    custoKi: 50,
                    classeId: "duelista",
                    corCabelo: "#f472b6",
                    corAura: "#ec4899",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.13,
                    velMult: 1.08,
                    kiRegenMult: 1.05,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    especialIdOverride: "foice_sombria",
                    modificadores: []
                }
            ]
        },
        gohan_beast: {
            tipo: "recurso",
            subtipo: "furia_beast",
            nome: "FÚRIA BEAST",
            custoKi: 40,
            cooldown: 13.0,
            duracao: 6.5,
            danoMult: 1.16,
            raioEmpurrao: 190,
            forcaEmpurrao: 620,
            limpaGuardDecay: true,
            cor: "#a855f7"
        },
        jiren: {
            tipo: "transformacao",
            custoKi: 65,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "juggernaut",
                    silhueta: "musculoso",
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
                    knockbackRecebidoMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "FULL POWER",
                    custoKi: 65,
                    classeId: "juggernaut",
                    silhueta: "musculoso",
                    corAura: "#ef4444",
                    escalaVisual: 1.08,
                    escalaFisica: 1.08,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.16,
                    velMult: 1.04,
                    kiRegenMult: 1.05,
                    guardaMult: 1.08,
                    danoRecebidoMult: 0.92,
                    alcanceMult: 1.0,
                    knockbackRecebidoMult: 0.75,
                    modificadores: []
                }
            ]
        },
        vegito_z: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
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
                    nome: "SUPER VEGITO",
                    custoKi: 55,
                    classeId: "guerreiro",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.10,
                    kiRegenMult: 1.06,
                    guardaMult: 1.02,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        gogeta_z: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "duelista",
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
                    nome: "SUPER GOGETA",
                    custoKi: 55,
                    classeId: "duelista",
                    corCabelo: "#facc15",
                    corAura: "#fde047",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.12,
                    kiRegenMult: 1.06,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        vegito_super: {
            tipo: "transformacao",
            custoKi: 60,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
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
                    nome: "VEGITO BLUE",
                    custoKi: 60,
                    classeId: "guerreiro",
                    corCabelo: "#38bdf8",
                    corAura: "#06b6d4",
                    escalaVisual: 1.03,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.16,
                    velMult: 1.10,
                    kiRegenMult: 1.06,
                    guardaMult: 1.04,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        gogeta_super: {
            tipo: "transformacao",
            custoKi: 60,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "duelista",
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
                    nome: "GOGETA BLUE",
                    custoKi: 60,
                    classeId: "duelista",
                    corCabelo: "#38bdf8",
                    corAura: "#06b6d4",
                    escalaVisual: 1.03,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.16,
                    velMult: 1.12,
                    kiRegenMult: 1.06,
                    guardaMult: 1.02,
                    alcanceMult: 1.0,
                    modificadores: []
                }
            ]
        },
        zamasu_fundido: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "mago",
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
                    nome: "CORPO CORROMPIDO",
                    custoKi: 55,
                    classeId: "juggernaut",
                    corAura: "#a855f7",
                    escalaVisual: 1.08,
                    escalaFisica: 1.04,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    kiDrainPerSec: 0,
                    danoMult: 1.15,
                    velMult: 1.02,
                    kiRegenMult: 1.04,
                    guardaMult: 1.06,
                    alcanceMult: 1.0,
                    curaHp: 10,
                    modificadores: []
                }
            ]
        },
        yamcha: {
            tipo: "recurso",
            subtipo: "espirito_lobo",
            nome: "ESPÍRITO DO LOBO",
            custoKi: 45,
            cooldown: 12.0,
            duracao: 8.0,
            danoMult: 1.12,
            velMult: 1.10,
            cor: "#f59e0b"
        },
        yajirobe: {
            tipo: "recurso",
            subtipo: "semente_bolso",
            nome: "SEMENTE DOS DEUSES",
            custoKi: 50,
            cooldown: 16.0,
            curaHp: 22,
            recuperaDefesa: 30,
            maxUsos: 2,
            cor: "#22c55e"
        },
        chaos: {
            tipo: "recurso",
            subtipo: "telecinese_paralisia",
            nome: "TELECINESE PARALISANTE",
            custoKi: 45,
            cooldown: 11.0,
            alcanceMax: 420,
            stunDuracao: 1.1,
            imunidadeAlvoDuracao: 4.0,
            cor: "#fde047"
        },
        tao_pai_pai: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "duelista",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: false,
                    marcaMajin: false,
                    cabeloLongo: false,
                    propulsaoAereaOverride: "pilar_voador",
                    kiDrainPerSec: 0,
                    danoMult: 1.0,
                    velMult: 1.0,
                    kiRegenMult: 1.0,
                    guardaMult: 1.0,
                    alcanceMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "CYBORG TAO PAI PAI",
                    custoKi: 55,
                    classeId: "guerreiro",
                    corCabelo: "#111827",
                    corAura: "#ef4444",
                    escalaVisual: 1.03,
                    escalaFisica: 1.0,
                    colosso: false,
                    temRaiosAura: true,
                    marcaMajin: false,
                    cabeloLongo: false,
                    laminaOcultaU: true,
                    propulsaoAereaOverride: "botas_jato_rr",
                    kiDrainPerSec: 0,
                    danoMult: 1.14,
                    velMult: 1.06,
                    kiRegenMult: 1.04,
                    guardaMult: 1.05,
                    alcanceMult: 1.06,
                    modificadores: []
                }
            ]
        },
        general_blue: {
            tipo: "recurso",
            subtipo: "olhar_telecinetico",
            nome: "OLHAR TELECINÉTICO",
            custoKi: 45,
            cooldown: 11.0,
            alcanceMax: 460,
            stunDuracao: 1.1,
            rouboKi: 10,
            imunidadeAlvoDuracao: 4.0,
            cor: "#38bdf8"
        },
        robo_pilaf: {
            tipo: "recurso",
            subtipo: "sobrecarga_pilaf",
            nome: "SOBRECARGA PILAF",
            custoKi: 50,
            cooldown: 13.0,
            duracao: 8.0,
            energiaDanoMult: 1.15,
            disparoDuplo: true,
            cor: "#ef4444"
        },
        mr_satan: {
            tipo: "recurso",
            subtipo: "blefe_satan",
            nome: "BLEFE DO CAMPEÃO",
            custoKi: 40,
            cooldown: 10.0,
            recuperaDefesa: 35,
            confusaoDuracao: 1.5,
            contraAtaqueDuracao: 4.0,
            contraAtaqueMult: 1.25,
            cor: "#facc15"
        },
        androide_8: {
            tipo: "recurso",
            subtipo: "furia_protetora",
            nome: "FÚRIA PROTETORA",
            custoKi: 50,
            cooldown: 13.0,
            duracao: 8.0,
            danoMult: 1.18,
            danoRecebidoMult: 0.85,
            cor: "#38bdf8"
        },
        sargento_metalico: {
            tipo: "recurso",
            subtipo: "blindagem_metalica",
            nome: "BLINDAGEM PESADA",
            custoKi: 50,
            cooldown: 13.0,
            duracao: 8.0,
            recuperaDefesa: 40,
            knockbackRecebidoMult: 0.40,
            cor: "#ea580c"
        },
        capitao_ginyu: {
            tipo: "recurso",
            subtipo: "pose_forca_ginyu",
            nome: "POSE DE FORÇA / TROCA DE CORPOS",
            suportaHoldO: true,
            holdSubtipo: "troca_corpos",
            holdThreshold: 0.35,
            holdCustoKi: 75,
            holdMaxUsos: 1,
            holdMaxSelfHpRatio: 0.45,
            holdMinTargetHpRatio: 0.55,
            holdMaxDist: 400,
            holdMinHpRatioAfter: 0.15,
            custoKi: 45,
            cooldown: 12.0,
            duracao: 8.0,
            danoMult: 1.14,
            kiCargaMult: 1.15,
            cor: "#a855f7"
        },
        recoome: {
            tipo: "recurso",
            subtipo: "pose_invencivel",
            nome: "POSE INVENCÍVEL",
            custoKi: 45,
            cooldown: 11.0,
            duracao: 7.0,
            recuperaDefesa: 35,
            danoRecebidoMult: 0.85,
            cor: "#f97316"
        },
        burter: {
            tipo: "recurso",
            subtipo: "velocidade_maxima",
            nome: "VELOCIDADE MÁXIMA",
            custoKi: 45,
            cooldown: 11.0,
            duracao: 7.0,
            velMult: 1.18,
            velComboMult: 1.18,
            cor: "#38bdf8"
        },
        jeice: {
            tipo: "recurso",
            subtipo: "furacao_vermelho",
            nome: "FURACÃO VERMELHO",
            custoKi: 45,
            cooldown: 11.0,
            duracao: 7.0,
            energiaDanoMult: 1.15,
            custoKiMult: 0.85,
            cor: "#ef4444"
        },
        guldo: {
            tipo: "recurso",
            subtipo: "paralisia_temporal",
            nome: "PARALISIA TEMPORAL",
            custoKi: 50,
            cooldown: 13.0,
            raio: 460,
            stunDuracao: 1.35,
            imunidadeAlvoDuracao: 4.5,
            cor: "#06b6d4"
        },
        androide_20: {
            tipo: "recurso",
            subtipo: "absorcao_cibernetica",
            nome: "ABSORÇÃO CIBERNÉTICA",
            custoKi: 35,
            cooldown: 10.0,
            duracao: 2.2,
            ganhoKi: 18,
            ganhoHp: 8,
            cor: "#ef4444"
        },
        androide_19: {
            tipo: "recurso",
            subtipo: "sobrecarga_absorcao",
            nome: "SOBRECARGA DE ABSORÇÃO",
            custoKi: 35,
            cooldown: 10.0,
            duracao: 2.2,
            ganhoKi: 18,
            ganhoHp: 8,
            cor: "#facc15"
        },
        yakon: {
            tipo: "recurso",
            subtipo: "devorar_luz",
            nome: "DEVORAR LUZ",
            custoKi: 40,
            cooldown: 10.0,
            duracao: 7.0,
            raio: 320,
            drenoKiMax: 22,
            danoFisicoMult: 1.15,
            cor: "#84cc16"
        },
        evil_buu: {
            tipo: "recurso",
            subtipo: "raio_transmutacao",
            nome: "RAIO DE TRANSMUTAÇÃO",
            custoKi: 45,
            cooldown: 11.0,
            alcanceMax: 360,
            stunDuracao: 1.0,
            imunidadeAlvoDuracao: 4.5,
            duracao: 6.0,
            velComboMult: 1.15,
            cor: "#ec4899"
        },
        goku_gt: {
            tipo: "transformacao",
            custoKi: 60,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE (GT)",
                    classeId: "duelista",
                    silhueta: "pequeno",
                    escalaVisual: 0.84,
                    escalaFisica: 0.92,
                    corCabelo: "#111827",
                    corAura: "#38bdf8",
                    cabeloLongo: false,
                    danoMult: 1.0,
                    velMult: 1.0,
                    guardaMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SUPER SAIYAJIN 4",
                    nomeCurto: "SSJ4",
                    custoKi: 60,
                    classeId: "guerreiro",
                    silhueta: "padrao",
                    escalaVisual: 1.04,
                    escalaFisica: 1.0,
                    temRaiosAura: true,
                    cabeloLongo: true,
                    corCabelo: "#111827",
                    corAura: "#ef4444",
                    danoMult: 1.16,
                    velMult: 1.12,
                    guardaMult: 1.0,
                    especialIdOverride: "kamehameha_10x",
                    sfxTransform: "ssj4_roar",
                    modificadores: []
                }
            ]
        },
        vegeta_gt: {
            tipo: "transformacao",
            custoKi: 60,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE (GT)",
                    classeId: "guerreiro",
                    silhueta: "padrao",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    corCabelo: "#1f2937",
                    corAura: "#38bdf8",
                    cabeloLongo: false,
                    danoMult: 1.0,
                    velMult: 1.0,
                    guardaMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SUPER SAIYAJIN 4",
                    nomeCurto: "SSJ4",
                    custoKi: 60,
                    classeId: "guerreiro",
                    silhueta: "padrao",
                    escalaVisual: 1.04,
                    escalaFisica: 1.0,
                    temRaiosAura: true,
                    cabeloLongo: true,
                    corCabelo: "#3f2212",
                    corAura: "#dc2626",
                    danoMult: 1.16,
                    velMult: 1.04,
                    guardaMult: 1.10,
                    sfxTransform: "ssj4_roar",
                    modificadores: []
                }
            ]
        },
        gogeta_ssj4: {
            tipo: "recurso",
            subtipo: "aura_suprema_ssj4",
            nome: "AURA SUPREMA SSJ4",
            custoKi: 50,
            cooldown: 11.0,
            duracao: 8.0,
            danoMult: 1.14,
            velMult: 1.12,
            cor: "#facc15"
        },
        uub: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "UUB",
                    classeId: "duelista",
                    silhueta: "padrao",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    corCabelo: "#111827",
                    corAura: "#38bdf8",
                    danoMult: 1.0,
                    velMult: 1.0,
                    guardaMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "MAJUUB",
                    nomeCurto: "MAJUUB",
                    custoKi: 55,
                    classeId: "duelista",
                    silhueta: "padrao",
                    escalaVisual: 1.04,
                    escalaFisica: 1.0,
                    temRaiosAura: true,
                    corCabelo: "#f8fafc",
                    corAura: "#f472b6",
                    danoMult: 1.12,
                    velMult: 1.06,
                    guardaMult: 1.05,
                    tipoKOverride: "elastico",
                    especialIdOverride: "chocolate_beam_majuub",
                    formaRegenHpPorSeg: 1.5,
                    regenDelayOverride: 2.8,
                    modificadores: []
                }
            ]
        },
        super_17: {
            tipo: "recurso",
            subtipo: "absorcao_energia",
            nome: "POSTURA DE ABSORÇÃO (SUPER 17)",
            custoKi: 35,
            cooldown: 10.0,
            duracao: 2.4,
            ganhoKi: 22,
            ganhoHp: 10,
            absorbDmgBuffMult: 1.10,
            absorbDmgBuffDur: 6.0,
            cor: "#facc15"
        },
        nuova_shenron: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "NUOVA SHENRON",
                    classeId: "duelista",
                    silhueta: "esbelto",
                    escalaVisual: 1.04,
                    escalaFisica: 1.0,
                    corCabelo: "#facc15",
                    corAura: "#f97316",
                    corPele: "#ef4444",
                    danoMult: 1.0,
                    velMult: 1.0,
                    velComboMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "FORMA DOURADA SOLAR",
                    nomeCurto: "SOLAR",
                    custoKi: 55,
                    classeId: "duelista",
                    silhueta: "esbelto",
                    escalaVisual: 1.06,
                    escalaFisica: 1.0,
                    temRaiosAura: true,
                    corCabelo: "#fef08a",
                    corAura: "#fde047",
                    corPele: "#facc15",
                    danoMult: 1.10,
                    velMult: 1.16,
                    velComboMult: 1.16,
                    modificadores: []
                }
            ]
        },
        eis_shenron: {
            tipo: "recurso",
            subtipo: "nevoeiro_glacial",
            nome: "NEVOEIRO GLACIAL (3★)",
            custoKi: 45,
            cooldown: 11.0,
            alcance: 420,
            stunDuracao: 1.0,
            imunidadeAlvoDuracao: 4.5,
            slowDuracao: 4.0,
            slowVelMult: 0.80,
            cor: "#38bdf8"
        },
        omega_shenron: {
            tipo: "transformacao",
            custoKi: 65,
            cooldown: 3.0,
            formas: [
                {
                    nome: "SYN SHENRON",
                    classeId: "juggernaut",
                    silhueta: "musculoso",
                    escalaVisual: 1.14,
                    escalaFisica: 1.06,
                    corCabelo: "#0f172a",
                    corAura: "#9333ea",
                    danoMult: 1.0,
                    velMult: 1.0,
                    defBonus: 0,
                    modificadores: []
                },
                {
                    nome: "OMEGA SHENRON",
                    nomeCurto: "OMEGA",
                    custoKi: 65,
                    classeId: "juggernaut",
                    silhueta: "musculoso",
                    escalaVisual: 1.18,
                    escalaFisica: 1.10,
                    temRaiosAura: true,
                    corCabelo: "#0f172a",
                    corAura: "#be123c",
                    danoMult: 1.18,
                    velMult: 1.04,
                    defBonus: 20,
                    sfxTransform: "negative_energy",
                    modificadores: []
                }
            ]
        },
        bardock: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    silhueta: "padrao",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    corCabelo: "#111827",
                    corAura: "#38bdf8",
                    danoMult: 1.0,
                    velMult: 1.0,
                    modificadores: []
                },
                {
                    nome: "SUPER SAIYAJIN",
                    nomeCurto: "SSJ1",
                    custoKi: 55,
                    classeId: "guerreiro",
                    silhueta: "padrao",
                    escalaVisual: 1.02,
                    escalaFisica: 1.0,
                    temRaiosAura: true,
                    corCabelo: "#fde047",
                    corAura: "#facc15",
                    danoMult: 1.14,
                    velMult: 1.10,
                    modificadores: []
                }
            ]
        },
        turles: {
            tipo: "recurso",
            subtipo: "fruta_shinseiju",
            nome: "FRUTA DA ÁRVORE DO PODER",
            custoKi: 45,
            cooldown: 11.0,
            duracao: 8.0,
            curaHp: 12,
            danoMult: 1.15,
            velMult: 1.12,
            cor: "#be123c"
        },
        metal_cooler: {
            tipo: "recurso",
            subtipo: "autorreparo_gete",
            nome: "AUTORREPARO DA ESTRELA GETE",
            custoKi: 50,
            cooldown: 13.0,
            curaHp: 18,
            recuperaDefesa: 30,
            maxUsos: 2,
            cor: "#e2e8f0"
        },
        androide_13: {
            tipo: "transformacao",
            custoKi: 60,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    silhueta: "padrao",
                    escalaVisual: 1.0,
                    escalaFisica: 1.0,
                    cabeloLongo: true,
                    corPele: "#f3cfb0",
                    corCabelo: "#78350f",
                    corAura: "#38bdf8",
                    danoMult: 1.0,
                    danoFisicoMult: 1.0,
                    defBonus: 0,
                    modificadores: []
                },
                {
                    nome: "SUPER ANDROIDE 13",
                    nomeCurto: "SUPER 13",
                    custoKi: 60,
                    classeId: "juggernaut",
                    silhueta: "musculoso",
                    escalaVisual: 1.15,
                    escalaFisica: 1.06,
                    cabeloLongo: false,
                    temRaiosAura: true,
                    corPele: "#1d4ed8",
                    corCabelo: "#f97316",
                    corAura: "#ef4444",
                    danoMult: 1.0,
                    danoFisicoMult: 1.16,
                    defBonus: 15,
                    sfxTransform: "android_merge",
                    modificadores: []
                }
            ]
        },
        androide_14: {
            tipo: "recurso",
            subtipo: "modo_exterminador_14",
            nome: "MODO EXTERMINADOR (14)",
            custoKi: 45,
            cooldown: 11.0,
            duracao: 7.5,
            danoFisicoMult: 1.15,
            recuperaDefesa: 35,
            cor: "#22c55e"
        },
        androide_15: {
            tipo: "recurso",
            subtipo: "sobrecarga_reator_15",
            nome: "SOBRECARGA DE REATOR (15)",
            custoKi: 45,
            cooldown: 11.0,
            duracao: 8.0,
            velMult: 1.16,
            velComboMult: 1.16,
            custoKiMult: 0.85,
            cor: "#a855f7"
        },
        bojack: {
            tipo: "transformacao",
            custoKi: 55,
            cooldown: 3.0,
            formas: [
                {
                    nome: "BASE",
                    classeId: "guerreiro",
                    silhueta: "padrao",
                    escalaVisual: 1.08,
                    escalaFisica: 1.0,
                    corPele: "#2dd4bf",
                    corCabelo: "#f97316",
                    corAura: "#10b981",
                    danoMult: 1.0,
                    defBonus: 0,
                    modificadores: []
                },
                {
                    nome: "BOJACK FULL POWER",
                    nomeCurto: "FULL POWER",
                    custoKi: 55,
                    classeId: "juggernaut",
                    silhueta: "musculoso",
                    escalaVisual: 1.14,
                    escalaFisica: 1.06,
                    temRaiosAura: true,
                    corPele: "#10b981",
                    corCabelo: "#fb923c",
                    corAura: "#22c55e",
                    danoMult: 1.15,
                    defBonus: 12,
                    modificadores: []
                }
            ]
        },
        tapion: {
            tipo: "recurso",
            subtipo: "ocarina_barreira",
            nome: "OCARINA DO HERÓI",
            custoKi: 45,
            cooldown: 11.0,
            barreiraDuracao: 2.6,
            buffDuracao: 6.0,
            recuperaDefesa: 35,
            danoMult: 1.12,
            cor: "#facc15"
        },
        zaiko_xicor: {
            tipo: "transformacao",
            cooldown: 2.8,
            formas: [
                { nome: "BASE", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.0, velMult: 1.0, kiRegenMult: 1.0, guardaMult: 1.0, alcanceMult: 1.0, cabeloLongo: true, modificadores: [] },
                { nome: "SSJ5", custoKi: 65, corCabelo: "#f8fafc", corAura: "#cbd5e1", escalaVisual: 1.04, escalaFisica: 1.02, danoMult: 1.18, velMult: 1.10, kiRegenMult: 1.15, guardaMult: 1.12, alcanceMult: 1.04, cabeloLongo: true, modificadores: [] }
            ]
        },
        majin_broly: {
            tipo: "transformacao",
            cooldown: 3.0,
            formas: [
                { nome: "BASE", escalaVisual: 1.02, escalaFisica: 1.02, danoMult: 1.0, velMult: 1.0, kiRegenMult: 1.0, guardaMult: 1.0, alcanceMult: 1.0, modificadores: ["seloMajin"] },
                { nome: "LENDÁRIO MAJIN SSJ", custoKi: 65, corCabelo: "#86efac", corAura: "#9333ea", escalaVisual: 1.12, escalaFisica: 1.08, danoMult: 1.18, velMult: 1.06, kiRegenMult: 1.05, guardaMult: 1.15, alcanceMult: 1.06, modificadores: ["seloMajin"] }
            ]
        },
        goku_black_rose_kaioken: {
            tipo: "transformacao",
            cooldown: 2.6,
            formas: [
                { nome: "ROSÉ", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.0, velMult: 1.0, kiRegenMult: 1.0, guardaMult: 1.0, alcanceMult: 1.0, modificadores: [] },
                { nome: "ROSÉ KAIOKEN ×20", custoKi: 60, corCabelo: "#fb7185", corAura: "#ef4444", escalaVisual: 1.02, escalaFisica: 1.0, danoMult: 1.18, velMult: 1.14, kiRegenMult: 1.10, guardaMult: 1.05, alcanceMult: 1.02, modificadores: [] }
            ]
        },
        gohan_ssj4_whatif: {
            tipo: "transformacao",
            cooldown: 2.8,
            formas: [
                { nome: "BASE", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.0, velMult: 1.0, kiRegenMult: 1.0, guardaMult: 1.0, alcanceMult: 1.0, modificadores: [] },
                { nome: "SSJ4 LIMITE QUEBRADO", custoKi: 65, corCabelo: "#ef4444", corAura: "#f97316", escalaVisual: 1.04, escalaFisica: 1.02, danoMult: 1.18, velMult: 1.10, kiRegenMult: 1.12, guardaMult: 1.10, alcanceMult: 1.04, cabeloLongo: true, modificadores: [] }
            ]
        },
        vegeta_ultra_ego: {
            tipo: "transformacao",
            cooldown: 2.8,
            formas: [
                { nome: "BASE", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.0, velMult: 1.0, kiRegenMult: 1.0, guardaMult: 1.0, alcanceMult: 1.0, modificadores: [] },
                { nome: "EGO DA DESTRUIÇÃO", custoKi: 65, corCabelo: "#a855f7", corAura: "#7e22ce", escalaVisual: 1.03, escalaFisica: 1.02, danoMult: 1.20, velMult: 1.08, kiRegenMult: 1.12, guardaMult: 1.14, alcanceMult: 1.02, modificadores: [] }
            ]
        },
        raditz_ssj: {
            tipo: "transformacao",
            cooldown: 2.5,
            formas: [
                { nome: "BASE", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.0, velMult: 1.0, kiRegenMult: 1.0, guardaMult: 1.0, alcanceMult: 1.0, cabeloLongo: true, modificadores: [] },
                { nome: "SSJ1", custoKi: 40, corCabelo: "#fde047", corAura: "#facc15", escalaVisual: 1.0, escalaFisica: 1.0, danoMult: 1.10, velMult: 1.08, kiRegenMult: 1.05, guardaMult: 1.06, alcanceMult: 1.0, cabeloLongo: true, modificadores: [] },
                { nome: "SSJ3", custoKi: 75, corCabelo: "#fde047", corAura: "#f59e0b", escalaVisual: 1.03, escalaFisica: 1.02, danoMult: 1.18, velMult: 1.12, kiRegenMult: 1.10, guardaMult: 1.12, alcanceMult: 1.04, cabeloLongo: true, modificadores: [] }
            ]
        }
    };

    const FUSOES = [
        {
            id: "gogeta_z_metamoru",
            pair: ["goku_fim", "vegeta_z"],
            method: "METAMORU",
            resultId: "gogeta_z",
            nome: "Fusão Metamoru (Gogeta)",
            shortLabel: "Metamoru — Gogeta",
            banner: "FUSÃO METAMORU!",
            duracao: 35,
            drainOnUltimate: 0,
            kiMinTitular: 75,
            kiMinParceiro: 40,
            autoTransformForm: 1
        },
        {
            id: "vegito_z_potara",
            pair: ["goku_fim", "vegeta_z"],
            method: "POTARA",
            resultId: "vegito_z",
            nome: "Fusão Potara (Vegito)",
            shortLabel: "Potara — Vegito",
            banner: "FUSÃO POTARA!",
            duracao: 50,
            drainOnUltimate: 0,
            kiMinTitular: 75,
            kiMinParceiro: 40,
            autoTransformForm: 0
        },
        {
            id: "gogeta_super_metamoru",
            pair: ["goku_super", "vegeta_super"],
            method: "METAMORU",
            resultId: "gogeta_super",
            nome: "Fusão Metamoru (Gogeta Super)",
            shortLabel: "Metamoru — Gogeta",
            banner: "FUSÃO METAMORU!",
            duracao: 35,
            drainOnUltimate: 0,
            kiMinTitular: 75,
            kiMinParceiro: 40,
            autoTransformForm: 0
        },
        {
            id: "vegito_super_potara",
            pair: ["goku_super", "vegeta_super"],
            method: "POTARA",
            resultId: "vegito_super",
            nome: "Fusão Potara (Vegito Super)",
            shortLabel: "Potara — Vegito",
            banner: "FUSÃO POTARA!",
            duracao: 45,
            drainOnUltimate: 5,
            kiMinTitular: 75,
            kiMinParceiro: 40,
            autoTransformForm: 0
        },
        {
            id: "zamasu_fundido_potara",
            pair: ["goku_black", "zamasu"],
            method: "POTARA",
            resultId: "zamasu_fundido",
            nome: "Fusão Potara (Zamasu Fundido)",
            shortLabel: "Potara — Zamasu Fundido",
            banner: "FUSÃO POTARA DIVINA!",
            duracao: Infinity,
            drainOnUltimate: 0,
            kiMinTitular: 75,
            kiMinParceiro: 40,
            autoTransformForm: 0
        },
        {
            id: "gogeta_ssj4_metamoru",
            pair: ["goku_gt", "vegeta_gt"],
            method: "METAMORU",
            resultId: "gogeta_ssj4",
            nome: "Fusão Metamoru SSJ4 (Gogeta SSJ4)",
            shortLabel: "Metamoru — Gogeta SSJ4",
            banner: "FUSÃO METAMORU SSJ4!",
            duracao: 25,
            drainOnUltimate: 0,
            kiMinTitular: 75,
            kiMinParceiro: 40,
            autoTransformForm: 0
        }
    ];

    PERFIL_PERSONAGEM.goku = PERFIL_PERSONAGEM.goku_fim;
    PERFIL_PERSONAGEM.vegeta = PERFIL_PERSONAGEM.vegeta_z;
    TRANSFORMACOES_E_RECURSOS.goku = TRANSFORMACOES_E_RECURSOS.goku_fim;
    TRANSFORMACOES_E_RECURSOS.vegeta = TRANSFORMACOES_E_RECURSOS.vegeta_z;

    const STORY_SAVE_KEY = "da_story_save_v1";

    const STORY_SAGAS = [
        {
            id: "saga_classico",
            titulo: "Saga 1: Dragon Ball Clássico",
            subtitulo: "Da Primeira Corrida pelas Esferas à Red Ribbon e 23º Torneio",
            episodios: [
                {
                    id: "s1_ep1_pilaf",
                    numero: 1,
                    titulo: "A Primeira Corrida pelas Esferas",
                    subtitulo: "Goku vs Robô Pilaf pela posse das 7 Esferas",
                    descricao: "O Imperador Pilaf usa seu mecha gigante para tomar as Esferas do Dragão. Vença na Corrida pelas Esferas 2.0!",
                    p1Id: "goku_jovem",
                    p2Id: "robo_pilaf",
                    arenaId: "vale_rochoso",
                    diff: 1,
                    timer: 180,
                    regrasEspeciais: {
                        forceDragonBallMode: true,
                        dbRuleEra: "CLASSICO",
                        dbEndMode: "VITORIA_INSTANTANEA",
                        hpBars: 3
                    },
                    recompensaTexto: "Esfera de 4 Estrelas Protegida",
                    dialogos: [
                        { lado: "p2", fala: "Haha! Com a Máquina Pilaf em ação, nenhuma caixa ou rocha vai esconder as Esferas de mim!", textoEn: "Haha! With the Pilaf Machine in action, no crate or boulder will hide the Dragon Balls from me!" },
                        { lado: "p1", fala: "Não vou deixar você pegar a esfera do meu vovô! Vamos ver se esse robô aguenta o Bastão Mágico!", textoEn: "I won't let you take my grandpa's ball! Let's see if this robot can handle my Power Pole!" },
                        { lado: "p2", fala: "Tolo! Preparamos várias iscas falsas pela arena! Canhão Pilaf, fogo!", textoEn: "Fool! We planted fake decoys all over the arena! Pilaf Cannon, fire!" }
                    ]
                },
                {
                    id: "s1_ep2_general_blue",
                    numero: 2,
                    titulo: "Armadilha Submarina da Red Ribbon",
                    subtitulo: "Corrida pelas Esferas — Regra Clássica & 3 Desejos",
                    descricao: "General Blue caça as Esferas com ondas telecinéticas. Reúna as 7 Esferas e invoque Shenlong para fazer um desejo decisivo!",
                    p1Id: "goku_jovem",
                    p2Id: "general_blue",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: {
                        forceDragonBallMode: true,
                        dbRuleEra: "CLASSICO",
                        dbEndMode: "DESEJOS",
                        hpBars: 3
                    },
                    recompensaTexto: "Base Submarina Destruída",
                    dialogos: [
                        { lado: "p2", fala: "Em nome do Exército Red Ribbon, essas Esferas do Dragão serão confiscadas agora mesmo!", textoEn: "In the name of the Red Ribbon Army, those Dragon Balls are confiscated right now!" },
                        { lado: "p1", fala: "Ei! Você é da Red Ribbon! Não pense que esses truques psíquicos vão me parar!", textoEn: "Hey! You're with Red Ribbon! Don't think those psychic tricks can stop me!" },
                        { lado: "p2", fala: "Que insolência! Um único olhar meu vai congelar seus movimentos e tomar suas esferas!", textoEn: "Such insolence! A single glare from me will freeze you in place and take your balls!" }
                    ]
                },
                {
                    id: "s1_ep3_tao_pai_pai",
                    numero: 3,
                    titulo: "O Assassino da Torre Karin",
                    p1Id: "goku_jovem",
                    p2Id: "tao_pai_pai",
                    arenaId: "tenkaichi",
                    sceneId: "torre_karin",
                    diff: 2,
                    timer: 120,
                    recompensaTexto: "Água Sagrada de Karin",
                    dialogos: [
                        { lado: "p2", fala: "Então você é o garoto que derrotou o General Blue? O preço pela sua cabeça é alto!", textoEn: "So you're the kid who defeated General Blue? The bounty on your head is huge!" },
                        { lado: "p1", fala: "Você não devia mexer com os meus amigos, Tao Pai Pai! Agora eu treinei na Torre Karin!", textoEn: "You shouldn't mess with my friends, Mercenary Tao! Now I've trained at Korin Tower!" },
                        { lado: "p2", fala: "Tolo... Meu Dodonpa e minha lâmina oculta não deixam sobreviventes!", textoEn: "Fool... My Dodon Ray and hidden blade leave no survivors!" }
                    ]
                },
                {
                    id: "s1_ep4_torre_musculo",
                    numero: 4,
                    titulo: "Invasão à Torre Músculo",
                    subtitulo: "Goku vs Sargento Metálico & Androide 8",
                    descricao: "Combate 1v2 contra os dois colossos da Torre Músculo: Sargento Metálico e Androide 8 (Oitavo) lutam juntos!",
                    p1Id: "goku_jovem",
                    p2Id: "sargento_metalico",
                    enemyAllyId: "androide_8",
                    arenaId: "vale_rochoso",
                    sceneId: "torre_musculo",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { simultaneousEnemy: true },
                    recompensaTexto: "Androide 8 Libertado!",
                    dialogos: [
                        { lado: "p2", fala: "Alvo detectado na Torre Músculo! Androide nº 8, esmague o intruso imediatamente!", textoEn: "Target detected in Muscle Tower! Android 8, crush the intruder immediately!" },
                        { lado: "p1", fala: "Uau! Esse soldado é todo de metal... e aquele grandão nem parece querer brigar direito!", textoEn: "Whoa! That soldier is solid metal... and the big guy doesn't even seem to want to fight!" },
                        { lado: "p2", fala: "Cala a boca! Mísseis peitorais prontos para o disparo!", textoEn: "Shut up! Chest missiles locked and ready to fire!" }
                    ]
                },
                {
                    id: "s1_ep5_piccolo",
                    numero: 5,
                    titulo: "Final do 23º Tenkaichi Budokai",
                    p1Id: "goku_jovem",
                    p2Id: "piccolo",
                    arenaId: "tenkaichi",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Campeão do 23º Torneio!",
                    dialogos: [
                        { lado: "p2", fala: "Finalmente chegou a hora da minha vingança, Son Goku! Esta arena será o seu fim!" },
                        { lado: "p1", fala: "Eu não vou deixar você destruir o torneio nem o mundo, Piccolo!" },
                        { lado: "p2", fala: "Veremos se você sobrevive ao poder de um verdadeiro guerreiro Namekuseijin!" }
                    ]
                }
            ]
        },
        {
            id: "saga_saiyajin",
            titulo: "Saga 2: Saga Saiyajin",
            subtitulo: "A Chegada de Raditz, Nappa e o Duelo Contra Vegeta Oozaru",
            episodios: [
                {
                    id: "s2_ep1_raditz",
                    numero: 1,
                    titulo: "Ameaça do Espaço (2v1 Simultâneo)",
                    subtitulo: "Goku e Piccolo juntos contra Raditz",
                    descricao: "Aliança improvável: Goku e Piccolo lutam lado a lado em combate 2v1 simultâneo contra o invasor Saiyajin Raditz.",
                    p1Id: "goku_inicio",
                    allyId: "piccolo",
                    p2Id: "raditz",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, simultaneousAlly: true },
                    recompensaTexto: "Irmão Saiyajin Derrotado",
                    dialogos: [
                        { lado: "p2", fala: "Você é uma vergonha para os Saiyajins, Kakarotto! Nem mesmo com esse Namekuseijin você tem chance!" },
                        { lado: "p1", fala: "Piccolo, sozinhos não vamos conseguir! Vamos lutar juntos contra Raditz!" },
                        { lado: "ally", fala: "Hmph... É só uma trégua temporária, Goku. Não fique no meu caminho enquanto preparo o Makankosappo!" },
                        { lado: "p2", fala: "Tolice! Desapareçam diante do Double Sunday de um guerreiro de verdade!" }
                    ]
                },
                {
                    id: "s2_ep2_nappa",
                    numero: 2,
                    titulo: "Resistência dos Guerreiros Z",
                    subtitulo: "Yamcha & Chaos juntos contra Nappa (2v1)",
                    descricao: "Enquanto Goku corre pelo Caminho da Serpente, Yamcha e Chaos unem forças em 2v1 contra a fúria colossal de Nappa.",
                    p1Id: "yamcha",
                    allyId: "chaos",
                    p2Id: "nappa",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true },
                    recompensaTexto: "Honra dos Guerreiros Z",
                    dialogos: [
                        { lado: "p2", fala: "Hahaha! Yamcha e esse baixinho de chapéu acham mesmo que podem enfrentar um Saiyajin de elite?!" },
                        { lado: "p1", fala: "Não subestime os guerreiros da Terra, Nappa! Chaos, cubra minha abertura com telecinese!" },
                        { lado: "ally", fala: "Deixa comigo, Yamcha! Meu Dodonpa e minha telecinese vão segurar esse gigante!" },
                        { lado: "p2", fala: "Tolos! Sintam o impacto devastador do meu Bomber DX!" }
                    ]
                },
                {
                    id: "s2_ep3_vegeta",
                    numero: 3,
                    titulo: "Duelo de Saiyajins na Terra",
                    p1Id: "goku_inicio",
                    p2Id: "vegeta_scouter",
                    arenaId: "vale_rochoso",
                    diff: 3,
                    timer: 180,
                    recompensaTexto: "Orgulho Saiyajin Superado",
                    dialogos: [
                        { lado: "p2", fala: "Um guerreiro de classe baixa ousando desafiar o Príncipe dos Saiyajins?!" },
                        { lado: "p1", fala: "Mesmo sendo classe baixa, com muito esforço e o Kaioken eu posso superar a elite!" },
                        { lado: "p2", fala: "Insolente! Vou apagar você e este planeta miserável com meu Galick Ho!" },
                        { lado: "p1", fala: "Pode vir, Vegeta! O destino da Terra se decide nesta luta!" }
                    ]
                },
                {
                    id: "s2_ep4_oozaru",
                    numero: 4,
                    titulo: "O Corte da Cauda Gigante!",
                    subtitulo: "Goku & Yajirobe vs Vegeta Oozaru (2v1)",
                    descricao: "Vegeta libera a lua artificial e já inicia transformado em Oozaru com 2 barras! Acerte pelas costas com a katana de Yajirobe para cortar a cauda!",
                    p1Id: "goku_inicio",
                    allyId: "yajirobe",
                    p2Id: "vegeta_scouter",
                    arenaId: "vale_rochoso",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, autoOozaruOnStart: true, simultaneousAlly: true },
                    recompensaTexto: "Saga Saiyajin Concluída!",
                    dialogos: [
                        { lado: "p2", fala: "Raaargh! Agora vou esmagar seus ossos com o poder multiplicado por 10 do Grande Macaco Oozaru!" },
                        { lado: "p1", fala: "Cuidado! Ele ficou gigante! Yajirobe, tente atingir a cauda dele pelas costas com sua espada!" },
                        { lado: "ally", fala: "H-hein?! Eu só vim assistir! Mas se ninguém cortar essa cauda peluda, estamos perdidos... lá vai minha katana!" }
                    ]
                }
            ]
        },
        {
            id: "saga_namekusei_freeza",
            titulo: "Saga 3: Planeta Namekusei & Freeza",
            subtitulo: "A Corrida pelas Esferas, o Esquadrão Ginyu e o Imperador do Universo",
            episodios: [
                {
                    id: "s2_ep1_esferas",
                    numero: 1,
                    titulo: "A Corrida pelas 7 Esferas",
                    p1Id: "vegeta_scouter",
                    p2Id: "nail",
                    arenaId: "namekusei",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { dragonBallMode: true, hpBars: 3 },
                    recompensaTexto: "Esferas de Namek Reunidas",
                    dialogos: [
                        { lado: "p1", fala: "As Esferas do Dragão de Namekusei são muito maiores! A imortalidade será minha!" },
                        { lado: "p2", fala: "Não permitirei que um invasor profane a terra sagrada do Grande Patriarca!" },
                        { lado: "p1", fala: "Hmph! Então tente me impedir antes que eu reúna todas as 7 esferas!" }
                    ]
                },
                {
                    id: "s3_ep2_recoome",
                    numero: 2,
                    titulo: "Chegada em Namekusei",
                    subtitulo: "Goku vs Recoome",
                    descricao: "Recém-chegado a Namekusei após o treino sob gravidade 100G, Goku enfrenta a força bruta de Recoome.",
                    p1Id: "goku_meio",
                    p2Id: "recoome",
                    arenaId: "namekusei",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Recoome Derrotado!",
                    dialogos: [
                        { lado: "p2", fala: "Hahaha! O nome é Recoome! E você vai rir até chorar diante da minha Pose Invencível!" },
                        { lado: "p1", fala: "Meus amigos estão feridos... Não se preocupe, eu vou cuidar disso rapidinho!" },
                        { lado: "p2", fala: "Tolo! Ninguém sobrevive ao meu Recoome Eraser Gun!" }
                    ]
                },
                {
                    id: "s3_ep3_burter_jeice",
                    numero: 3,
                    titulo: "A Velocidade do Esquadrão Ginyu!",
                    subtitulo: "Goku & Vegeta vs Burter & Jeice (2v2 Simultâneo)",
                    descricao: "A dupla Cometa Roxo parte para o ataque em combate 2v2 simultâneo contra Goku e Vegeta!",
                    p1Id: "goku_meio",
                    allyId: "vegeta_scouter",
                    p2Id: "burter",
                    enemyAllyId: "jeice",
                    arenaId: "namekusei",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, simultaneousEnemy: true },
                    recompensaTexto: "Cometa Roxo Superado!",
                    dialogos: [
                        { lado: "p2", fala: "Sou o ser mais rápido do universo! Ninguém acompanha o furacão azul de Burter!" },
                        { lado: "p1", fala: "Vegeta, eles atacam em dupla coordenada! Vamos acabar com isso juntos!" },
                        { lado: "ally", fala: "Hmph! Não me dê ordens, Kakarotto... mas vou esmagar esses palhaços de Namekusei!" },
                        { lado: "p2", fala: "Jeice, agora! Prepare a nossa formação definitiva: Purple Comet Attack!" }
                    ]
                },
                {
                    id: "s3_ep4_ginyu_guldo",
                    numero: 4,
                    titulo: "O Líder das Forças Especiais",
                    subtitulo: "Goku & Piccolo vs Capitão Ginyu & Guldo (2v2)",
                    descricao: "Capitão Ginyu e os poderes temporais de Guldo testam Goku e Piccolo antes do encontro com Freeza.",
                    p1Id: "goku_meio",
                    allyId: "piccolo",
                    p2Id: "capitao_ginyu",
                    enemyAllyId: "guldo",
                    arenaId: "namekusei",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, simultaneousEnemy: true },
                    recompensaTexto: "Esquadrão Ginyu Derrotado!",
                    dialogos: [
                        { lado: "p2", fala: "Contemplem a pose suprema do Capitão Ginyu! Guldo, prenda os movimentos deles no tempo!" },
                        { lado: "p1", fala: "Cuidado com o baixinho de quatro olhos e com o raio roxo do Capitão Ginyu!" },
                        { lado: "ally", fala: "Deixe comigo, Goku. Meu Makankosappo vai quebrar a formação desse esquadrão!" },
                        { lado: "p2", fala: "Excelente poder de luta! Se eu ficar sem saída, esse corpo será meu: Troca de Corpos!" }
                    ]
                },
                {
                    id: "s2_ep2_freeza",
                    numero: 5,
                    titulo: "O Tirano Galáctico",
                    p1Id: "piccolo",
                    p2Id: "freeza",
                    arenaId: "namekusei",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Fusão com Nail",
                    dialogos: [
                        { lado: "p1", fala: "A força de Nail agora corre pelo meu corpo! Você vai pagar pelo que fez ao meu povo, Freeza!" },
                        { lado: "p2", fala: "Ohoho! Um mero Namekuseijin ousa enfrentar o Imperador do Universo?" },
                        { lado: "p1", fala: "Não subestime um guerreiro de Namekusei! Sinta o meu Makankosappo!" }
                    ]
                },
                {
                    id: "s2_ep3_ssj",
                    numero: 6,
                    titulo: "O Imperador do Universo — Lendário SSJ",
                    p1Id: "goku_meio",
                    p2Id: "freeza",
                    arenaId: "namekusei_chamas",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, autoTransformOnSecondBar: true },
                    recompensaTexto: "Saga Freeza Concluída!",
                    dialogos: [
                        { lado: "p2", fala: "Este planeta vai explodir em cinco minutos! Você não tem chance contra o meu poder!" },
                        { lado: "p1", fala: "Freeza! Você tirou a vida de pessoas inocentes e do meu melhor amigo... Eu nunca vou perdoar você!" },
                        { lado: "p2", fala: "Hahaha! Veremos se sua fúria sobrevive quando eu liberar 100% do meu poder!" },
                        { lado: "p1", fala: "Este é o despertar do Lendário Super Saiyajin! Acabou, Freeza!" }
                    ]
                }
            ]
        },
        {
            id: "saga_androides_cell",
            titulo: "Saga 4: Androides & Jogos de Cell",
            subtitulo: "A Ameaça Cibernética e o Despertar de Gohan",
            episodios: [
                {
                    id: "s4_ep0_a19_gero",
                    numero: 1,
                    titulo: "Ameaça Cibernética na Ilha Amenbo",
                    subtitulo: "Goku & Piccolo vs Androide 19 & Dr. Gero (2v2 Simultâneo)",
                    descricao: "Os primeiros androides da Red Ribbon surgem na ilha! Cuidado com a absorção de energia de Dr. Gero e Androide 19.",
                    p1Id: "goku_meio",
                    allyId: "piccolo",
                    p2Id: "androide_19",
                    enemyAllyId: "androide_20",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, simultaneousEnemy: true },
                    recompensaTexto: "Androides da Ilha Contidos!",
                    dialogos: [
                        { lado: "p2", fala: "Seus ataques de Ki não funcionam contra nós! Nossas palmas absorvem toda a energia!" },
                        { lado: "p1", fala: "Piccolo, quando eles levantarem o escudo de absorção, não dispare rajadas de energia!" },
                        { lado: "ally", fala: "Entendido, Goku! Vamos pressioná-los no corpo a corpo antes que o Dr. Gero recarregue!" }
                    ]
                },
                {
                    id: "s3_ep1_17",
                    numero: 2,
                    titulo: "Ameaça Cibernética",
                    p1Id: "piccolo",
                    p2Id: "androide_17",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Fusão com Kami-Sama",
                    dialogos: [
                        { lado: "p2", fala: "Ei, você não parece o mesmo Namekuseijin de antes. Quer mesmo testar sua sorte?" },
                        { lado: "p1", fala: "Eu me fundi novamente com Kami-Sama. Não sou mais apenas Piccolo!" },
                        { lado: "p2", fala: "Interessante... Minha energia é infinita, vamos ver quanto tempo você aguenta!" }
                    ]
                },
                {
                    id: "s3_ep2_vegeta_cell",
                    numero: 3,
                    titulo: "O Orgulho de Super Vegeta",
                    p1Id: "vegeta_z",
                    p2Id: "cell",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Ascensão Saiyajin",
                    dialogos: [
                        { lado: "p1", fala: "Depois de um ano na Sala do Tempo, ultrapassei os limites de um Super Saiyajin!" },
                        { lado: "p2", fala: "Vegeta... suas células me interessam, mas você ainda não conhece meu verdadeiro terror!" },
                        { lado: "p1", fala: "Cale a boca, inseto! Contemple o poder absoluto de Super Vegeta!" }
                    ]
                },
                {
                    id: "s3_ep3_gohan_cell",
                    numero: 4,
                    titulo: "Os Jogos de Cell — Fúria SSJ2",
                    p1Id: "gohan_jovem",
                    p2Id: "cell",
                    arenaId: "jogos_cell",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, autoTransformMaxOnSecondBar: true },
                    recompensaTexto: "Saga Cell Concluída!",
                    dialogos: [
                        { lado: "p2", fala: "Bem-vindo ao meu torneio, pequeno Gohan! Mostre-me a fúria que seu pai tanto elogia!" },
                        { lado: "p1", fala: "Eu não gosto de lutar... mas se você ameaçar a Terra e meus amigos, eu não vou recuar!" },
                        { lado: "p2", fala: "Hmph! Então enfrente a perfeição absoluta neste ringue de pedra!" },
                        { lado: "p1", fala: "Chega, Cell! Vou liberar todo o meu poder agora!" }
                    ]
                }
            ]
        },
        {
            id: "saga_majin_buu",
            titulo: "Saga 5: Saga Majin Buu",
            subtitulo: "Da Nave de Babidi ao Despertar do Terror Majin e Batalha Final",
            episodios: [
                {
                    id: "s5_ep0_yakon",
                    numero: 1,
                    titulo: "A Fera da Escuridão na Nave de Babidi",
                    subtitulo: "Goku vs Yakon",
                    descricao: "No segundo subsolo da nave de Babidi, Goku enfrenta Yakon, a fera demoníaca que devora luz e energia.",
                    p1Id: "goku_fim",
                    p2Id: "yakon",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Fera de Babidi Derrotada!",
                    dialogos: [
                        { lado: "p2", fala: "Grrr! A luz dos guerreiros é deliciosa! Vou devorar todo o seu Ki na escuridão!" },
                        { lado: "p1", fala: "Então você gosta de absorver energia? Vamos ver quanto poder um Super Saiyajin consegue te dar!" },
                        { lado: "p2", fala: "Raaargh! Sinta minhas garras retráteis das trevas!" }
                    ]
                },
                {
                    id: "s4_ep2_dabura",
                    numero: 2,
                    titulo: "O Rei do Reino Demoníaco",
                    p1Id: "gohan_adulto",
                    p2Id: "dabura",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Espada Z Libertada",
                    dialogos: [
                        { lado: "p2", fala: "Então você é o jovem Saiyajin que derrotou Cell? Parece que enfraqueceu na paz!" },
                        { lado: "p1", fala: "Posso ter negligenciado o treino, mas jamais deixarei você libertar Majin Buu!" },
                        { lado: "p2", fala: "Tolo! Minha Chama Demoníaca e minha saliva petrificante serão o seu fim!" }
                    ]
                },
                {
                    id: "s4_ep1_majin_vegeta",
                    numero: 3,
                    titulo: "Orgulho Sombrio — Majin Vegeta",
                    p1Id: "goku_fim",
                    p2Id: "vegeta_z",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { autoBranchOnStart: "K" },
                    recompensaTexto: "Duelo dos Rivais",
                    dialogos: [
                        { lado: "p2", fala: "Deixei Babidi despertar meu coração maligno por um único motivo, Kakarotto!" },
                        { lado: "p1", fala: "Vegeta... você realmente se deixou dominar só para lutar comigo?!" },
                        { lado: "p2", fala: "Cale a boca! Não há mais distrações — hoje decidiremos nossa rivalidade com tudo!" }
                    ]
                },
                {
                    id: "s5_ep4_evil_buu",
                    numero: 4,
                    titulo: "A Separação da Pura Maldade",
                    subtitulo: "Buu Gordo vs Evil Buu",
                    descricao: "A fúria de Majin Buu se divide em dois seres: o Buu inocente enfrenta sua metade maligna e cinzenta!",
                    p1Id: "buu_gordo",
                    p2Id: "evil_buu",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Confronto Majin!",
                    dialogos: [
                        { lado: "p1", fala: "Buu não gosta de você! Buu vai transformar você em chocolate!" },
                        { lado: "p2", fala: "Hmph... Eu sou a verdadeira maldade nascida de você. Desapareça!" },
                        { lado: "p1", fala: "Buu está muito bravo agora! Tome isso!" }
                    ]
                },
                {
                    id: "s4_ep3_super_buu",
                    numero: 5,
                    titulo: "O Pesadelo das Absorções",
                    p1Id: "gohan_adulto",
                    p2Id: "super_buu",
                    arenaId: "vale_rochoso",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 3, autoBuuAbsorptionsByBar: true },
                    recompensaTexto: "Poder Místico Desperto",
                    dialogos: [
                        { lado: "p1", fala: "O Velho Kaiohshin liberou meu poder oculto. Eu vim acabar com você, Majin Buu!" },
                        { lado: "p2", fala: "Hmph! Você ficou forte... mas não é o único que sabe roubar poder!" },
                        { lado: "p1", fala: "Não importa quantos guerreiros você tente absorver — eu não vou perder!" },
                        { lado: "p2", fala: "Vamos ver se seu poder Místico aguenta quando eu mudar de forma!" }
                    ]
                },
                {
                    id: "s5_ep6_vegito_buu",
                    numero: 6,
                    titulo: "O Guerreiro Fundido Supremo",
                    subtitulo: "Vegito vs Super Buu (Buuhan)",
                    descricao: "Unidos pelos Brincos Potara, Goku e Vegeta formam Vegito para enfrentar Super Buu com Gohan absorvido!",
                    p1Id: "vegito_z",
                    p2Id: "super_buu",
                    arenaId: "vale_rochoso",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, autoBranchOnStart: "U" },
                    recompensaTexto: "Supremacia Potara!",
                    dialogos: [
                        { lado: "p1", fala: "Yosha! Eu não sou Goku nem Vegeta... eu sou o guerreiro que vai acabar com você: Vegito!" },
                        { lado: "p2", fala: "Maldito! Mesmo fundidos, vocês não podem superar meu poder supremo com Gohan absorvido!" },
                        { lado: "p1", fala: "Hahaha! Vamos ver se você acompanha a velocidade de Super Vegito!" }
                    ]
                },
                {
                    id: "s4_ep4_kid_buu",
                    numero: 7,
                    titulo: "Batalha Final no Planeta Supremo",
                    p1Id: "goku_fim",
                    p2Id: "kid_buu",
                    arenaId: "planeta_supremo",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, p1BonusKiRegen: 1.25 },
                    recompensaTexto: "Saga Majin Buu Concluída!",
                    dialogos: [
                        { lado: "p2", fala: "Gyaaahaha! Grrr! (O terror puro de Majin Buu ruge no Mundo Sagrado!)" },
                        { lado: "p1", fala: "Este é o Planeta Supremo... se perdermos aqui, o universo inteiro será destruído!" },
                        { lado: "p1", fala: "Ainda bem que a energia deste lugar sagrado ajuda meu Ki a se recuperar mais rápido!" },
                        { lado: "p2", fala: "Raaaargh! (Kid Buu avança em fúria absoluta para o combate final!)" }
                    ]
                }
            ]
        },
        {
            id: "saga_dragon_ball_super",
            titulo: "Saga 6: Dragon Ball Super",
            subtitulo: "Dos Deuses da Destruição ao Torneio do Poder",
            episodios: [
                {
                    id: "s5_ep1_beerus",
                    numero: 1,
                    titulo: "A Batalha dos Deuses",
                    p1Id: "goku_super",
                    p2Id: "beerus",
                    arenaId: "planeta_supremo",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Ki Divino Desperto",
                    dialogos: [
                        { lado: "p2", fala: "Então você é o Saiyajin que derrotou Freeza? Mostre-me esse tal Deus Super Saiyajin!" },
                        { lado: "p1", fala: "Senhor Beerus, não posso deixar você destruir a Terra! Vou dar tudo o que tenho!" },
                        { lado: "p2", fala: "Muito bem. Vamos testar se o seu poder divino consegue divertir um Deus da Destruição!" }
                    ]
                },
                {
                    id: "s5_ep2_golden_freeza",
                    numero: 2,
                    titulo: "A Ressurreição Dourada",
                    p1Id: "vegeta_super",
                    p2Id: "freeza_super",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { autoTransformOnStart: true },
                    recompensaTexto: "Vingança Saiyajin",
                    dialogos: [
                        { lado: "p2", fala: "Ohoho! Treinei pela primeira vez na vida e alcancei minha forma definitiva: Golden Freeza!" },
                        { lado: "p1", fala: "Não importa quanto ouro você vista, Freeza! Eu também alcancei o poder dos deuses!" },
                        { lado: "p2", fala: "Insolente! Agora vai sentir a barragem mortal do novo Imperador do Universo!" }
                    ]
                },
                {
                    id: "s5_ep3_goku_black",
                    numero: 3,
                    titulo: "O Julgamento de Goku Black",
                    p1Id: "goku_super",
                    p2Id: "goku_black",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { autoTransformOnStart: true },
                    recompensaTexto: "Foice Rosé Contida",
                    dialogos: [
                        { lado: "p2", fala: "Contemple a beleza divina do Super Saiyajin Rosé! Os mortais serão purgados!" },
                        { lado: "p1", fala: "Roubar meu corpo para destruir inocentes... Eu nunca vou perdoar você, Black!" },
                        { lado: "p2", fala: "Tolo! Minha Foice Sombria cortará sua arrogância mortal ao meio!" }
                    ]
                },
                {
                    id: "s5_ep4_jiren_vegeta",
                    numero: 4,
                    titulo: "A Muralha do Universo 11",
                    p1Id: "vegeta_super",
                    p2Id: "jiren",
                    arenaId: "torneio_poder",
                    diff: 3,
                    timer: 180,
                    recompensaTexto: "Evolução Além dos Limites",
                    dialogos: [
                        { lado: "p2", fala: "Seus golpes não têm peso, Saiyajin. A força absoluta é a única justiça." },
                        { lado: "p1", fala: "Eu fiz uma promessa ao Universo 6 e à minha família! Vou quebrar meus limites e atravessar sua muralha!" },
                        { lado: "p2", fala: "Então venha com todo o seu orgulho. Veja se sobrevive ao meu Power Impact!" }
                    ]
                },
                {
                    id: "s5_ep5_instinto_superior",
                    numero: 5,
                    titulo: "O Limite dos Deuses — Instinto Superior",
                    p1Id: "goku_ui",
                    p2Id: "jiren",
                    arenaId: "torneio_poder",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, autoTransformOnSecondBar: true },
                    recompensaTexto: "Saga Dragon Ball Super Concluída!",
                    dialogos: [
                        { lado: "p2", fala: "Esse brilho prateado... Você finalmente despertou o verdadeiro Instinto Superior, Son Goku!" },
                        { lado: "p1", fala: "Meu corpo agora se move sozinho... Esta é a batalha final pelo destino do Universo 7!" },
                        { lado: "p2", fala: "Excelente! Então liberarei todo o meu poder oculto para esmagar os próprios limites!" }
                    ]
                }
            ]
        },
        {
            id: "saga_gt",
            titulo: "Saga 7: Dragon Ball GT",
            subtitulo: "Baby Vegeta, Super 17 e a Guerra dos Dragões Malignos",
            episodios: [
                {
                    id: "s6_ep5_baby_vegeta",
                    numero: 1,
                    titulo: "A Vingança dos Tsufurujins (Oozaru Dourado)",
                    p1Id: "goku_gt",
                    p2Id: "baby_vegeta",
                    arenaId: "planeta_supremo",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, autoTransformOnStart: true, autoTransformMaxOnSecondBar: true },
                    recompensaTexto: "Ódio Tsufurujin Superado",
                    dialogos: [
                        { lado: "p2", fala: "Finalmente o sangue Saiyajin e o ódio dos Tsufurujins se uniram no corpo perfeito: Super Baby 2!" },
                        { lado: "p1", fala: "Baby! Saia do corpo do Vegeta agora! Você não vai usar a força dele para destruir a Terra!" },
                        { lado: "p2", fala: "Jamais! Com os raios Blutz, despertarei a fúria suprema do Oozaru Dourado!" }
                    ]
                },
                {
                    id: "s7_ep2_super_17",
                    numero: 2,
                    titulo: "O Androide Supremo dos Dois Infernos",
                    p1Id: "goku_gt",
                    allyId: "uub",
                    p2Id: "super_17",
                    arenaId: "vale_rochoso",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, enemyHpBars: 2 },
                    recompensaTexto: "Super 17 Destruído",
                    dialogos: [
                        { lado: "p2", fala: "A união dos dois Nº 17 criou o guerreiro cibernético definitivo! Toda a sua energia só me fortalece!" },
                        { lado: "p1", fala: "Cuidado com os ataques de Ki, Uub! Ele está absorvendo tudo!" }
                    ]
                },
                {
                    id: "s7_ep3_dragoes_fogo_gelo",
                    numero: 3,
                    titulo: "Os Dragões de Fogo e Gelo (4★ e 3★)",
                    p1Id: "goku_gt",
                    p2Id: "nuova_shenron",
                    enemyAllyId: "eis_shenron",
                    arenaId: "vale_rochoso",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { simultaneousEnemy: true },
                    recompensaTexto: "Chamas e Gelo Derrotados",
                    dialogos: [
                        { lado: "p2", fala: "Eu sou o Dragão de 4 Estrelas, Nuova Shenron! Enfrente o calor do sol ao lado de meu irmão Eis!" },
                        { lado: "p1", fala: "Dois Dragões Malignos de uma vez?! Hora de despertar o Super Saiyajin 4!" }
                    ]
                },
                {
                    id: "s7_ep4_omega_shenron",
                    numero: 4,
                    titulo: "O Dragão Maligno Final e as Esferas Corrompidas!",
                    p1Id: "goku_gt",
                    allyId: "vegeta_gt",
                    p2Id: "omega_shenron",
                    arenaId: "vale_rochoso",
                    diff: 3,
                    timer: 210,
                    regrasEspeciais: {
                        simultaneousAlly: true,
                        forceDragonBallMode: true,
                        dbRuleEra: "GT_CORROMPIDO",
                        dbEndMode: "DESEJOS",
                        enemyHpBars: 2,
                        autoTransformOnSecondBar: true
                    },
                    recompensaTexto: "Saga Dragon Ball GT Concluída!",
                    dialogos: [
                        { lado: "p2", fala: "Toda a energia negativa acumulada nas Esferas do Dragão agora pertence a mim! Quando eu absorver todas as 7, serei invencível!" },
                        { lado: "p1", fala: "Vegeta! Só temos uma chance contra Omega Shenron: a Fusão Metamoru em Gogeta SSJ4!" }
                    ]
                }
            ]
        },
        {
            id: "saga_filmes",
            titulo: "Filmes & Especiais (Saga 8)",
            subtitulo: "Categoria Dedicada — 10 Batalhas Icônicas dos Filmes e Especiais de Dragon Ball Z",
            episodios: [
                {
                    id: "s8_ep1_bardock",
                    numero: 1,
                    titulo: "O Último Saiyajin Contra o Tirano",
                    p1Id: "bardock",
                    p2Id: "freeza",
                    arenaId: "namekusei_chamas",
                    sceneId: "orbita_vegeta",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Orgulho de Bardock Desperto",
                    dialogos: [
                        { lado: "p1", fala: "Eu vi o futuro do meu povo... Freeza! Vou mudar o destino do Planeta Vegeta com minhas próprias mãos!" },
                        { lado: "p2", fala: "Ohoho! Um verme de classe baixa ousando desafiar o Imperador do Universo? Que piada!" }
                    ]
                },
                {
                    id: "s8_ep2_turles",
                    numero: 2,
                    titulo: "A Árvore do Poder na Terra",
                    p1Id: "goku_inicio",
                    p2Id: "turles",
                    arenaId: "vale_rochoso",
                    sceneId: "arvore_sagrada",
                    diff: 2,
                    timer: 180,
                    recompensaTexto: "Shinseiju Destruída",
                    dialogos: [
                        { lado: "p2", fala: "Esta árvore vai sugar toda a energia da Terra e gerar o fruto supremo dos deuses para mim!" },
                        { lado: "p1", fala: "Não vou deixar você destruir nosso planeta, Turles! Vou acabar com isso com o Kaioken!" }
                    ]
                },
                {
                    id: "s6_ep3_lord_slug",
                    numero: 3,
                    titulo: "O Super Namekuseijin Maligno",
                    p1Id: "goku_inicio",
                    allyId: "piccolo",
                    p2Id: "lord_slug",
                    arenaId: "vale_rochoso",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, enemyHpBars: 2, autoTransformOnSecondBar: true },
                    recompensaTexto: "Guardião da Terra",
                    dialogos: [
                        { lado: "p2", fala: "Um Super Namekuseijin como eu não conhece limites! A Terra agora pertence ao meu exército!" },
                        { lado: "p1", fala: "Piccolo, vamos juntos! Não deixe o tamanho gigante dele nos intimidar!" }
                    ]
                },
                {
                    id: "s6_ep2_cooler",
                    numero: 4,
                    titulo: "A Vingança do Irmão de Freeza (5ª Forma)",
                    p1Id: "goku_meio",
                    p2Id: "cooler",
                    arenaId: "namekusei",
                    diff: 2,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, autoTransformOnSecondBar: true },
                    recompensaTexto: "Clã do Freeza Contido",
                    dialogos: [
                        { lado: "p2", fala: "Meu irmão Freeza foi descuidado demais. Eu possuo uma transformação além da dele!" },
                        { lado: "p1", fala: "Mesmo na sua 5ª Forma, Cooler, você não vai destruir a Terra!" }
                    ]
                },
                {
                    id: "s8_ep5_metal_cooler",
                    numero: 5,
                    titulo: "O Exército da Estrela Gete",
                    p1Id: "goku_meio",
                    allyId: "vegeta_z",
                    p2Id: "metal_cooler",
                    arenaId: "namekusei",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, enemyHpBars: 2 },
                    recompensaTexto: "Estrela Gete Sobrecarregada",
                    dialogos: [
                        { lado: "p2", fala: "A Estrela Gete reconstruiu meu corpo em metal perfeito e repara cada dano em segundos!" },
                        { lado: "p1", fala: "Vegeta, vamos liberar todo o nosso Ki juntos para sobrecarregar esse corpo metálico!" }
                    ]
                },
                {
                    id: "s8_ep6_androides_13_14",
                    numero: 6,
                    titulo: "Batalha Extrema no Gelo!",
                    p1Id: "goku_fim",
                    allyId: "vegeta_z",
                    p2Id: "androide_13",
                    enemyAllyId: "androide_14",
                    arenaId: "vale_rochoso",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, simultaneousEnemy: true },
                    recompensaTexto: "Chips Cibernéticos Destruídos",
                    dialogos: [
                        { lado: "p2", fala: "Fomos programados pelo Dr. Gero com um único objetivo: eliminar Son Goku!" },
                        { lado: "p1", fala: "Vegeta, cuide do grandalhão enquanto eu seguro o Androide 13!" }
                    ]
                },
                {
                    id: "s6_ep1_broly",
                    numero: 7,
                    titulo: "O Lendário Super Saiyajin",
                    p1Id: "goku_fim",
                    allyId: "gohan_jovem",
                    p2Id: "broly",
                    arenaId: "vale_rochoso",
                    sceneId: "novo_vegeta",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, enemyHpBars: 2, autoTransformOnSecondBar: true },
                    recompensaTexto: "Lenda Derrotada",
                    dialogos: [
                        { lado: "p2", fala: "Kakarotto!! Meu poder está transbordando... Eu sou o verdadeiro demônio Super Saiyajin!" },
                        { lado: "p1", fala: "Gohan, mantenha a guarda alta! O poder do Broly não para de crescer!" }
                    ]
                },
                {
                    id: "s8_ep8_bojack",
                    numero: 8,
                    titulo: "Os Piratas Galácticos Libertados",
                    p1Id: "gohan_jovem",
                    p2Id: "bojack",
                    arenaId: "tenkaichi",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { enemyHpBars: 2, autoTransformOnSecondBar: true },
                    recompensaTexto: "Clã Hera Banido",
                    dialogos: [
                        { lado: "p2", fala: "O selo dos Kaioh foi quebrado! Agora todo este planeta pertence ao Clã Hera!" },
                        { lado: "p1", fala: "Não preciso mais ter medo de lutar... Vou proteger a Terra com o Super Saiyajin 2!" }
                    ]
                },
                {
                    id: "s6_ep4_janemba",
                    numero: 9,
                    titulo: "Fusão no Inferno! Nasce Gogeta",
                    p1Id: "goku_fim",
                    allyId: "vegeta_z",
                    p2Id: "super_janemba",
                    arenaId: "planeta_supremo",
                    sceneId: "dimensao_janemba",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, enemyHpBars: 2 },
                    recompensaTexto: "Outro Mundo Purificado",
                    dialogos: [
                        { lado: "p2", fala: "Gyaaah! Kihihi! (Super Janemba distorce o espaço ao redor com blocos dimensionais cortantes!)" },
                        { lado: "p1", fala: "Vegeta! Ele é forte demais sozinho — é hora da Fusão Metamoru para despertar Gogeta!" }
                    ]
                },
                {
                    id: "s8_ep10_tapion",
                    numero: 10,
                    titulo: "A Melodia da Ocarina e o Golpe do Dragão",
                    p1Id: "goku_fim",
                    allyId: "tapion",
                    p2Id: "super_buu",
                    arenaId: "planeta_supremo",
                    sceneId: "arena_outro_mundo",
                    diff: 3,
                    timer: 180,
                    regrasEspeciais: { simultaneousAlly: true, enemyHpBars: 2 },
                    recompensaTexto: "Filmes & Especiais Concluídos!",
                    dialogos: [
                        { lado: "p1", fala: "Tapion, sua ocarina vai segurar os ataques enquanto eu preparo o Golpe do Dragão!" },
                        { lado: "p2", fala: "Gyaaaah! Nenhum som ou espada vai impedir o meu poder!" }
                    ]
                }
            ]
        },
        {
            id: "saga_torneios",
            titulo: "Torneios Tenkaichi Budokai",
            subtitulo: "Finais clássicas com escolha livre de lado (Jogue como Lutador A ou B)",
            alwaysUnlocked: true,
            episodios: [
                {
                    id: "t_ep1_21_tenkaichi",
                    numero: 1,
                    titulo: "Final do 21º Tenkaichi Budokai",
                    tituloEn: "21st World Tournament Final",
                    p1Id: "goku_jovem",
                    p2Id: "mestre_kame",
                    arenaId: "tenkaichi",
                    diff: 1,
                    timer: 120,
                    alwaysUnlocked: true,
                    allowSideChoice: true,
                    recompensaTexto: "Selo do 21º Tenkaichi",
                    dialogos: [
                        { lado: "p2", fala: "Ho ho! Mostre ao seu velho mestre tudo o que aprendeu com o treinamento da Tartaruga!", textoEn: "Ho ho! Show your old master everything you learned from Turtle School training!" },
                        { lado: "p1", fala: "Beleza, Mestre Kame! Não vou perder fora do ringue dessa vez!", textoEn: "All right, Master Roshi! I won't lose by ring-out this time!" }
                    ],
                    dialogosB: [
                        { lado: "p1", fala: "Como Jackie Chun, preciso ensinar ao Goku que sempre existe um muro maior a superar!", textoEn: "As Jackie Chun, I must teach Goku there is always a higher peak to overcome!" },
                        { lado: "p2", fala: "Pode vir com tudo! Meu Kamehameha está pronto!", textoEn: "Bring it on! My Kamehameha is ready!" }
                    ]
                },
                {
                    id: "t_ep2_22_tenkaichi",
                    numero: 2,
                    titulo: "Final do 22º Tenkaichi Budokai",
                    tituloEn: "22nd World Tournament Final",
                    p1Id: "goku_jovem",
                    p2Id: "tenshinhan",
                    arenaId: "tenkaichi",
                    diff: 2,
                    timer: 120,
                    alwaysUnlocked: true,
                    allowSideChoice: true,
                    recompensaTexto: "Selo do 22º Tenkaichi",
                    dialogos: [
                        { lado: "p2", fala: "A escola Garça nunca recua! Prepare-se para o Kikoho e o Voo!", textoEn: "The Crane School never backs down! Brace for the Tri-Beam!" },
                        { lado: "p1", fala: "Você é fortíssimo, Tenshinhan! Vamos lutar pra valer!", textoEn: "You're super strong, Tien! Let's give this fight everything!" }
                    ],
                    dialogosB: [
                        { lado: "p1", fala: "Vou provar meu verdadeiro caminho de artista marcial contra o jovem Goku!", textoEn: "I will prove my true martial arts path against young Goku!" },
                        { lado: "p2", fala: "Certo! Não vou segurar nenhum golpe!", textoEn: "Right! I won't hold back a single strike!" }
                    ]
                },
                {
                    id: "t_ep3_23_tenkaichi",
                    numero: 3,
                    titulo: "Final do 23º Tenkaichi Budokai",
                    tituloEn: "23rd World Tournament Final",
                    p1Id: "goku_inicio",
                    p2Id: "piccolo",
                    arenaId: "tenkaichi",
                    diff: 2,
                    timer: 150,
                    alwaysUnlocked: true,
                    allowSideChoice: true,
                    recompensaTexto: "Campeão Mundial!",
                    dialogos: [
                        { lado: "p2", fala: "Desta vez eu serei o novo Imperador da Terra e o vencedor deste torneio!", textoEn: "This time I will claim both the tournament title and the Earth!" },
                        { lado: "p1", fala: "A Terra não vai cair nas suas mãos, Piccolo! Vou vencer justo na arena!", textoEn: "Earth won't fall into your hands, Piccolo! I'll beat you right here!" }
                    ],
                    dialogosB: [
                        { lado: "p1", fala: "Son Goku... aperfeiçoei o Makankosappo só para encerrar nossa conta hoje!", textoEn: "Son Goku... I honed my Special Beam Cannon just to settle our score today!" },
                        { lado: "p2", fala: "Pode tentar, Piccolo! Não vou deixar brechas!", textoEn: "Give it your best shot, Piccolo! I won't leave an opening!" }
                    ]
                },
                {
                    id: "t_ep4_cell_games",
                    numero: 4,
                    titulo: "Final dos Jogos de Cell",
                    tituloEn: "Cell Games Final",
                    p1Id: "gohan_jovem",
                    p2Id: "cell",
                    arenaId: "jogos_cell",
                    diff: 3,
                    timer: 150,
                    alwaysUnlocked: true,
                    allowSideChoice: true,
                    recompensaTexto: "Campeão dos Jogos de Cell",
                    dialogos: [
                        { lado: "p2", fala: "Mostre-me essa fúria oculta que seu pai tanto gaba, garoto!", textoEn: "Show me that hidden rage your father bragged about, boy!" },
                        { lado: "p1", fala: "Você foi longe demais... Eu vou acabar com esse torneio agora!", textoEn: "You've gone far enough... I will end your tournament right now!" }
                    ],
                    dialogosB: [
                        { lado: "p1", fala: "Eu sou o Ser Perfeito! Nenhum Saiyajin sobreviverá ao meu Kamehameha Solar!", textoEn: "I am the Perfect Being! No Saiyan can survive my Solar Kamehameha!" },
                        { lado: "p2", fala: "Não enquanto eu puder lutar com tudo que tenho!", textoEn: "Not while I still have strength to fight!" }
                    ]
                },
                {
                    id: "t_ep5_25_tenkaichi_adulto",
                    numero: 5,
                    titulo: "25º Tenkaichi — Final Adulto",
                    tituloEn: "25th World Tournament Adult Final",
                    p1Id: "androide_18",
                    p2Id: "mr_satan",
                    arenaId: "tenkaichi",
                    diff: 1,
                    timer: 120,
                    alwaysUnlocked: true,
                    allowSideChoice: true,
                    recompensaTexto: "Prêmio do Torneio!",
                    dialogos: [
                        { lado: "p2", fala: "Hahaha! O Grande Campeão Mr. Satan jamais perde na frente das câmeras!", textoEn: "Hahaha! The great Champ Mr. Satan never loses in front of the cameras!" },
                        { lado: "p1", fala: "Escuta aqui, velhote... pague o dobro do prêmio ou eu te jogo no muro!", textoEn: "Listen up, old man... double the prize money or I toss you out of the ring!" }
                    ],
                    dialogosB: [
                        { lado: "p1", fala: "É hora do Dynamite Kick definitivo para defender meu cinturão!", textoEn: "Time for my ultimate Dynamite Kick to defend the championship belt!" },
                        { lado: "p2", fala: "Você tem certeza que quer tentar isso comigo?", textoEn: "Are you really sure you want to try that on me?" }
                    ]
                },
                {
                    id: "t_ep6_28_tenkaichi_uub",
                    numero: 6,
                    titulo: "28º Tenkaichi — Goku vs. Uub",
                    tituloEn: "28th Tournament — Goku vs. Uub",
                    p1Id: "goku_fim",
                    p2Id: "uub",
                    arenaId: "tenkaichi",
                    diff: 2,
                    timer: 150,
                    alwaysUnlocked: true,
                    allowSideChoice: true,
                    recompensaTexto: "Herdeiro da Terra",
                    dialogos: [
                        { lado: "p2", fala: "Eu preciso ganhar esse prêmio para ajudar minha aldeia... Desculpe, mas vou com tudo!", textoEn: "I need to win the prize for my village... Sorry, I'm going all out!" },
                        { lado: "p1", fala: "É assim que se fala, garoto! Vamos despertar esse seu poder escondido!", textoEn: "That's the spirit, kid! Let's awaken that hidden power of yours!" }
                    ],
                    dialogosB: [
                        { lado: "p1", fala: "Senhor Goku, não vou recuar nem um centímetro neste combate!", textoEn: "Mr. Goku, I won't back down a single inch in this match!" },
                        { lado: "p2", fala: "Haha! Estou esperando há dez anos por essa luta, Uub!", textoEn: "Haha! I've waited ten years for this fight, Uub!" }
                    ]
                },
                {
                    id: "t_ep7_exibicao_top",
                    numero: 7,
                    titulo: "Exibição Zen — Goku vs. Toppo",
                    tituloEn: "Zen Exhibition — Goku vs. Toppo",
                    p1Id: "goku_super",
                    p2Id: "toppo",
                    arenaId: "torneio_poder",
                    diff: 3,
                    timer: 150,
                    alwaysUnlocked: true,
                    allowSideChoice: true,
                    recompensaTexto: "Justiça Testada!",
                    dialogos: [
                        { lado: "p2", fala: "Son Goku! Como líder da Tropa do Orgulho, mostrarei o peso da Justiça!", textoEn: "Son Goku! As leader of the Pride Troopers, I will show you true Justice!" },
                        { lado: "p1", fala: "Que demais! Então prepara a guarda pro Super Saiyajin Blue!", textoEn: "Awesome! Then brace yourself for Super Saiyan Blue!" }
                    ],
                    dialogosB: [
                        { lado: "p1", fala: "Em nome da Justiça do Universo 11, irei deter você aqui, Son Goku!", textoEn: "In the name of Universe 11's Justice, I shall stop you here, Son Goku!" },
                        { lado: "p2", fala: "Vamos ver qual dos dois aguenta mais no calor da batalha!", textoEn: "Let's see who holds up stronger in the heat of battle!" }
                    ]
                },
                {
                    id: "t_ep8_final_top",
                    numero: 8,
                    titulo: "Final do Torneio do Poder",
                    tituloEn: "Tournament of Power Final",
                    p1Id: "goku_ui",
                    p2Id: "jiren",
                    arenaId: "torneio_poder",
                    diff: 3,
                    timer: 180,
                    alwaysUnlocked: true,
                    allowSideChoice: true,
                    recompensaTexto: "Lenda dos Universos!",
                    dialogos: [
                        { lado: "p2", fala: "A força é tudo que importa. Nem o Instinto Superior vai me derrubar!", textoEn: "Strength is absolute. Not even Ultra Instinct can topple me!" },
                        { lado: "p1", fala: "Não estou sozinho aqui, Jiren... A confiança de todo o Universo 7 luta comigo!", textoEn: "I'm not standing alone, Jiren... The trust of Universe 7 fights with me!" }
                    ],
                    dialogosB: [
                        { lado: "p1", fala: "Venha, Son Goku! Prove que essa velocidade do Instinto Superior supera minha força!", textoEn: "Come, Son Goku! Prove that Ultra Instinct speed can overcome my might!" },
                        { lado: "p2", fala: "Chegamos ao limite... Agora tudo se decide nesta arena!", textoEn: "We've reached the peak... Everything is decided in this arena!" }
                    ]
                }
            ]
        }
    ];

    const STORY_SCENES = {
        torre_karin: {
            id: "torre_karin",
            nomePt: "Torre de Karin",
            nomeEn: "Korin Tower",
            trackBgm: "tenkaichi"
        },
        torre_musculo: {
            id: "torre_musculo",
            nomePt: "Torre Músculo Nevada",
            nomeEn: "Snowy Muscle Tower",
            trackBgm: "vale_rochoso"
        },
        orbita_vegeta: {
            id: "orbita_vegeta",
            nomePt: "Órbita Espacial do Planeta Vegeta",
            nomeEn: "Planet Vegeta Orbit",
            trackBgm: "namekusei_chamas"
        },
        arvore_sagrada: {
            id: "arvore_sagrada",
            nomePt: "Árvore Sagrada",
            nomeEn: "Tree of Might",
            trackBgm: "vale_rochoso"
        },
        novo_vegeta: {
            id: "novo_vegeta",
            nomePt: "Planeta Novo Vegeta",
            nomeEn: "New Planet Vegeta",
            trackBgm: "vale_rochoso"
        },
        dimensao_janemba: {
            id: "dimensao_janemba",
            nomePt: "Dimensão das Esferas de Cristal",
            nomeEn: "Crystal Dimension",
            trackBgm: "planeta_supremo"
        },
        arena_outro_mundo: {
            id: "arena_outro_mundo",
            nomePt: "Arena Celestial do Outro Mundo",
            nomeEn: "Other World Celestial Arena",
            trackBgm: "planeta_supremo"
        }
    };

    // ==========================================
    // 1C. CATÁLOGO DE TRILHAS BGM & VOZES (v16.4)
    // ==========================================
    const BGM_TRACKS = {
        menu: "assets/audio/bgm/menu_theme.mp3",
        tenkaichi: "assets/audio/bgm/arena_tenkaichi.mp3",
        namek: "assets/audio/bgm/arena_namek.mp3",
        namekusei: "assets/audio/bgm/arena_namek.mp3",
        namek_chamas: "assets/audio/bgm/arena_namek_chamas.mp3",
        namekusei_chamas: "assets/audio/bgm/arena_namek_chamas.mp3",
        vale_rochoso: "assets/audio/bgm/arena_vale.mp3",
        sala_tempo: "assets/audio/bgm/arena_sala_tempo.mp3",
        jogos_cell: "assets/audio/bgm/arena_cell.mp3",
        planeta_supremo: "assets/audio/bgm/arena_supremo.mp3",
        torneio_poder: "assets/audio/bgm/arena_torneio_poder.mp3",
        _fallback: "assets/audio/bgm/arena_vale.mp3"
    };

    const VOICE_CLIPS = {
        announcer: {
            fight: {
                "pt-BR": "assets/audio/voice/announcer/pt-BR/fight.mp3",
                "en": "assets/audio/voice/announcer/en/fight.mp3",
                label: { "pt-BR": "Lutar!", "en": "Fight!" }
            },
            ko: {
                "pt-BR": "assets/audio/voice/announcer/pt-BR/ko.mp3",
                "en": "assets/audio/voice/announcer/en/ko.mp3",
                label: { "pt-BR": "K.O.!", "en": "K.O.!" }
            },
            beam_clash: {
                "pt-BR": "assets/audio/voice/announcer/pt-BR/beam_clash.mp3",
                "en": "assets/audio/voice/announcer/en/beam_clash.mp3",
                label: { "pt-BR": "Duelo de Feixes!", "en": "Beam Clash!" }
            },
            power_clash: {
                "pt-BR": "assets/audio/voice/announcer/pt-BR/power_clash.mp3",
                "en": "assets/audio/voice/announcer/en/power_clash.mp3",
                label: { "pt-BR": "Disputa de Força!", "en": "Power Clash!" }
            },
            combo_breaker: {
                "pt-BR": "assets/audio/voice/announcer/pt-BR/combo_breaker.mp3",
                "en": "assets/audio/voice/announcer/en/combo_breaker.mp3",
                label: { "pt-BR": "Escape de Combo!", "en": "Combo Breaker!" }
            },
            shenron: {
                "pt-BR": "assets/audio/voice/announcer/pt-BR/shenron.mp3",
                "en": "assets/audio/voice/announcer/en/shenron.mp3",
                label: { "pt-BR": "Shenlong Invocado!", "en": "Shenron Summoned!" }
            },
            victory: {
                "pt-BR": "assets/audio/voice/announcer/pt-BR/victory.mp3",
                "en": "assets/audio/voice/announcer/en/victory.mp3",
                label: { "pt-BR": "Vitória!", "en": "Victory!" }
            }
        },
        narrator: {}
    };

    for (const saga of STORY_SAGAS) {
        if (saga && saga.id) {
            VOICE_CLIPS.narrator[saga.id] = {
                "pt-BR": `assets/audio/voice/narrator/pt-BR/${saga.id}.mp3`,
                "en": `assets/audio/voice/narrator/en/${saga.id}.mp3`
            };
        }
    }

    const MAX_BATTLE_LOG_EVENTS = 600;

    // ==========================================
    // 2. REFERÊNCIAS DO DOM E ESTADO GLOBAL
    // ==========================================
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    const controlsPanel = document.getElementById("controlsPanel");
    const controlsToggleHint = document.getElementById("controlsToggleHint");

    function createEmptyTournamentState() {
        return {
            active: false,
            subMode: "P1_VS_CPU",        // "P1_VS_CPU" | "CPU_VS_CPU"
            format: "TENKAICHI_CLASSICO", // "TENKAICHI_CLASSICO" | "JOGOS_CELL" | "TORNEIO_ESFERAS" | "TORNEIO_PODER_2V2" | "TORNEIO_OUTRO_MUNDO"
            size: 8,                      // 8 | 16 | 32 (32 exclusivo de TENKAICHI_CLASSICO; TORNEIO_PODER_2V2 e TORNEIO_OUTRO_MUNDO usam 8 ou 16)
            stage: "MATA_MATA",           // "MATA_MATA" | "GRUPOS"
            groups: [],
            groupMatches: [],
            activeGroupTab: 0,
            seeding: "ALEATORIO",         // "ALEATORIO" | "CABECAS_CHAVE"
            gauntletRole: "DESAFIANTE",   // "DESAFIANTE" | "CAMPEAO"
            activeBlockPage: 0,
            roundIndex: 0,
            matchIndex: 0,
            champion: null,
            eliminatedPlayer: false,
            entrants: [],
            rounds: [[], [], []],
            entrantStats: {},
            mvpAwards: [],
            rankingRows: [],
            championCarryHpPct: 1.0,
            championCarryDefPct: 1.0
        };
    }

    function createEmptyFusionTeamState() {
        return {
            active: false,
            inSequence: false,
            method: null,
            recipe: null,
            timer: 0,
            maxTimer: 0,
            permanent: false,
            originalFighters: [],
            fusedFighter: null,
            sequenceTimer: 0,
            sequenceDuration: 1.5,
            midX: 0,
            midY: 0,
            flashTriggered: false,
            cooldownAfterSplit: 0
        };
    }

    function createEmptyFusionState() {
        return {
            A: createEmptyFusionTeamState(),
            B: createEmptyFusionTeamState()
        };
    }

    function createEmptyDbWishState() {
        return {
            active: false,
            team: null,
            timer: 0,
            maxTimer: (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.wishDuration) || 4.0,
            dragonType: "SHENLONG",
            chosenWish: null,
            scatterTimer: 0,
            scatterCooldown: 0,
            scatterArcs: [],
            summonerX: CONFIG.ARENA.WIDTH * 0.5,
            summonerY: 780,
            aiDecisionDelay: 0
        };
    }

    const VILLAIN_OR_BOSS_IDS = new Set([
        "raditz", "nappa", "vegeta_saiyajin", "freeza", "cooler", "king_cold",
        "cell", "super_buu", "kid_buu", "lord_slug", "dabura", "super_janemba",
        "baby_vegeta", "hatchiyack", "goku_black", "zamasu", "zamasu_fundido",
        "broly_z", "tao_pai_pai", "general_blue", "robo_pilaf", "sargento_metalico",
        "piccolo_daimaoh", "jiren", "hit",
        "capitao_ginyu", "recoome", "burter", "jeice", "guldo",
        "androide_20", "androide_19", "yakon", "evil_buu",
        "super_17", "nuova_shenron", "eis_shenron", "omega_shenron"
    ]);

    function isVillainOrBoss(fighter) {
        if (!fighter) return false;
        if (gameState.story && gameState.story.active && fighter.team === "B") return true;
        const racaId = fighter.raca ? fighter.raca.id : "";
        if (racaId === "freeza" || racaId === "demonio" || racaId === "tsufurujin" || racaId === "dragao_maligno") return true;
        if (fighter.marcaMajin) return true;
        const charId = resolveCanonicalCharId(fighter);
        if (charId && VILLAIN_OR_BOSS_IDS.has(charId)) return true;
        return false;
    }

    const TRAINING_CATEGORIES = [
        {
            id: "movimentacao",
            titulo: "Movimentação e Esquiva",
            icone: "💨",
            descricao: "Domine o voo livre 360°, o Teleporte atrás do rival e o Dragon Dash.",
            objetivos: [
                { id: "fly_move", texto: "Voe pela arena (movimente-se livremente)" },
                { id: "teleport_l", texto: "Faça um Teleporte rápido [L]" },
                { id: "dragon_dash", texto: "Ative o Dragon Dash [Segurar L]" }
            ]
        },
        {
            id: "combos",
            titulo: "Combos e Golpes Pesados",
            icone: "👊",
            descricao: "Conecte sequências corpo a corpo e quebre a guarda com ataques pesados.",
            objetivos: [
                { id: "combo_4", texto: "Acerte um combo de 4 golpes seguidos [J]" },
                { id: "heavy_u", texto: "Use Agarrão ou Golpe Pesado [U]" }
            ]
        },
        {
            id: "defesa",
            titulo: "Defesa e Contra-Ataque",
            icone: "🛡️",
            descricao: "Bloqueie rajadas, acerte a Defesa Perfeita e rebata disparos de Ki.",
            objetivos: [
                { id: "guard_hold", texto: "Segure a Defesa para bloquear ataques" },
                { id: "perfect_parry", texto: "Faça uma Defesa Perfeita (toque Defesa na hora do impacto)" },
                { id: "ki_deflect", texto: "Rebata uma esfera de Ki do adversário" }
            ]
        },
        {
            id: "energia",
            titulo: "Disparos de Energia e Duelo de Feixes",
            icone: "💥",
            descricao: "Dispare rajadas de energia, Técnicas Especiais e Técnicas Supremas.",
            objetivos: [
                { id: "ki_blast_k", texto: "Dispare uma rajada de energia [K]" },
                { id: "special_i", texto: "Execute uma Técnica Especial [I]" },
                { id: "ultimate_hold_i", texto: "Carregue e lance uma Técnica Suprema [Segurar I]" }
            ]
        },
        {
            id: "transformacoes",
            titulo: "Transformações e Fusões",
            icone: "🔥",
            descricao: "Desperte formas superiores e libere todo o potencial do lutador.",
            objetivos: [
                { id: "transform_o", texto: "Ative uma Transformação ou Poder [O]" },
                { id: "transform_max_o", texto: "Alcance a Forma Máxima [Segurar O ou topo das formas]" }
            ]
        },
        {
            id: "esferas_itens",
            titulo: "Esferas do Dragão e Itens",
            icone: "🐉",
            descricao: "Recolha itens táticos e Esferas do Dragão espalhados pela arena.",
            objetivos: [
                { id: "collect_item_or_ball", texto: "Colete 1 Item ou Esfera do Dragão na arena" },
                { id: "collect_second", texto: "Colete um 2º Item ou Esfera na arena" }
            ]
        }
    ];

    const gameState = {
        time: 0,
        simFrame: 0,
        hitstop: 0,
        skyDarken: 0,
        arenaId: "tenkaichi",
        storySceneId: null,
        cinematic: {
            timer: 0,
            duration: 0,
            timeScale: 1.0,
            zoomBonus: 0,
            focusX: 0,
            focusY: 0,
            type: null
        },
        // Fluxo de telas e modos
        screen: "MENU",            // "MENU", "SELECAO", "LUTANDO"
        selectedMode: "P1_VS_CPU", // "P1_VS_CPU", "P1_VS_P2", "CPU_VS_CPU", "TREINO", "TORNEIO"
        onlineMode: null,          // null | "1v1_online" | "2v2_coop_online"
        onlineDisconnectNotice: null,
        paused: false,
        countdown: { active: false, timer: 0, maxTimer: 3.0, lastBeep: 0, goBannerTimer: 0 },
        koTimer: 0,
        koMenuReady: false,
        // Timer de luta e telemetria (v8.6)
        matchTimeLimit: 90,        // 0 = INFINITO; padrão 90s (2 barras)
        matchTimeRemaining: 90,
        matchTimerManual: false,
        hpBarsOverride: null,
        hpBars: CONFIG.hpBarsDefault,
        powerClash: null,          // { active, f1, f2, timer, score1, score2 }
        groundCraters: [],         // crateras temporárias v16.2a
        sessionScore: { p1: 0, p2: 0 },
        _sessionScoreRecorded: false,
        _profileRecorded: false,
        _matchBeamClashesWonP1: 0,
        _matchFusionsP1: 0,
        _matchWishesP1: 0,
        training: {
            active: false,
            categoryId: null,
            completed: {},
            flyDistance: 0,
            guardHoldTime: 0,
            collectCount: 0,
            dummyAutoTimer: 0
        },
        smartHints: {
            shown: {},
            activeHint: null,
            timer: 0,
            lowKiTime: 0,
            playerUsedSpecial: false,
            playerUsedGuard: false
        },
        matchTimeElapsed: 0,
        snapshotTimer: 0,
        winReason: null,           // "KO", "TIME_OVER" ou "SHENLONG_7_ESFERAS"
        dragonBallMode: false,
        dragonBallHpBars: 3,
        dbRuleEra: "PADRAO",
        dbEndMode: "DESEJOS",
        dbTeamBalls: { A: [], B: [] },
        dbContainers: [],
        dbWishState: createEmptyDbWishState(),
        dbNextContainerId: 1,
        dragonBalls: [],
        dragonBallSpawnTimer: 0,
        dragonBallSpawnQueue: [],
        shenlongSequence: {
            active: false,
            timer: 0,
            maxTimer: 4.4,
            dragonType: "SHENLONG",
            team: null,
            winnerKey: null,
            winnerX: 0,
            winnerY: 0
        },
        battleLog: [],
        hpSnapshots: [],
        // Disputa ativa de feixes (Beam Clash v8.5)
        beamClash: null,
        // Efeitos de combate v14.0
        timeFreezeOverlayTimer: 0,
        timeFreezePulse: null,
        bodyChangeBeam: null,
        transmuteBeam: null,
        gamepadStatus: {
            count: 0,
            p1Index: -1,
            p2Index: -1,
            p1Name: "",
            p2Name: ""
        },
        tournament: createEmptyTournamentState(),
        fusionState: createEmptyFusionState(),
        team2v2: {
            active: false,
            simultaneous: true,
            storyRelayAllowed: false,
            subMode: "P1_AI_VS_CPU",
            p1Team: [PERSONAGENS[0], PERSONAGENS[1]],
            p2Team: [PERSONAGENS[4], PERSONAGENS[5]],
            p1ActiveIdx: 0,
            p2ActiveIdx: 0,
            p1Fighters: [null, null],
            p2Fighters: [null, null],
            p1TagCooldown: 0,
            p2TagCooldown: 0,
            p1AssistCooldown: 0,
            p2AssistCooldown: 0,
            activeAssist: null
        },
        story: {
            active: false,
            sagaId: "saga_classico",
            episodeIndex: 0,
            completedEpisodes: {},
            completedDifficulties: {},
            storyDifficulty: "RECOMENDADO",
            activeEpisodeDifficulty: 2,
            chosenSide: "A",
            dialogueActive: false,
            dialogueIndex: 0,
            savedDbConfig: null,
            bossOozaruTriggered: false,
            bossTransformTriggered: false,
            bossStartBranchTriggered: false,
            buuAbsorbStage: 0
        },
        p1Config: {
            personagem: PERSONAGENS.find((c) => c.id === "goku_fim") || PERSONAGENS[0],
            racaId: "saiyajin",
            classeId: "guerreiro",
            aiDificuldade: 2
        },
        p2Config: {
            personagem: PERSONAGENS.find((c) => c.id === "super_buu") || PERSONAGENS[4],
            racaId: "majin",
            classeId: "guerreiro",
            aiDificuldade: 2
        },
        // Estado de confronto / placar
        gameMode: "TREINO",
        aiDificuldade: 2,
        simSpeed: 1,
        matchOver: false,
        matchResult: null,
        placar: { vitorias: 0, derrotas: 0 },
        viewport: { width: window.innerWidth, height: window.innerHeight, dpr: 1 },
        camera: {
            x: 0, y: 0, zoom: 1.0,
            shakeMag: 0, shakeTime: 0, shakeX: 0, shakeY: 0
        },
        fighters: [],
        player: null,
        enemy: null,
        enemyDummyDefend: false,
        projectiles: [],
        beams: [],
        craters: [],
        particles: [],
        shieldShards: [],
        speedLines: [],
        dustParticles: [],
        levitatingRocks: [],
        debris: [],
        afterimages: [],
        zanzokenClones: [],
        shockwaves: [],
        areaExplosions: [],
        slashArcs: [],
        floatingTexts: [],
        banners: [],
        dropMode: "NORMAL",
        arenaDrops: [],
        dropSpawnTimer: 0,
        comboHUD: { hits: 0, damage: 0, timer: 0, popScale: 1 },
        comboHUDP2: { hits: 0, damage: 0, timer: 0, popScale: 1 },
        scenery: { clouds: [], farMountains: [], midPillars: [], groundRocks: [] }
    };

    // ==========================================
    // 3. UTILITÁRIOS E TELEMETRIA (v8.6)
    // ==========================================
    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function normalizeAngle(angle) {
        while (angle > Math.PI) angle -= Math.PI * 2;
        while (angle < -Math.PI) angle += Math.PI * 2;
        return angle;
    }

    function drawRoundedRectPath(x, y, w, h, r) {
        const rad = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + w - rad, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
        ctx.lineTo(x + w, y + h - rad);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        ctx.lineTo(x + rad, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
    }

    function pointToSegmentDist(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenSq = dx * dx + dy * dy;
        if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
        const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
        return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function getPersonagemById(id) {
        const legacyMap = { goku: "goku_fim", vegeta: "vegeta_z" };
        const resolvedId = legacyMap[id] || id;
        return PERSONAGENS.find((p) => p.id === resolvedId) || PERSONAGENS[0];
    }

    function getHabilidade(id, fallbackId = "kamehameha") {
        if (id && HABILIDADES[id]) return HABILIDADES[id];
        return HABILIDADES[fallbackId] || HABILIDADES.kamehameha;
    }

    function getPesadoUConfig(fighter) {
        const defaults = {
            grabName: "Agarrão Aéreo",
            spinName: "Giratório Pesado",
            visualType: "meteor_dive",
            slamAngleBias: 1.0,
            rangedGrab: false,
            grabReachMult: 1.0,
            missRecoilMult: 1.0,
            postHitPushDist: 0,
            kiGainOnGrab: 0,
            kiDrainOnGrab: 0,
            applyCorruption: false,
            applyHakaiErosion: false,
            noSpinBody: false
        };
        if (!fighter) return { ...defaults };

        const legacyMap = { goku: "goku_fim", vegeta: "vegeta_z" };
        const rawCharId = (fighter.personagem && fighter.personagem.id)
            ? fighter.personagem.id
            : ((typeof fighter.personagem === "string" && fighter.personagem)
                ? fighter.personagem
                : (fighter.estiloVisual || fighter.id || null));
        const charId = rawCharId ? (legacyMap[rawCharId] || rawCharId) : null;
        const charObj = charId ? PERSONAGENS.find((p) => p.id === charId) : null;

        const raceId = (fighter.raca && fighter.raca.id)
            ? fighter.raca.id
            : ((typeof fighter.raca === "string" && fighter.raca)
                ? fighter.raca
                : (fighter.racaId || (charObj && charObj.racaId) || "saiyajin"));
        const raceEntry = (PESADOS_U.byRace && PESADOS_U.byRace[raceId])
            ? PESADOS_U.byRace[raceId]
            : PESADOS_U.byRace.saiyajin;
        const merged = { ...defaults, ...raceEntry };

        const formaNomeRaw = String(
            fighter.formaNome ||
            (fighter.forma && fighter.forma.nome) ||
            (fighter.transformacao && fighter.transformacao.nome) ||
            ""
        ).trim();
        const tfEntry = (charId && TRANSFORMACOES_E_RECURSOS && TRANSFORMACOES_E_RECURSOS[charId])
            ? TRANSFORMACOES_E_RECURSOS[charId]
            : null;
        const tfForma = (tfEntry && Array.isArray(tfEntry.formas) && typeof fighter.formaIndex === "number" && fighter.formaIndex >= 0)
            ? tfEntry.formas[fighter.formaIndex]
            : null;
        const tfFormaName = (tfForma && tfForma.nome) ? String(tfForma.nome) : "";

        const colossoRegex = /\boozaru\b|forma\s*gigante|lord\s*slug\s*gigante|\bcoloss[oa]?\b/i;
        const isColosso = Boolean(
            fighter.colosso === true ||
            fighter.silhueta === "oozaru" ||
            (fighter.forma && fighter.forma.colosso === true) ||
            colossoRegex.test(formaNomeRaw) ||
            (charId === "lord_slug" && (/gigante/i.test(formaNomeRaw) || fighter.silhueta === "gigante")) ||
            (tfForma && fighter.formaIndex > 0 && (
                tfForma.colosso === true ||
                tfForma.silhueta === "oozaru" ||
                colossoRegex.test(tfFormaName)
            ))
        );

        if (isColosso && PESADOS_U.overrides && PESADOS_U.overrides.colosso) {
            Object.assign(merged, PESADOS_U.overrides.colosso);
            return merged;
        }
        if (charId && PESADOS_U.overrides && PESADOS_U.overrides[charId]) {
            Object.assign(merged, PESADOS_U.overrides[charId]);
        }
        return merged;
    }

    function getCharacterProfile(fighter) {
        const charId = fighter && fighter.personagem ? fighter.personagem.id : null;
        const baseCfg = charId && PERFIL_PERSONAGEM[charId] ? PERFIL_PERSONAGEM[charId] : null;
        if (!baseCfg) return DEFAULT_PERFIL_PERSONAGEM;

        const formaNome = fighter.formaNome || "BASE";
        const formCfg = (baseCfg.formas && baseCfg.formas[formaNome]) ? baseCfg.formas[formaNome] : null;

        return {
            ...DEFAULT_PERFIL_PERSONAGEM,
            ...baseCfg,
            ...(formCfg || {}),
            iaPreferencia: {
                ...DEFAULT_PERFIL_PERSONAGEM.iaPreferencia,
                ...(baseCfg.iaPreferencia || {}),
                ...((formCfg && formCfg.iaPreferencia) || {})
            }
        };
    }

    const LEGACY_STORY_EPISODE_MIGRATION = {
        ep3_piccolo: "s1_ep5_piccolo",
        ep4_raditz: "s2_ep1_raditz",
        ep5_nappa: "s2_ep2_nappa",
        ep6_vegeta: "s2_ep3_vegeta"
    };

    function migrateLegacyStoryEpisodes(completedMap, difficultiesMap) {
        const cleanEp = { ...(completedMap || {}) };
        const cleanDiff = { ...(difficultiesMap || {}) };
        for (const [oldId, newId] of Object.entries(LEGACY_STORY_EPISODE_MIGRATION)) {
            if (cleanEp[oldId] && !cleanEp[newId]) {
                cleanEp[newId] = cleanEp[oldId];
            }
            if (cleanDiff[oldId] !== undefined && cleanDiff[newId] === undefined) {
                cleanDiff[newId] = cleanDiff[oldId];
            }
        }
        return { completedEpisodes: cleanEp, completedDifficulties: cleanDiff };
    }

    function getStorySaga(sagaId = "saga_classico") {
        const aliasMap = {
            saga_classico_saiyajin: "saga_classico",
            saga_namekusei: "saga_namekusei_freeza",
            saga_androides: "saga_androides_cell",
            saga_filmes_gt: "saga_filmes"
        };
        const normalizedId = aliasMap[sagaId] || sagaId;
        const found = STORY_SAGAS.find((s) => s.id === normalizedId);
        return found || STORY_SAGAS[0] || null;
    }

    function getStoryEpisode(sagaId, epIndex) {
        const saga = getStorySaga(sagaId);
        if (!saga || !Array.isArray(saga.episodios)) return null;
        const idx = Number(epIndex);
        if (!Number.isFinite(idx) || idx < 0 || idx >= saga.episodios.length) return null;
        const ep = saga.episodios[idx];
        if (!ep) return null;
        const isSideB = Boolean(
            gameState.story &&
            gameState.story.active &&
            gameState.story.sagaId === saga.id &&
            gameState.story.episodeIndex === idx &&
            gameState.story.chosenSide === "B" &&
            Array.isArray(ep.dialogosB)
        );
        const baseDialogos = isSideB ? ep.dialogosB : ep.dialogos;
        if (currentLanguage === "en") {
            const dlg = Array.isArray(baseDialogos)
                ? baseDialogos.map((d) => (d && d.textoEn ? { ...d, fala: d.textoEn } : d))
                : baseDialogos;
            return {
                ...ep,
                titulo: ep.tituloEn || ep.titulo,
                subtitulo: ep.subtituloEn || ep.subtitulo,
                descricao: ep.descricaoEn || ep.descricao,
                dialogos: dlg
            };
        }
        return isSideB ? { ...ep, dialogos: baseDialogos } : ep;
    }

    function isStoryEpisodeUnlocked(sagaId, epIndex) {
        const saga = getStorySaga(sagaId);
        if (saga && saga.alwaysUnlocked === true) return true;
        const idx = Number(epIndex);
        if (!Number.isFinite(idx) || idx <= 0) return true;
        const ep = getStoryEpisode(sagaId, idx);
        if (ep && ep.alwaysUnlocked === true) return true;
        const prevEp = getStoryEpisode(sagaId, idx - 1);
        if (!prevEp) return false;
        const completed = (gameState.story && gameState.story.completedEpisodes) || {};
        return Boolean(completed[prevEp.id]);
    }

    function normalizeStoryDifficulty(val) {
        if (val === 1 || val === "1") return "1";
        if (val === 2 || val === "2") return "2";
        if (val === 3 || val === "3") return "3";
        return "RECOMENDADO";
    }

    function sanitizeCompletedDifficulties(rawMap) {
        const clean = {};
        if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return clean;
        for (const key of Object.keys(rawMap)) {
            const num = Math.round(Number(rawMap[key]));
            if (Number.isFinite(num) && num >= 1 && num <= 3) {
                clean[key] = num;
            }
        }
        return clean;
    }

    function loadStorySave() {
        if (!gameState.story) {
            gameState.story = {
                active: false,
                sagaId: "saga_classico",
                episodeIndex: 0,
                completedEpisodes: {},
                completedDifficulties: {},
                storyDifficulty: "RECOMENDADO",
                activeEpisodeDifficulty: 2,
                chosenSide: "A",
                dialogueActive: false,
                dialogueIndex: 0,
                savedDbConfig: null,
                bossOozaruTriggered: false,
                bossTransformTriggered: false,
                bossStartBranchTriggered: false,
                buuAbsorbStage: 0
            };
        }
        if (!gameState.story.completedDifficulties || typeof gameState.story.completedDifficulties !== "object") {
            gameState.story.completedDifficulties = {};
        }
        gameState.story.storyDifficulty = normalizeStoryDifficulty(gameState.story.storyDifficulty);
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                const raw = window.localStorage.getItem(STORY_SAVE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === "object" && parsed.completedEpisodes && typeof parsed.completedEpisodes === "object" && !Array.isArray(parsed.completedEpisodes)) {
                        const cleanMap = {};
                        for (const key of Object.keys(parsed.completedEpisodes)) {
                            if (parsed.completedEpisodes[key]) {
                                cleanMap[key] = parsed.completedEpisodes[key];
                            }
                        }
                        const rawDiffs = (parsed.completedDifficulties && typeof parsed.completedDifficulties === "object" && !Array.isArray(parsed.completedDifficulties))
                            ? sanitizeCompletedDifficulties(parsed.completedDifficulties)
                            : {};
                        const migrated = migrateLegacyStoryEpisodes(cleanMap, rawDiffs);
                        gameState.story.completedEpisodes = migrated.completedEpisodes;
                        gameState.story.completedDifficulties = migrated.completedDifficulties;
                    }
                    if (parsed && typeof parsed === "object") {
                        if (parsed.storyDifficulty !== undefined) {
                            gameState.story.storyDifficulty = normalizeStoryDifficulty(parsed.storyDifficulty);
                        }
                    }
                }
            }
        } catch (err) {
            // Ignora erro de localStorage (ex: file:// restrito)
        }
        return gameState.story.completedEpisodes;
    }

    function saveStoryProgress() {
        const completed = (gameState.story && gameState.story.completedEpisodes) ? gameState.story.completedEpisodes : {};
        const completedDiffs = (gameState.story && gameState.story.completedDifficulties)
            ? sanitizeCompletedDifficulties(gameState.story.completedDifficulties)
            : {};
        const storyDiff = normalizeStoryDifficulty(gameState.story ? gameState.story.storyDifficulty : "RECOMENDADO");
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                const payload = {
                    version: 1,
                    updatedAt: new Date().toISOString(),
                    storyDifficulty: storyDiff,
                    completedEpisodes: completed,
                    completedDifficulties: completedDiffs
                };
                window.localStorage.setItem(STORY_SAVE_KEY, JSON.stringify(payload));
            }
            return true;
        } catch (err) {
            return false;
        }
    }

    function exportStorySaveJSON() {
        const completed = (gameState.story && gameState.story.completedEpisodes) ? gameState.story.completedEpisodes : {};
        const completedDiffs = (gameState.story && gameState.story.completedDifficulties)
            ? sanitizeCompletedDifficulties(gameState.story.completedDifficulties)
            : {};
        const storyDiff = normalizeStoryDifficulty(gameState.story ? gameState.story.storyDifficulty : "RECOMENDADO");
        return JSON.stringify({
            version: 1,
            versao: CONFIG.VERSAO,
            exportedAt: new Date().toISOString(),
            storyDifficulty: storyDiff,
            completedEpisodes: completed,
            completedDifficulties: completedDiffs
        }, null, 2);
    }

    function importStorySaveJSON(jsonStr) {
        try {
            if (typeof jsonStr !== "string" || !jsonStr.trim()) {
                return { ok: false, error: "JSON vazio." };
            }
            const parsed = JSON.parse(jsonStr);
            if (!parsed || typeof parsed !== "object" || !parsed.completedEpisodes || typeof parsed.completedEpisodes !== "object" || Array.isArray(parsed.completedEpisodes)) {
                return { ok: false, error: "Estrutura de save inválida." };
            }
            const cleanMap = {};
            for (const key of Object.keys(parsed.completedEpisodes)) {
                if (parsed.completedEpisodes[key]) {
                    cleanMap[key] = parsed.completedEpisodes[key];
                }
            }
            const migrated = migrateLegacyStoryEpisodes(cleanMap, sanitizeCompletedDifficulties(parsed.completedDifficulties));
            gameState.story.completedEpisodes = migrated.completedEpisodes;
            gameState.story.completedDifficulties = migrated.completedDifficulties;
            if (parsed.storyDifficulty !== undefined) {
                gameState.story.storyDifficulty = normalizeStoryDifficulty(parsed.storyDifficulty);
            }
            saveStoryProgress();
            return { ok: true, count: Object.keys(cleanMap).length };
        } catch (err) {
            return { ok: false, error: "Arquivo JSON inválido." };
        }
    }

    function resetStorySave() {
        if (gameState.story) {
            gameState.story.completedEpisodes = {};
            gameState.story.completedDifficulties = {};
            gameState.story.storyDifficulty = "RECOMENDADO";
        }
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                window.localStorage.removeItem(STORY_SAVE_KEY);
            }
        } catch (err) {
            // Ignora erro de localStorage
        }
        return true;
    }

    function createEmptyStats() {
        return {
            danoTotal: 0,
            danoRecebido: 0,
            danoPorFonte: {
                j: 0,
                k: 0,
                u: 0,
                i: 0,
                queda: 0,
                bonusTatico: 0
            },
            golpesTentados: 0,
            golpesAcertados: 0,
            golpesBloqueados: 0,
            golpesErrados: 0,
            danoAbsorvidoGuarda: 0,
            bloqueios: 0,
            parries: 0,
            deflects: 0,
            comboBreakers: 0,
            quebrasGuardaSofridas: 0,
            esquivasPerfeitas: 0,
            recuperacoesAereas: 0,
            maiorCombo: 0,
            usosO: 0,
            itensColetados: 0,
            esferasColetadas: 0,
            esferasRoubadas: 0,
            esferasFinais: 0
        };
    }

    function logBattleEvent(ator, alvo, acao, resultado, danoHp = 0, danoGuarda = 0, tags = []) {
        if (!Array.isArray(gameState.battleLog)) {
            gameState.battleLog = [];
        }
        if (gameState.battleLog.length >= MAX_BATTLE_LOG_EVENTS) {
            return null;
        }

        const p = gameState.player;
        const e = gameState.enemy;
        const hpA = p ? Math.round(p.hp) : 0;
        const hpB = e ? Math.round(e.hp) : 0;

        const entry = {
            t: Number((gameState.matchTimeElapsed || 0).toFixed(1)),
            ator,
            alvo,
            acao,
            resultado,
            danoHp: Number(danoHp || 0),
            danoGuarda: Number(danoGuarda || 0),
            tags: Array.isArray(tags) ? tags.slice() : (tags ? [tags] : []),
            hpA,
            hpB
        };

        gameState.battleLog.push(entry);
        return entry;
    }

    function recordHpSnapshot() {
        if (!Array.isArray(gameState.hpSnapshots)) {
            gameState.hpSnapshots = [];
        }

        const p = gameState.player;
        const e = gameState.enemy;

        const hpA = p ? Math.round(p.hp) : 0;
        const hpAPct = (p && p.hpMax > 0) ? Math.round((p.hp / p.hpMax) * 100) : 0;
        const hpB = e ? Math.round(e.hp) : 0;
        const hpBPct = (e && e.hpMax > 0) ? Math.round((e.hp / e.hpMax) * 100) : 0;
        const kiA = p ? Math.round(p.ki) : 0;
        const kiB = e ? Math.round(e.ki) : 0;

        const snap = {
            t: Math.round(gameState.matchTimeElapsed || 0),
            hpA,
            hpAPct,
            hpB,
            hpBPct,
            kiA,
            kiB
        };

        gameState.hpSnapshots.push(snap);
        return snap;
    }

    function calcPrecisaoPct(stats) {
        if (!stats || !(stats.golpesTentados > 0)) return 0;
        return Math.round(((stats.golpesAcertados + stats.golpesBloqueados) / stats.golpesTentados) * 100);
    }

    function resolveMatchWinner(p1, p2) {
        if (gameState.matchResult) return String(gameState.matchResult);
        if (p1 && p2) {
            if (p2.knockedOut && !p1.knockedOut) return "P1";
            if (p1.knockedOut && !p2.knockedOut) return "P2";
            if (p1.hp > p2.hp) return "P1";
            if (p2.hp > p1.hp) return "P2";
            return "EMPATE";
        }
        return "N/A";
    }

    function escapeCSVField(value) {
        const str = value === null || value === undefined ? "" : String(value);
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    }

    function exportMatchCSV(includeHeader = false) {
        const headers = [
            "Data", "Modo", "Dificuldade",
            "P1_Nome", "P1_Raca", "P1_Classe",
            "P2_Nome", "P2_Raca", "P2_Classe",
            "Vencedor", "Motivo", "Duracao_s",
            "P1_DanoTotal", "P1_J", "P1_K", "P1_U", "P1_I", "P1_Queda", "P1_Tatico",
            "P1_PrecisaoPct", "P1_Absorvido", "P1_Parries", "P1_Deflects",
            "P1_Quebras", "P1_Esquivas", "P1_RecAerea", "P1_MaxCombo", "P1_FormaFinal", "P1_UsosO", "P1_ItensColetados",
            "P1_EsferasFinais", "P1_EsferasRoubadas",
            "P2_DanoTotal", "P2_J", "P2_K", "P2_U", "P2_I", "P2_Queda", "P2_Tatico",
            "P2_PrecisaoPct", "P2_Absorvido", "P2_Parries", "P2_Deflects",
            "P2_Quebras", "P2_Esquivas", "P2_RecAerea", "P2_MaxCombo", "P2_FormaFinal", "P2_UsosO", "P2_ItensColetados",
            "P2_EsferasFinais", "P2_EsferasRoubadas"
        ];

        const p1 = gameState.player;
        const p2 = gameState.enemy;
        const s1 = (p1 && p1.stats) ? p1.stats : createEmptyStats();
        const s2 = (p2 && p2.stats) ? p2.stats : createEmptyStats();
        const f1 = s1.danoPorFonte || {};
        const f2 = s2.danoPorFonte || {};
        const p1BallsFinal = (p1 && Array.isArray(p1.dragonBallsHeld)) ? p1.dragonBallsHeld.length : (s1.esferasFinais || 0);
        const p2BallsFinal = (p2 && Array.isArray(p2.dragonBallsHeld)) ? p2.dragonBallsHeld.length : (s2.esferasFinais || 0);

        const modo = (gameState.story && gameState.story.active)
            ? "HISTORIA"
            : (gameState.selectedMode || gameState.gameMode || "");
        const dificuldade = modo === "CPU_VS_CPU"
            ? `${gameState.p1Config.aiDificuldade}x${gameState.p2Config.aiDificuldade}`
            : gameState.aiDificuldade;

        const row = [
            new Date().toISOString(),
            modo,
            dificuldade,
            p1 ? p1.nome : "",
            (p1 && p1.raca) ? (p1.raca.tag || p1.raca.id || "") : "",
            (p1 && p1.classe) ? (p1.classe.nome || p1.classe.id || "") : "",
            p2 ? p2.nome : "",
            (p2 && p2.raca) ? (p2.raca.tag || p2.raca.id || "") : "",
            (p2 && p2.classe) ? (p2.classe.nome || p2.classe.id || "") : "",
            resolveMatchWinner(p1, p2),
            gameState.winReason || "",
            Number((gameState.matchTimeElapsed || 0).toFixed(1)),
            Math.round(s1.danoTotal || 0),
            Math.round(f1.j || 0),
            Math.round(f1.k || 0),
            Math.round(f1.u || 0),
            Math.round(f1.i || 0),
            Math.round(f1.queda || 0),
            Math.round(f1.bonusTatico || 0),
            calcPrecisaoPct(s1),
            Math.round(s1.danoAbsorvidoGuarda || 0),
            s1.parries || 0,
            s1.deflects || 0,
            s1.quebrasGuardaSofridas || 0,
            s1.esquivasPerfeitas || 0,
            s1.recuperacoesAereas || 0,
            s1.maiorCombo || 0,
            (p1 && p1.formaNome) ? p1.formaNome : "BASE",
            s1.usosO || 0,
            s1.itensColetados || 0,
            p1BallsFinal,
            s1.esferasRoubadas || 0,
            Math.round(s2.danoTotal || 0),
            Math.round(f2.j || 0),
            Math.round(f2.k || 0),
            Math.round(f2.u || 0),
            Math.round(f2.i || 0),
            Math.round(f2.queda || 0),
            Math.round(f2.bonusTatico || 0),
            calcPrecisaoPct(s2),
            Math.round(s2.danoAbsorvidoGuarda || 0),
            s2.parries || 0,
            s2.deflects || 0,
            s2.quebrasGuardaSofridas || 0,
            s2.esquivasPerfeitas || 0,
            s2.recuperacoesAereas || 0,
            s2.maiorCombo || 0,
            (p2 && p2.formaNome) ? p2.formaNome : "BASE",
            s2.usosO || 0,
            s2.itensColetados || 0,
            p2BallsFinal,
            s2.esferasRoubadas || 0
        ];

        const dataLine = row.map(escapeCSVField).join(",");
        return includeHeader ? `${headers.join(",")}\n${dataLine}` : dataLine;
    }

    function exportMatchJSON() {
        const p1 = gameState.player;
        const p2 = gameState.enemy;
        const modo = (gameState.story && gameState.story.active)
            ? "HISTORIA"
            : (gameState.selectedMode || gameState.gameMode || "");
        const dificuldade = modo === "CPU_VS_CPU"
            ? `${gameState.p1Config.aiDificuldade}x${gameState.p2Config.aiDificuldade}`
            : gameState.aiDificuldade;

        const buildFighterSummary = (fighter) => {
            if (!fighter) {
                const emptyStats = createEmptyStats();
                return {
                    nome: "",
                    raca: "",
                    classe: "",
                    formaFinal: "BASE",
                    hpFinal: 0,
                    hpMax: 0,
                    esferasFinais: 0,
                    esferasRoubadas: 0,
                    stats: emptyStats
                };
            }
            const fStats = fighter.stats || createEmptyStats();
            const fBalls = Array.isArray(fighter.dragonBallsHeld) ? fighter.dragonBallsHeld.length : (fStats.esferasFinais || 0);
            fStats.esferasFinais = fBalls;
            return {
                nome: fighter.nome || "",
                raca: fighter.raca ? (fighter.raca.tag || fighter.raca.id || "") : "",
                classe: fighter.classe ? (fighter.classe.nome || fighter.classe.id || "") : "",
                formaFinal: fighter.formaNome || "BASE",
                hpFinal: Math.round(fighter.hp || 0),
                hpMax: Math.round(fighter.hpMax || 0),
                esferasFinais: fBalls,
                esferasRoubadas: fStats.esferasRoubadas || 0,
                stats: fStats
            };
        };

        const payload = {
            versao: CONFIG.VERSAO,
            dataISO: new Date().toISOString(),
            modo,
            dragonBallMode: Boolean(gameState.dragonBallMode),
            dragonBallHpBars: gameState.dragonBallMode ? (gameState.dragonBallHpBars || 3) : 1,
            dbRuleEra: gameState.dbRuleEra || "PADRAO",
            dbEndMode: gameState.dbEndMode || "DESEJOS",
            dbTeamBalls: gameState.dbTeamBalls
                ? {
                    A: Array.isArray(gameState.dbTeamBalls.A) ? gameState.dbTeamBalls.A.slice() : [],
                    B: Array.isArray(gameState.dbTeamBalls.B) ? gameState.dbTeamBalls.B.slice() : []
                }
                : { A: [], B: [] },
            dificuldade,
            vencedor: resolveMatchWinner(p1, p2),
            motivo: gameState.winReason || null,
            duracaoSegundos: Number((gameState.matchTimeElapsed || 0).toFixed(1)),
            p1: buildFighterSummary(p1),
            p2: buildFighterSummary(p2),
            hpSnapshots: Array.isArray(gameState.hpSnapshots) ? gameState.hpSnapshots : [],
            battleLog: Array.isArray(gameState.battleLog) ? gameState.battleLog : []
        };

        return JSON.stringify(payload, null, 2);
    }

    function serializeFighterSnapshot(f) {
        if (!f) return null;
        return {
            personagemId: f.personagem ? f.personagem.id : null,
            racaId: f.raca ? f.raca.id : null,
            classeId: f.classe ? f.classe.id : null,
            nome: f.nome || "",
            formaIndex: f.formaIndex || 0,
            formaNome: f.formaNome || "BASE",
            x: Math.round((f.x || 0) * 100) / 100,
            y: Math.round((f.y || 0) * 100) / 100,
            vx: Math.round((f.vx || 0) * 100) / 100,
            vy: Math.round((f.vy || 0) * 100) / 100,
            facing: f.facing || 1,
            hp: Math.round((f.hp || 0) * 100) / 100,
            hpMax: f.hpMax || 100,
            hpBarSize: f.hpBarSize || f.hpMax || 100,
            hpBarsCount: f.hpBarsCount || 1,
            dragonBallsHeld: Array.isArray(f.dragonBallsHeld) ? f.dragonBallsHeld.slice() : [],
            ki: Math.round((f.ki || 0) * 100) / 100,
            kiMax: f.kiMax || 100,
            defesa: Math.round((f.defesa || 0) * 100) / 100,
            defesaMax: f.defesaMax || 100,
            defesaExausta: Boolean(f.defesaExausta),
            estado: f.estado,
            knockedOut: Boolean(f.knockedOut),
            comboPasso: f.comboPasso || 0,
            cooldownU: Number((f.cooldownU || 0).toFixed(3)),
            cooldownI: Number((f.cooldownI || 0).toFixed(3)),
            cooldownO: Number((f.cooldownO || 0).toFixed(3)),
            teleportCooldown: Number((f.teleportCooldown || 0).toFixed(3)),
            parryTimer: Number((f.parryTimer || 0).toFixed(3)),
            parryCooldown: Number((f.parryCooldown || 0).toFixed(3)),
            invulnTimer: Number((f.invulnTimer || 0).toFixed(3)),
            barreiraTimer: Number((f.barreiraTimer || 0).toFixed(3)),
            recursoOBuffTimer: Number((f.recursoOBuffTimer || 0).toFixed(3)),
            postTeleportTimer: Number((f.postTeleportTimer || 0).toFixed(3)),
            corrupcaoTimer: Number((f.corrupcaoTimer || 0).toFixed(3)),
            petrificadoTimer: Number((f.petrificadoTimer || 0).toFixed(3)),
            cegadoTimer: Number((f.cegadoTimer || 0).toFixed(3)),
            focoTerceiroOlhoTimer: Number((f.focoTerceiroOlhoTimer || 0).toFixed(3)),
            janembaBlocosBuffTimer: Number((f.janembaBlocosBuffTimer || 0).toFixed(3)),
            erosaoHakaiTimer: Number((f.erosaoHakaiTimer || 0).toFixed(3)),
            corpoImortalTimer: Number((f.corpoImortalTimer || 0).toFixed(3)),
            instintoDestruidorTimer: Number((f.instintoDestruidorTimer || 0).toFixed(3)),
            autoDodgeCooldown: Number((f.autoDodgeCooldown || 0).toFixed(3)),
            lentidaoTemporalTimer: Number((f.lentidaoTemporalTimer || 0).toFixed(3)),
            barreiraCelestial: Boolean(f.barreiraCelestial),
            sonicBarrierTimer: Number((f.sonicBarrierTimer || 0).toFixed(3)),
            auraAnulaProjK: Boolean(f.auraAnulaProjK),
            sobrevivenciaImperialUsada: Boolean(f.sobrevivenciaImperialUsada)
        };
    }

    function serializeMatchState() {
        const p1 = gameState.player;
        const p2 = gameState.enemy;
        const resolveOwnerId = (owner) => (owner === p1 ? 1 : (owner === p2 ? 2 : 0));

        return {
            versao: CONFIG.VERSAO,
            frame: gameState.simFrame || 0,
            time: Number((gameState.time || 0).toFixed(4)),
            selectedMode: gameState.selectedMode,
            arenaId: gameState.arenaId,
            matchTimeLimit: gameState.matchTimeLimit,
            matchTimeElapsed: Number((gameState.matchTimeElapsed || 0).toFixed(3)),
            matchTimeRemaining: Number((gameState.matchTimeRemaining || 0).toFixed(3)),
            matchOver: Boolean(gameState.matchOver),
            matchResult: gameState.matchResult || null,
            winReason: gameState.winReason || null,
            p1: serializeFighterSnapshot(p1),
            p2: serializeFighterSnapshot(p2),
            projectiles: (gameState.projectiles || []).map((pr) => ({
                tipo: pr.tipo,
                ownerId: resolveOwnerId(pr.owner),
                x: Math.round((pr.x || 0) * 10) / 10,
                y: Math.round((pr.y || 0) * 10) / 10,
                vx: Math.round((pr.vx || 0) * 10) / 10,
                vy: Math.round((pr.vy || 0) * 10) / 10,
                radius: pr.radius,
                damage: pr.damage,
                rebatido: Boolean(pr.rebatido),
                lockPerdido: Boolean(pr.lockPerdido),
                life: Number((pr.life || 0).toFixed(3))
            })),
            beams: (gameState.beams || []).map((bm) => ({
                tipo: bm.tipo,
                ownerId: resolveOwnerId(bm.owner),
                x: Math.round((bm.x || 0) * 10) / 10,
                y: Math.round((bm.y || 0) * 10) / 10,
                angle: Number((bm.angle || 0).toFixed(4)),
                currentLength: Math.round(bm.currentLength || 0),
                halfWidth: bm.halfWidth,
                life: Number((bm.life || 0).toFixed(3))
            })),
            beamClash: gameState.beamClash ? {
                progress: Number((gameState.beamClash.progress || 50).toFixed(2)),
                timeLeft: Number((gameState.beamClash.timeLeft || 0).toFixed(3)),
                clashX: Math.round(gameState.beamClash.clashX || 0),
                clashY: Math.round(gameState.beamClash.clashY || 0)
            } : null
        };
    }

    // ==========================================
    // 4. FÁBRICAS E REINÍCIO DE PARTIDA
    // ==========================================
    function getMatchHpBars() {
        if (typeof gameState.hpBarsOverride === "number") {
            return clamp(Math.round(gameState.hpBarsOverride), 1, 5);
        }
        if (gameState.dragonBallMode) {
            return clamp(Number(gameState.dragonBallHpBars || (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.defaultHpBars) || 3), 3, 5);
        }
        return clamp(Math.round(Number(gameState.hpBars || CONFIG.hpBarsDefault || 2)), 1, 5);
    }

    function resetSessionScore() {
        if (!gameState.sessionScore) {
            gameState.sessionScore = { p1: 0, p2: 0 };
        } else {
            gameState.sessionScore.p1 = 0;
            gameState.sessionScore.p2 = 0;
        }
        return gameState.sessionScore;
    }

    function computeMatchTimerForBars(bars) {
        const b = clamp(Math.round(Number(bars) || 1), 1, 5);
        return 60 + (b - 1) * 30;
    }

    function createFighter(raca, x, y, facing, initialKiRatio = 1.0, classe = CLASSES.guerreiro, personagem = null, teamOpts = null) {
        const racaVisual = personagem
            ? {
                ...raca,
                corTraje: personagem.corPrimaria || raca.corTraje,
                corDetalhe: personagem.corSecundaria || raca.corDetalhe,
                corCabelo: personagem.corCabelo || raca.corCabelo,
                corPele: personagem.corPele || raca.corPele
            }
            : raca;

        const especialId = (personagem && personagem.especialId && HABILIDADES[personagem.especialId])
            ? personagem.especialId
            : "kamehameha";
        const ultimateId = (personagem && personagem.ultimateId && HABILIDADES[personagem.ultimateId])
            ? personagem.ultimateId
            : "genki_dama";

        const hpBarSize = Math.max(1, Math.round(racaVisual.vidaMax * classe.hp));
        const dbBarsCfg = clamp(Number(gameState.dragonBallHpBars || (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.defaultHpBars) || 3), 3, 5);
        const hpBarsCount = gameState.dragonBallMode ? dbBarsCfg : getMatchHpBars();
        const hpMax = hpBarSize * hpBarsCount;
        const defesaMax = Math.round(racaVisual.defesaMax * classe.def);
        const baseScale = (personagem && personagem.escalaBase) ? personagem.escalaBase : 1.0;

        const defaultTeam = facing < 0 ? "B" : "A";
        const team = (teamOpts && (teamOpts.team === "A" || teamOpts.team === "B")) ? teamOpts.team : defaultTeam;
        const slotId = (teamOpts && teamOpts.slotId) ? teamOpts.slotId : (team === "B" ? "B1" : "A1");
        const targetId = (teamOpts && teamOpts.targetId !== undefined) ? teamOpts.targetId : null;
        const isHuman = Boolean(teamOpts && teamOpts.isHuman);
        const humanSlot = (teamOpts && typeof teamOpts.humanSlot === "number") ? teamOpts.humanSlot : 0;

        return {
            team,
            slotId,
            targetId,
            isHuman,
            humanSlot,
            lastAttackerSlotId: null,
            lastAttackerTimer: 0,
            pursuitWindowTimer: 0,
            pursuitTargetId: null,
            vanishWarWindowTimer: 0,
            vanishWarCount: 0,
            raca: racaVisual,
            classe,
            personagem: personagem || null,
            especialId,
            ultimateId,
            nome: personagem ? personagem.nome.toUpperCase() : racaVisual.nomeExibicao,
            stats: createEmptyStats(),
            x, y,
            vx: 0, vy: 0,
            facing,
            tilt: 0,
            spinAngle: 0,
            floatPhase: facing > 0 ? 0 : Math.PI * 0.7,
            floatOffsetY: 0,
            speed: 0,
            radius: Math.round(34 * baseScale),
            estado: ESTADOS.LIVRE,
            knockedOut: false,
            // Vida e Ki em pontos fixos (escalados pela Classe e Barras de Esferas)
            hpBarSize,
            hpBarsCount,
            hp: hpMax,
            hpTrail: hpMax,
            hpMax,
            maxHp: hpMax,
            dragonBallsHeld: [],
            dbStealLockTimer: 0,
            dbPowerWishTimer: 0,
            dbGtCorruptBuffTimer: 0,
            ki: Math.round(racaVisual.kiMax * initialKiRatio),
            kiMax: racaVisual.kiMax,
            kiErrorFlash: 0,
            // Defesa em pontos fixos + Parry Perfeito (150ms, CD 2.0s)
            defesa: defesaMax,
            defesaMax,
            defesaDelayTimer: 0,
            defesaExausta: false,
            defesaErrorFlash: 0,
            defesaAvisoCooldown: 0,
            guardHoldTime: 0,
            aiGuardDuration: 0,
            aiGuardCooldown: 0,
            parryTimer: 0,
            parryCooldown: 0,
            parrySuccessFlash: 0,
            // Cooldowns [U], [I] e [O]
            cooldownU: 0,
            cooldownUFlash: 0,
            cooldownI: 0,
            cooldownIMax: HABILIDADES[especialId].cooldown,
            cooldownIFlash: 0,
            // Transformações e Recursos Canônicos [O] (v9.0a)
            formaIndex: 0,
            formaNome: "BASE",
            escalaVisual: (personagem && personagem.escalaVisual) ? personagem.escalaVisual : baseScale,
            escalaFisica: baseScale,
            colosso: Boolean(personagem && personagem.colosso),
            baseColosso: Boolean(personagem && personagem.colosso),
            silhueta: (personagem && personagem.silhueta) ? personagem.silhueta : "padrao",
            baseSilhueta: (personagem && personagem.silhueta) ? personagem.silhueta : "padrao",
            estiloVisual: personagem ? personagem.id : racaVisual.id,
            propulsaoAerea: (personagem && personagem.propulsaoAerea) ? personagem.propulsaoAerea : null,
            basePropulsaoAerea: (personagem && personagem.propulsaoAerea) ? personagem.propulsaoAerea : null,
            modificadores: [],
            kiDrainPerSec: 0,
            hpDrainPerSec: 0,
            cooldownO: 0,
            cooldownOMax: 3.0,
            cooldownOFlash: 0,
            oMenuOpen: false,
            oHoldTime: 0,
            isFusedInMatch: false,
            fusionMethod: null,
            fusionSequenceLock: false,
            fusionMenuOpen: false,
            fusionMenuOptions: [],
            fusionMenuTimer: 0,
            artificialMoonTimer: 0,
            especialIdOverride: null,
            ultimateIdOverride: null,
            pontoFracoCortanteCostas: false,
            recursoOBuffTimer: 0,
            recursoODebuffTimer: 0,
            sementeBolsoUsos: 0,
            metalRepairUsos: 0,
            telecineseImmuneTimer: 0,
            disparoDuploTimer: 0,
            confusaoMiraTimer: 0,
            contraAtaqueBonusTimer: 0,
            contraAtaqueBonusMult: 1.0,
            recursoOEnergiaMult: 1.0,
            recursoODanoRecebidoMult: 1.0,
            laminaOcultaU: false,
            barreiraTimer: 0,
            barreiraCelestial: false,
            sonicBarrierTimer: 0,
            esquivaInstintivaForma: false,
            autoDodgeKiCost: 8,
            autoDodgeCooldownDuration: 1.8,
            autoDodgeCooldown: 0,
            lentidaoTemporalTimer: 0,
            formaKnockbackRecebidoMult: 1.0,
            formaDanoRecebidoMult: 1.0,
            temRaiosAura: false,
            auraKaioken: false,
            marcaMajin: Boolean(personagem && personagem.marcaMajin),
            baseMarcaMajin: Boolean(personagem && personagem.marcaMajin),
            cabeloLongo: Boolean(personagem && personagem.cabeloLongo),
            baseCabeloLongo: Boolean(personagem && personagem.cabeloLongo),
            visualCapaBranca: false,
            visualColeteFusao: false,
            visualGiGohan: false,
            antenaLonga: false,
            baseClasse: classe,
            baseCorCabelo: racaVisual.corCabelo,
            baseCorAura: racaVisual.corAura,
            baseCorPele: racaVisual.corPele,
            baseTipoK: racaVisual.tipoK || "padrao",
            formaRegenHpPorSeg: 0,
            formaDefBonusApplied: 0,
            negativeEnergyTimer: 0,
            dbDragonNegBuffTimer: 0,
            iceSlowTimer: 0,
            energyAbsorbDmgBuffDur: 0,
            energyAbsorbDmgBuffMult: 1.0,
            energyAbsorbDmgBuffTimer: 0,
            energyAbsorbDmgBuffValue: 1.0,
            formaDanoMult: 1.0,
            formaDanoFisicoMult: 1.0,
            formaVelMult: 1.0,
            formaVelComboMult: 1.0,
            formaTeleporteCustoMult: 1.0,
            formaKiRegenMult: 1.0,
            formaGuardaMult: 1.0,
            formaAlcanceMult: 1.0,
            regenDelayOverride: null,
            recursoODanoMult: 1.0,
            recursoOFisicoMult: 1.0,
            recursoOGuardaMult: 1.0,
            recursoOVelMult: 1.0,
            recursoOKnockbackRecebidoMult: 1.0,
            recursoOAlcanceMult: 1.0,
            recursoOVelComboMult: 1.0,
            recursoODebuffVelMult: 1.0,
            recursoOPendingDebuff: null,
            recursoOKiCargaMult: 1.0,
            recursoOKiCostMult: 1.0,
            energyAbsorbTimer: 0,
            energyAbsorbKiGain: 18,
            energyAbsorbHpGain: 8,
            bodyChangeUsed: false,
            timeFreezeImmuneTimer: 0,
            timeFreezeVisualTimer: 0,
            mutanteTpStrikeTimer: 0,
            activeBeamCooldown: 0,
            // Buffs de Drops de Arena (v10.1a)
            dropShieldHp: 0,
            dropShieldMax: 25,
            dropShieldTimer: 0,
            dropGenkiTimer: 0,
            dropFrutaTimer: 0,
            dropKatchinTimer: 0,
            dropAguaTimer: 0,
            // Passivas Canonicas, Situacionais e Pico de Ascensao (v10.0b)
            zenkaiTier: 0,
            tempoSemDano: 0,
            regenMajinUsado: 0,
            majinRegenAtiva: false,
            regenNamekUsado: false,
            sobrevivenciaImperialUsada: false,
            duelistaTpStrikeTimer: 0,
            taticoParryBuffTimer: 0,
            picoAscensaoTimer: 0,
            picoAscensaoDanoMult: 1.0,
            corrupcaoTimer: 0,
            corrupcaoRegenMult: 1.0,
            petrificadoTimer: 0,
            cegadoTimer: 0,
            focoTerceiroOlhoTimer: 0,
            janembaBlocosBuffTimer: 0,
            janembaBlocosDanoMult: 1.15,
            erosaoHakaiTimer: 0,
            corpoImortalTimer: 0,
            instintoDestruidorTimer: 0,
            auraAnulaProjK: false,
            serenidadeCuraUsada: false,
            heavyComboCancel: false,
            beamComboCancel: false,
            salvoComboCancel: false,
            superArmorTextCooldown: 0,
            // Timers gerais, táticos e de queda (v8.5)
            invulnTimer: 0,
            teleportCooldown: 0,
            teleportVisualTimer: 0,
            aiTeleportCooldown: 0,
            pullImmuneTimer: 0,
            postTeleportTimer: 0,
            fallStartY: 0,
            fallTimer: 0,
            fallAttackerIsJuggernaut: false,
            canAirRecover: false,
            hitFlashTimer: 0,
            hitstunTimer: 0,
            knockbackTimer: 0,
            stunTimer: 0,
            comboHitsTaken: 0,
            comboBreakerCd: 0,
            grabStartupTimer: 0,
            grabStartupTarget: null,
            kiFlashTimer: 0,
            kiFlashColor: "#38bdf8",
            lastKiThreshold: 0,
            dashTrailTimer: 0,
            kiBlastCooldown: 0,
            // Combo J
            comboPasso: 0,
            attackTimer: 0,
            attackElapsed: 0,
            attackHitDone: false,
            comboWindowTimer: 0,
            jBufferTimer: 0,
            attackDirX: facing,
            attackDirY: 0,
            // Tecla K Elástico (Majin)
            elasticArm: null,
            // Tecla U (Agarrão + Giratório)
            heavyChargeTime: 0,
            heavyMaxAnnounced: false,
            heavyChargeRatio: 0,
            heavyAttackTimer: 0,
            heavyAttackHitDone: false,
            heavyDirX: facing,
            heavyDirY: 0,
            grabPhase: 0,
            grabTimer: 0,
            grabRecoilTimer: 0,
            grabAngle: 0,
            grabTarget: null,
            slamOwner: null,
            isSlamFalling: false,
            // Tecla I (Feixe Especial / Perfurante / Rajada + Ultimate)
            iChargeTime: 0,
            iChargeRatio: 0,
            iMaxAnnounced: false,
            beamPrepTimer: 0,
            beamFireTimer: 0,
            beamAngle: facing > 0 ? 0 : Math.PI,
            genkiThrowTimer: 0,
            aiGenkiTimer: 0,
            salvoRemaining: 0,
            salvoTimer: 0,
            salvoInterval: 0.085,
            salvoSkill: null,
            salvoTarget: null,
            salvoDirX: facing,
            salvoDirY: 0,
            // Alma & Autenticidade Racial (v10.0d)
            humorCombate: "NEUTRO",
            humorTimer: 0,
            squashTimer: 0,
            zanzokenCloneId: null,
            namekGrabArmTimer: 0,
            namekGrabStartX: 0,
            namekGrabStartY: 0,
            namekGrabEndX: 0,
            namekGrabEndY: 0
        };
    }

    function generateScenery() {
        gameState.scenery.clouds = [];
        for (let i = 0; i < 16; i++) {
            gameState.scenery.clouds.push({
                x: (i * 205) % (CONFIG.ARENA.WIDTH + 400) - 200,
                y: 105 + (i * 71) % 425,
                scale: 0.7 + ((i * 37) % 10) * 0.09,
                speed: 5 + (i % 5) * 2.8,
                alpha: 0.24 + (i % 4) * 0.09
            });
        }

        gameState.scenery.farMountains = [
            { x: 90, w: 480, h: 350 },
            { x: 500, w: 560, h: 420 },
            { x: 970, w: 490, h: 330 },
            { x: 1410, w: 630, h: 450 },
            { x: 1930, w: 570, h: 370 }
        ];

        gameState.scenery.midPillars = [
            { x: 220, w: 135, h: 385, topFlat: true },
            { x: 630, w: 175, h: 295, topFlat: false },
            { x: 1110, w: 120, h: 435, topFlat: true },
            { x: 1580, w: 190, h: 335, topFlat: true },
            { x: 2040, w: 150, h: 415, topFlat: false }
        ];

        gameState.scenery.groundRocks = [];
        for (let i = 0; i < 36; i++) {
            gameState.scenery.groundRocks.push({
                x: 55 + i * 68 + ((i * 29) % 30),
                y: CONFIG.ARENA.GROUND_Y + 14 + ((i * 19) % 115),
                w: 16 + (i % 4) * 14,
                h: 7 + (i % 3) * 6
            });
        }
    }

    function getActiveFighters() {
        if (Array.isArray(gameState.fighters) && gameState.fighters.length > 0) {
            return gameState.fighters;
        }
        return [gameState.player, gameState.enemy].filter(Boolean);
    }

    function getLivingFighters(teamFilter = null) {
        return getActiveFighters().filter((f) =>
            f &&
            !f.knockedOut &&
            f.estado !== ESTADOS.KO &&
            (!teamFilter || f.team === teamFilter)
        );
    }

    function getEnemiesOf(fighter) {
        if (!fighter) return [];
        const myTeam = fighter.team || (fighter === gameState.enemy ? "B" : "A");
        return getLivingFighters().filter((f) => (f.team || (f === gameState.enemy ? "B" : "A")) !== myTeam);
    }

    function getAlliesOf(fighter) {
        if (!fighter) return [];
        const myTeam = fighter.team || (fighter === gameState.enemy ? "B" : "A");
        return getLivingFighters(myTeam).filter((f) => f !== fighter);
    }

    function getOpponent(fighter) {
        if (!fighter) return null;
        const enemies = getEnemiesOf(fighter);
        if (enemies.length > 0) {
            if (fighter.targetId) {
                const locked = enemies.find((e) => e.slotId === fighter.targetId);
                if (locked) return locked;
            }
            let best = enemies[0];
            let bestDist = Math.hypot(best.x - fighter.x, best.y - fighter.y);
            for (let i = 1; i < enemies.length; i++) {
                const cand = enemies[i];
                const d = Math.hypot(cand.x - fighter.x, cand.y - fighter.y);
                if (d < bestDist) {
                    bestDist = d;
                    best = cand;
                }
            }
            fighter.targetId = best.slotId || null;
            return best;
        }
        const myTeam = fighter.team || (fighter === gameState.enemy ? "B" : "A");
        const fallback = getActiveFighters().find((f) => f && (f.team || (f === gameState.enemy ? "B" : "A")) !== myTeam);
        if (fallback) return fallback;
        if (fighter === gameState.player) return gameState.enemy;
        if (fighter === gameState.enemy) return gameState.player;
        return null;
    }

    function cycleTargetLock(fighter) {
        if (!fighter || fighter.knockedOut || fighter.estado === ESTADOS.KO) return null;
        const enemies = getEnemiesOf(fighter);
        if (enemies.length === 0) return null;
        if (enemies.length === 1) {
            fighter.targetId = enemies[0].slotId || null;
            return enemies[0];
        }
        const curIdx = enemies.findIndex((e) => e.slotId && e.slotId === fighter.targetId);
        const next = enemies[(curIdx + 1) % enemies.length];
        fighter.targetId = next.slotId || null;

        const color = fighter.humanSlot === 2 ? "#4ade80" : "#38bdf8";
        const label = fighter.humanSlot === 2 ? "ALVO P2" : "ALVO P1";
        if (typeof DA.spawnShockwave === "function") {
            DA.spawnShockwave(next.x, next.y + (next.floatOffsetY || 0), 10, 56, color, 0.22);
        }
        if (typeof DA.spawnFloatingText === "function") {
            DA.spawnFloatingText(next.x, next.y - 68, `${label}: ${next.nome}`, color, 12);
        }
        if (typeof DA.playSfx === "function") {
            DA.playSfx("ui_move");
        }
        return next;
    }

    function resolveCanonicalCharId(fighter) {
        if (!fighter || !fighter.personagem || !fighter.personagem.id) return null;
        const legacyMap = { goku: "goku_fim", vegeta: "vegeta_z" };
        return legacyMap[fighter.personagem.id] || fighter.personagem.id;
    }

    function isFusionPairMatch(pair, idA, idB) {
        if (!Array.isArray(pair) || pair.length < 2 || !idA || !idB) return false;
        return (pair[0] === idA && pair[1] === idB) || (pair[0] === idB && pair[1] === idA);
    }

    function getFusionPartner(fighter) {
        if (!fighter || fighter.knockedOut || fighter.estado === ESTADOS.KO || fighter.isFusedInMatch) {
            return null;
        }
        const myId = resolveCanonicalCharId(fighter);
        if (!myId) return null;
        const allies = getAlliesOf(fighter);
        if (!Array.isArray(allies) || allies.length === 0) return null;
        for (const ally of allies) {
            if (!ally || ally.knockedOut || ally.estado === ESTADOS.KO || ally.isFusedInMatch) continue;
            const allyId = resolveCanonicalCharId(ally);
            if (!allyId) continue;
            if (FUSOES.some((recipe) => isFusionPairMatch(recipe.pair, myId, allyId))) {
                return ally;
            }
        }
        return null;
    }

    function getAvailableFusions(fighter) {
        if (!fighter || fighter.knockedOut || fighter.estado === ESTADOS.KO || fighter.isFusedInMatch) {
            return [];
        }
        if (fighter.fusionSequenceLock) return [];
        if (gameState.matchOver || gameState.beamClash || (gameState.countdown && gameState.countdown.active)) {
            return [];
        }
        if (gameState.shenlongSequence && gameState.shenlongSequence.active) {
            return [];
        }
        if (gameState.dbWishState && gameState.dbWishState.active) {
            return [];
        }
        const teamKey = fighter.team === "B" ? "B" : "A";
        const teamState = gameState.fusionState && gameState.fusionState[teamKey];
        if (!teamState || teamState.active || teamState.inSequence || (teamState.cooldownAfterSplit || 0) > 0) {
            return [];
        }
        const partner = getFusionPartner(fighter);
        if (!partner || partner.knockedOut || partner.estado === ESTADOS.KO || partner.isFusedInMatch || partner.fusionSequenceLock) {
            return [];
        }
        const myId = resolveCanonicalCharId(fighter);
        const partnerId = resolveCanonicalCharId(partner);
        if (!myId || !partnerId) return [];

        return FUSOES.filter((recipe) => {
            if (!isFusionPairMatch(recipe.pair, myId, partnerId)) return false;
            const minTitular = recipe.kiMinTitular !== undefined ? recipe.kiMinTitular : 75;
            const minParceiro = recipe.kiMinParceiro !== undefined ? recipe.kiMinParceiro : 40;
            return (fighter.ki || 0) >= minTitular && (partner.ki || 0) >= minParceiro;
        });
    }

    function resetMatch() {
        const p1Cfg = gameState.p1Config;
        const p2Cfg = gameState.p2Config;

        const p1Raca = RACAS[p1Cfg.racaId] || RACAS.saiyajin;
        const p1Classe = CLASSES[p1Cfg.classeId] || CLASSES.guerreiro;
        const p2Raca = RACAS[p2Cfg.racaId] || RACAS.majin;
        const p2Classe = CLASSES[p2Cfg.classeId] || CLASSES.guerreiro;

        gameState.player = createFighter(p1Raca, 900, 860, 1, 1.0, p1Classe, p1Cfg.personagem, {
            team: "A",
            slotId: "A1",
            targetId: "B1",
            isHuman: gameState.selectedMode !== "CPU_VS_CPU",
            humanSlot: gameState.selectedMode !== "CPU_VS_CPU" ? 1 : 0
        });
        gameState.enemy = createFighter(p2Raca, 1480, 840, -1, 1.0, p2Classe, p2Cfg.personagem, {
            team: "B",
            slotId: "B1",
            targetId: "A1",
            isHuman: gameState.selectedMode === "P1_VS_P2",
            humanSlot: gameState.selectedMode === "P1_VS_P2" ? 2 : 0
        });
        gameState.fighters = [gameState.player, gameState.enemy];
        gameState.player.stats = createEmptyStats();
        gameState.enemy.stats = createEmptyStats();
        for (const f of gameState.fighters) {
            f.erosaoHakaiTimer = 0;
            f.corpoImortalTimer = 0;
            f.instintoDestruidorTimer = 0;
            f.auraAnulaProjK = false;
            f.serenidadeCuraUsada = false;
            f.autoDodgeCooldown = 0;
            f.lentidaoTemporalTimer = 0;
            f.barreiraCelestial = false;
            f.sonicBarrierTimer = 0;
            f.metalRepairUsos = 0;
            f.formaDanoFisicoMult = 1.0;
        }

        gameState.enemyDummyDefend = false;
        if (gameState.selectedMode !== "CPU_VS_CPU") {
            gameState.simSpeed = 1;
        }
        gameState.paused = false;
        gameState.countdown = { active: false, timer: 0, maxTimer: 3.0, lastBeep: 0, goBannerTimer: 0 };
        gameState.matchOver = false;
        gameState.matchResult = null;
        gameState.winReason = null;
        gameState._profileRecorded = false;
        gameState._matchBeamClashesWonP1 = 0;
        gameState._matchFusionsP1 = 0;
        gameState._matchWishesP1 = 0;
        gameState.koTimer = 0;
        gameState.koMenuReady = false;
        gameState.beamClash = null;
        gameState.fusionState = createEmptyFusionState();
        gameState.hitstop = 0;
        gameState.skyDarken = 0;
        gameState.cinematic = {
            timer: 0,
            duration: 0,
            timeScale: 1.0,
            zoomBonus: 0,
            focusX: 0,
            focusY: 0,
            type: null
        };

        gameState.simFrame = 0;
        // Zera timer de luta, log e snapshots (v8.6)
        gameState.matchTimeRemaining = gameState.matchTimeLimit > 0 ? gameState.matchTimeLimit : 0;
        gameState.matchTimeElapsed = 0;
        gameState.snapshotTimer = 0;
        gameState.battleLog.length = 0;
        gameState.hpSnapshots.length = 0;

        gameState.projectiles.length = 0;
        gameState.beams.length = 0;
        gameState.craters.length = 0;
        gameState.particles.length = 0;
        gameState.shieldShards.length = 0;
        gameState.speedLines.length = 0;
        gameState.dustParticles.length = 0;
        gameState.levitatingRocks.length = 0;
        if (Array.isArray(gameState.debris)) gameState.debris.length = 0;
        gameState.afterimages.length = 0;
        if (!Array.isArray(gameState.zanzokenClones)) gameState.zanzokenClones = [];
        gameState.zanzokenClones.length = 0;
        gameState.shockwaves.length = 0;
        gameState.areaExplosions.length = 0;
        gameState.slashArcs.length = 0;
        gameState.floatingTexts.length = 0;
        gameState.banners.length = 0;
        if (!Array.isArray(gameState.arenaDrops)) gameState.arenaDrops = [];
        gameState.arenaDrops.length = 0;
        const dropIntervals = (CONFIG.DROPS && CONFIG.DROPS.intervalos) ? CONFIG.DROPS.intervalos : { DESLIGADO: 0, NORMAL: 20.0, CAOS: 12.0 };
        const dropModeKey = (gameState.dropMode && (gameState.dropMode in dropIntervals)) ? gameState.dropMode : "NORMAL";
        gameState.dropMode = dropModeKey;
        gameState.dropSpawnTimer = dropIntervals[dropModeKey] || 0;

        gameState.dbTeamBalls = { A: [], B: [] };
        if (!Array.isArray(gameState.dbContainers)) gameState.dbContainers = [];
        gameState.dbContainers.length = 0;
        gameState.dbWishState = createEmptyDbWishState();
        gameState.dbNextContainerId = 1;
        if (!Array.isArray(gameState.dragonBalls)) gameState.dragonBalls = [];
        gameState.dragonBalls.length = 0;
        if (!Array.isArray(gameState.dragonBallSpawnQueue)) gameState.dragonBallSpawnQueue = [];
        gameState.dragonBallSpawnQueue.length = 0;
        gameState.dragonBallSpawnTimer = 0;
        gameState.shenlongSequence = {
            active: false,
            timer: 0,
            maxTimer: (CONFIG.DRAGON_BALLS && CONFIG.DRAGON_BALLS.shenlongSeqDuracao) || 4.4,
            dragonType: (gameState.arenaId === "namekusei" || gameState.arenaId === "namekusei_chamas") ? "PORUNGA" : "SHENLONG",
            team: null,
            winnerKey: null,
            winnerX: 0,
            winnerY: 0
        };
        if (gameState.dragonBallMode) {
            for (let s = 1; s <= 7; s++) {
                gameState.dragonBalls.push({
                    stars: s,
                    state: "UNSPAWNED",
                    owner: null,
                    x: CONFIG.ARENA.WIDTH * 0.5,
                    y: 680,
                    vx: 0,
                    vy: 0,
                    telegraphTimer: 0,
                    pickupLockOwner: null,
                    pickupLockTimer: 0,
                    lastDroppedFrom: null,
                    rebateSfxCooldown: 0,
                    bobPhase: (s - 1) * 0.9
                });
                gameState.dragonBallSpawnQueue.push(s);
            }
            for (let i = gameState.dragonBallSpawnQueue.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = gameState.dragonBallSpawnQueue[i];
                gameState.dragonBallSpawnQueue[i] = gameState.dragonBallSpawnQueue[j];
                gameState.dragonBallSpawnQueue[j] = tmp;
            }
            gameState.dragonBallSpawnTimer = 3.5;
        }

        gameState.comboHUD.hits = 0;
        gameState.comboHUD.damage = 0;
        gameState.comboHUD.timer = 0;
        gameState.comboHUD.popScale = 1;
        gameState.comboHUDP2.hits = 0;
        gameState.comboHUDP2.damage = 0;
        gameState.comboHUDP2.timer = 0;
        gameState.comboHUDP2.popScale = 1;

        gameState.camera.shakeMag = 0;
        gameState.camera.shakeTime = 0;
        gameState.camera.zoom = 1.0;

        gameState.camera.x = (gameState.player.x + gameState.enemy.x) * 0.5;
        gameState.camera.y = (gameState.player.y + gameState.enemy.y) * 0.5;

        // Snapshot inicial em t = 0
        recordHpSnapshot();
    }

    // ==========================================
    // 4B. PREDEFINIÇÕES E REMAPEAMENTO DE CONTROLES (v15.5a)
    // ==========================================
    const CONTROL_STORAGE_KEY = "da_controls_v1";
    const DEFAULT_CONTROL_PRESET = "SOLO_CLASSICO";
    const CONTROL_ACTION_KEYS = Object.freeze([
        "up", "down", "left", "right",
        "melee", "kiBlast", "heavy", "special",
        "transform", "dash", "charge", "guard", "targetLock"
    ]);
    const CONTROL_ACTION_META = Object.freeze([
        { key: "up", label: "Mover Cima", shortLabel: "Cima" },
        { key: "down", label: "Mover Baixo", shortLabel: "Baixo" },
        { key: "left", label: "Mover Esquerda", shortLabel: "Esq." },
        { key: "right", label: "Mover Direita", shortLabel: "Dir." },
        { key: "melee", label: "Combo Corpo a Corpo (J)", shortLabel: "Combo" },
        { key: "kiBlast", label: "Secundário / Ki / Elástico (K)", shortLabel: "Ki/Sec" },
        { key: "heavy", label: "Pesado / Agarrão (U)", shortLabel: "Pesado" },
        { key: "special", label: "Especial / Ultimate (I)", shortLabel: "Esp/Ult" },
        { key: "transform", label: "Transformação / Recurso (O)", shortLabel: "Transf." },
        { key: "dash", label: "Teleporte / Dragon Dash (L)", shortLabel: "Dash/TP" },
        { key: "charge", label: "Carregar Ki", shortLabel: "Carregar Ki" },
        { key: "guard", label: "Defesa / Parry", shortLabel: "Defesa" },
        { key: "targetLock", label: "Trocar Alvo / Fusão (Q)", shortLabel: "Alvo/Fusão" }
    ]);

    const CONTROL_PRESETS = Object.freeze({
        COMPACTO_TKL: {
            id: "COMPACTO_TKL",
            nome: "Teclado Compacto 60%/TKL (PvP Local)",
            shortName: "Compacto TKL",
            p1: {
                up: "KeyW",
                down: "KeyS",
                left: "KeyA",
                right: "KeyD",
                melee: "KeyF",
                kiBlast: "KeyG",
                heavy: "KeyH",
                special: "KeyR",
                transform: "KeyT",
                dash: "KeyY",
                charge: "KeyC",
                guard: "KeyV",
                targetLock: "KeyQ"
            },
            p2: {
                up: "ArrowUp",
                down: "ArrowDown",
                left: "ArrowLeft",
                right: "ArrowRight",
                melee: "KeyJ",
                kiBlast: "KeyK",
                heavy: "KeyU",
                special: "KeyI",
                transform: "KeyO",
                dash: "KeyL",
                charge: "Space",
                guard: "ShiftRight",
                targetLock: "KeyP"
            }
        },
        SOLO_CLASSICO: {
            id: "SOLO_CLASSICO",
            nome: "Solo Clássico (1P)",
            shortName: "Solo Clássico",
            p1: {
                up: "KeyW",
                down: "KeyS",
                left: "KeyA",
                right: "KeyD",
                melee: "KeyJ",
                kiBlast: "KeyK",
                heavy: "KeyU",
                special: "KeyI",
                transform: "KeyO",
                dash: "KeyL",
                charge: "Space",
                guard: "ShiftLeft",
                targetLock: "KeyQ"
            },
            p2: {
                up: "ArrowUp",
                down: "ArrowDown",
                left: "ArrowLeft",
                right: "ArrowRight",
                melee: "Comma",
                kiBlast: "Period",
                heavy: "Slash",
                special: "Enter",
                transform: "KeyP",
                dash: "Backspace",
                charge: "ControlRight",
                guard: "ShiftRight",
                targetLock: "BracketRight"
            }
        },
        NUMPAD_100: {
            id: "NUMPAD_100",
            nome: "Teclado Completo 100% (Numpad)",
            shortName: "Numpad 100%",
            p1: {
                up: "KeyW",
                down: "KeyS",
                left: "KeyA",
                right: "KeyD",
                melee: "KeyJ",
                kiBlast: "KeyK",
                heavy: "KeyU",
                special: "KeyI",
                transform: "KeyO",
                dash: "KeyL",
                charge: "Space",
                guard: "ShiftLeft",
                targetLock: "KeyQ"
            },
            p2: {
                up: "ArrowUp",
                down: "ArrowDown",
                left: "ArrowLeft",
                right: "ArrowRight",
                melee: "Numpad1",
                kiBlast: "Numpad2",
                heavy: "Numpad3",
                special: "Numpad5",
                transform: "Numpad6",
                dash: "Numpad4",
                charge: "Numpad0",
                guard: "NumpadEnter",
                targetLock: "Numpad7"
            }
        }
    });

    function cloneControlMap(src, fallback) {
        const base = fallback || CONTROL_PRESETS[DEFAULT_CONTROL_PRESET].p1;
        const out = {};
        for (const k of CONTROL_ACTION_KEYS) {
            const v = src && typeof src[k] === "string" ? src[k].trim() : "";
            out[k] = v || base[k];
        }
        return out;
    }

    function detectMatchingPreset(p1Map, p2Map) {
        for (const key of Object.keys(CONTROL_PRESETS)) {
            const pr = CONTROL_PRESETS[key];
            let match = true;
            for (const act of CONTROL_ACTION_KEYS) {
                if (!p1Map || !p2Map || p1Map[act] !== pr.p1[act] || p2Map[act] !== pr.p2[act]) {
                    match = false;
                    break;
                }
            }
            if (match) return key;
        }
        return "CUSTOM";
    }

    const controlBindingsState = {
        preset: DEFAULT_CONTROL_PRESET,
        p1: cloneControlMap(CONTROL_PRESETS[DEFAULT_CONTROL_PRESET].p1, CONTROL_PRESETS[DEFAULT_CONTROL_PRESET].p1),
        p2: cloneControlMap(CONTROL_PRESETS[DEFAULT_CONTROL_PRESET].p2, CONTROL_PRESETS[DEFAULT_CONTROL_PRESET].p2)
    };

    function loadControlBindings() {
        const defPreset = CONTROL_PRESETS[DEFAULT_CONTROL_PRESET];
        let nextP1 = cloneControlMap(defPreset.p1, defPreset.p1);
        let nextP2 = cloneControlMap(defPreset.p2, defPreset.p2);
        let nextPreset = DEFAULT_CONTROL_PRESET;
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                const raw = window.localStorage.getItem(CONTROL_STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === "object") {
                        const basePresetKey = (typeof parsed.preset === "string" && CONTROL_PRESETS[parsed.preset])
                            ? parsed.preset
                            : DEFAULT_CONTROL_PRESET;
                        const basePr = CONTROL_PRESETS[basePresetKey];
                        if (parsed.p1 && typeof parsed.p1 === "object") {
                            nextP1 = cloneControlMap(parsed.p1, basePr.p1);
                        } else {
                            nextP1 = cloneControlMap(basePr.p1, basePr.p1);
                        }
                        if (parsed.p2 && typeof parsed.p2 === "object") {
                            nextP2 = cloneControlMap(parsed.p2, basePr.p2);
                        } else {
                            nextP2 = cloneControlMap(basePr.p2, basePr.p2);
                        }
                        nextPreset = detectMatchingPreset(nextP1, nextP2);
                    }
                }
            }
        } catch (err) {
            // Ignora erro de localStorage (ex: file:// restrito)
        }
        controlBindingsState.p1 = nextP1;
        controlBindingsState.p2 = nextP2;
        controlBindingsState.preset = nextPreset;
        return getControlBindings();
    }

    function saveControlBindings() {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                const payload = {
                    version: 1,
                    preset: controlBindingsState.preset,
                    p1: { ...controlBindingsState.p1 },
                    p2: { ...controlBindingsState.p2 }
                };
                window.localStorage.setItem(CONTROL_STORAGE_KEY, JSON.stringify(payload));
            }
            return true;
        } catch (err) {
            return false;
        }
    }

    function getControlBindings() {
        return {
            preset: controlBindingsState.preset,
            p1: { ...controlBindingsState.p1 },
            p2: { ...controlBindingsState.p2 }
        };
    }

    function notifyControlsChanged() {
        if (typeof DA.onControlsChange === "function") {
            try {
                DA.onControlsChange(getControlBindings());
            } catch (err) {
                // Evita falha se UI ainda não estiver montada
            }
        }
    }

    function applyControlPreset(presetKey) {
        const key = (typeof presetKey === "string" && CONTROL_PRESETS[presetKey])
            ? presetKey
            : DEFAULT_CONTROL_PRESET;
        const pr = CONTROL_PRESETS[key];
        controlBindingsState.preset = key;
        controlBindingsState.p1 = cloneControlMap(pr.p1, pr.p1);
        controlBindingsState.p2 = cloneControlMap(pr.p2, pr.p2);
        saveControlBindings();
        notifyControlsChanged();
        return getControlBindings();
    }

    function normalizePlayerBindingKey(playerKey) {
        if (playerKey === 2 || playerKey === "2" || playerKey === "p2" || playerKey === "P2") return "p2";
        return "p1";
    }

    function setCustomKeyBinding(playerKey, actionKey, eventCode) {
        const pKey = normalizePlayerBindingKey(playerKey);
        if (!CONTROL_ACTION_KEYS.includes(actionKey)) {
            return { ok: false, reason: "invalid_action", message: "Ação inválida.", bindings: getControlBindings(), conflict: null };
        }
        const code = typeof eventCode === "string" ? eventCode.trim() : "";
        if (!code) {
            return { ok: false, reason: "invalid_code", message: "Tecla inválida.", bindings: getControlBindings(), conflict: null };
        }
        if (code === "Escape") {
            return { ok: false, reason: "reserved", message: "A tecla Esc é reservada para Pausa / Cancelar.", bindings: getControlBindings(), conflict: null };
        }

        const targetMap = controlBindingsState[pKey];
        const prevCode = targetMap[actionKey];
        if (prevCode === code) {
            return { ok: true, bindings: getControlBindings(), conflict: null };
        }

        let conflict = null;
        for (const otherPlayer of ["p1", "p2"]) {
            const otherMap = controlBindingsState[otherPlayer];
            for (const otherAct of CONTROL_ACTION_KEYS) {
                if (otherPlayer === pKey && otherAct === actionKey) continue;
                if (otherMap[otherAct] === code) {
                    otherMap[otherAct] = prevCode;
                    conflict = {
                        swapped: true,
                        player: otherPlayer,
                        action: otherAct,
                        previousCode: prevCode
                    };
                    break;
                }
            }
            if (conflict) break;
        }

        targetMap[actionKey] = code;
        controlBindingsState.preset = detectMatchingPreset(controlBindingsState.p1, controlBindingsState.p2);
        saveControlBindings();
        notifyControlsChanged();
        return {
            ok: true,
            bindings: getControlBindings(),
            conflict
        };
    }

    const KEY_LABEL_MAP = {
        ArrowUp: "↑",
        ArrowDown: "↓",
        ArrowLeft: "←",
        ArrowRight: "→",
        Space: "Espaço",
        ShiftLeft: "L-Shift",
        ShiftRight: "R-Shift",
        ControlLeft: "L-Ctrl",
        ControlRight: "R-Ctrl",
        AltLeft: "L-Alt",
        AltRight: "R-Alt",
        MetaLeft: "Win",
        MetaRight: "R-Win",
        Enter: "Enter",
        NumpadEnter: "Num↵",
        NumpadAdd: "Num+",
        NumpadSubtract: "Num-",
        NumpadMultiply: "Num*",
        NumpadDivide: "Num/",
        NumpadDecimal: "Num.",
        Backspace: "Bksp",
        Tab: "Tab",
        Escape: "Esc",
        CapsLock: "Caps",
        Comma: ",",
        Period: ".",
        Slash: "/",
        Backslash: "\\",
        IntlBackslash: "\\",
        IntlRo: "/",
        Semicolon: ";",
        Quote: "'",
        BracketLeft: "[",
        BracketRight: "]",
        Minus: "-",
        Equal: "=",
        Backquote: "`",
        Delete: "Del",
        Insert: "Ins",
        Home: "Home",
        End: "End",
        PageUp: "PgUp",
        PageDown: "PgDn"
    };

    function formatKeyLabel(code) {
        if (typeof code !== "string" || !code) return "?";
        if (KEY_LABEL_MAP[code]) return KEY_LABEL_MAP[code];
        if (code.startsWith("Key") && code.length === 4) return code.slice(3).toUpperCase();
        if (code.startsWith("Digit") && code.length === 6) return code.slice(5);
        if (code.startsWith("Numpad") && code.length === 7) return `Num${code.slice(6)}`;
        return code;
    }

    function getPlayerControlLabels(slotOrKey) {
        const pKey = normalizePlayerBindingKey(slotOrKey);
        const map = controlBindingsState[pKey] || CONTROL_PRESETS[DEFAULT_CONTROL_PRESET][pKey];
        const labels = {};
        for (const act of CONTROL_ACTION_KEYS) {
            labels[act] = formatKeyLabel(map[act]);
        }
        return labels;
    }

    loadControlBindings();
    loadStorySave();

    // ==========================================
    // 4C. CONFIGURAÇÕES DE CONTROLES TOUCH / MOBILE (v15.5b)
    // ==========================================
    const TOUCH_STORAGE_KEY = "da_touch_v1";
    const TOUCH_MODES = Object.freeze(["AUTO", "ON", "OFF"]);
    const TOUCH_HANDEDNESS = Object.freeze(["DESTRO", "CANHOTO"]);
    const TOUCH_SCALES = Object.freeze([0.85, 1.0, 1.15]);
    const TOUCH_DEFAULTS = Object.freeze({
        mode: "AUTO",
        handedness: "DESTRO",
        scale: 1.0,
        opacity: 0.68
    });

    const touchSettingsState = {
        mode: TOUCH_DEFAULTS.mode,
        handedness: TOUCH_DEFAULTS.handedness,
        scale: TOUCH_DEFAULTS.scale,
        opacity: TOUCH_DEFAULTS.opacity
    };

    function normalizeTouchSettings(raw) {
        const src = (raw && typeof raw === "object") ? raw : {};
        const mode = (typeof src.mode === "string" && TOUCH_MODES.includes(src.mode.toUpperCase()))
            ? src.mode.toUpperCase()
            : TOUCH_DEFAULTS.mode;
        const handedness = (typeof src.handedness === "string" && TOUCH_HANDEDNESS.includes(src.handedness.toUpperCase()))
            ? src.handedness.toUpperCase()
            : TOUCH_DEFAULTS.handedness;

        let scale = TOUCH_DEFAULTS.scale;
        const parsedScale = Number(src.scale);
        if (Number.isFinite(parsedScale)) {
            let best = TOUCH_SCALES[0];
            let bestDiff = Math.abs(parsedScale - best);
            for (let i = 1; i < TOUCH_SCALES.length; i++) {
                const d = Math.abs(parsedScale - TOUCH_SCALES[i]);
                if (d < bestDiff) {
                    best = TOUCH_SCALES[i];
                    bestDiff = d;
                }
            }
            scale = best;
        }

        let opacity = TOUCH_DEFAULTS.opacity;
        const parsedOpacity = Number(src.opacity);
        if (Number.isFinite(parsedOpacity)) {
            opacity = Math.round(clamp(parsedOpacity, 0.35, 0.85) * 100) / 100;
        }

        return { mode, handedness, scale, opacity };
    }

    function detectTouchDevice() {
        if (typeof window === "undefined") return false;
        try {
            const w = Number(window.innerWidth) || 0;
            const coarse = Boolean(window.matchMedia && (
                window.matchMedia("(pointer: coarse)").matches ||
                window.matchMedia("(hover: none)").matches
            ));
            const anyCoarseSmall = Boolean(
                w > 0 && w <= 960 && window.matchMedia && window.matchMedia("(any-pointer: coarse)").matches
            );
            const hasTouchApi = Boolean(
                (typeof navigator !== "undefined" && (navigator.maxTouchPoints || 0) > 0) ||
                ("ontouchstart" in window)
            );
            const mobileUA = Boolean(
                typeof navigator !== "undefined" &&
                /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent || "")
            );
            return Boolean(coarse || mobileUA || anyCoarseSmall || (hasTouchApi && w > 0 && w <= 960));
        } catch (err) {
            return false;
        }
    }

    function isTouchControlsActive() {
        if (touchSettingsState.mode === "ON") return true;
        if (touchSettingsState.mode === "OFF") return false;
        return detectTouchDevice();
    }

    function applyTouchSettingsToDOM() {
        if (typeof document === "undefined") return;
        try {
            const root = document.documentElement;
            if (root && root.style && typeof root.style.setProperty === "function") {
                root.style.setProperty("--da-touch-scale", String(touchSettingsState.scale));
                root.style.setProperty("--da-touch-opacity", String(touchSettingsState.opacity));
            }
            const body = document.body;
            if (body && body.classList && typeof body.classList.toggle === "function") {
                body.classList.toggle("da-touch-active", isTouchControlsActive());
                body.classList.toggle("da-touch-mode-auto", touchSettingsState.mode === "AUTO");
                body.classList.toggle("da-touch-mode-on", touchSettingsState.mode === "ON");
                body.classList.toggle("da-touch-mode-off", touchSettingsState.mode === "OFF");
                body.classList.toggle("da-touch-destro", touchSettingsState.handedness !== "CANHOTO");
                body.classList.toggle("da-touch-canhoto", touchSettingsState.handedness === "CANHOTO");
            }
            if (typeof document.getElementById === "function") {
                const overlay = document.getElementById("touchControlsOverlay");
                if (overlay && overlay.classList && typeof overlay.classList.toggle === "function") {
                    overlay.classList.toggle("handed-canhoto", touchSettingsState.handedness === "CANHOTO");
                }
            }
        } catch (err) {
            // Ignora em ambientes headless sem DOM completo
        }
    }

    function getTouchSettings() {
        return {
            mode: touchSettingsState.mode,
            handedness: touchSettingsState.handedness,
            scale: touchSettingsState.scale,
            opacity: touchSettingsState.opacity
        };
    }

    function loadTouchSettings() {
        let next = { ...TOUCH_DEFAULTS };
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                const raw = window.localStorage.getItem(TOUCH_STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === "object") {
                        next = normalizeTouchSettings(parsed);
                    }
                }
            }
        } catch (err) {
            next = { ...TOUCH_DEFAULTS };
        }
        touchSettingsState.mode = next.mode;
        touchSettingsState.handedness = next.handedness;
        touchSettingsState.scale = next.scale;
        touchSettingsState.opacity = next.opacity;
        applyTouchSettingsToDOM();
        return getTouchSettings();
    }

    function saveTouchSettings(partial) {
        const merged = {
            ...touchSettingsState,
            ...(partial && typeof partial === "object" ? partial : {})
        };
        const next = normalizeTouchSettings(merged);
        touchSettingsState.mode = next.mode;
        touchSettingsState.handedness = next.handedness;
        touchSettingsState.scale = next.scale;
        touchSettingsState.opacity = next.opacity;

        try {
            if (typeof window !== "undefined" && window.localStorage) {
                window.localStorage.setItem(TOUCH_STORAGE_KEY, JSON.stringify({
                    version: 1,
                    ...next
                }));
            }
        } catch (err) {
            // Ignora erro de localStorage (ex: file:// restrito)
        }

        applyTouchSettingsToDOM();
        if (typeof DA.onTouchSettingsChange === "function") {
            try {
                DA.onTouchSettingsChange(getTouchSettings());
            } catch (err) {
                // Evita falha se UI ainda não estiver montada
            }
        }
        return getTouchSettings();
    }

    loadTouchSettings();

    // ==========================================
    // 5. INTERNACIONALIZAÇÃO (i18n PT-BR / EN - v16.3b)
    // ==========================================
    const LANG_STORAGE_KEY = "da_lang_v1";

    const IDIOMAS = {
        "pt-BR": {
            "app.title": "Dragon Arena 2D — v17.2",
            "menu.badge": "TENKAICHI BUDOKAI • V17.2",
            "menu.subtitle": "Combate Aéreo de Alta Velocidade",
            "menu.pillar.story": "📖 Modo História",
            "menu.pillar.story.tag": "9 ABAS",
            "menu.pillar.story.sub": "45 episódios canônicos, filmes e Finais Tenkaichi",
            "menu.pillar.battle": "⚔️ Batalha",
            "menu.pillar.battle.tag": "VERSUS",
            "menu.pillar.battle.sub": "1v1 vs CPU • Local 2P • 2v2 Simultâneo • Esferas 2.0 • Online P2P",
            "menu.onlineBtn": "🌐 Jogar Online",
            "menu.pillar.tournament": "🏆 Torneios 2.0",
            "menu.pillar.tournament.tag": "5 FORMATOS",
            "menu.pillar.tournament.sub": "Chaves 8/16/32 lutadores, Outro Mundo e Ranking MVP",
            "menu.pillar.training": "📚 Enciclopédia & Treino",
            "menu.pillar.training.tag": "6 TEMAS + WIKI",
            "menu.pillar.training.sub": "Treino Prático guiado em 6 categorias ou consulte o Compêndio",
            "menu.compendiumBtn": "📚 Compêndio",
            "menu.util.stats": "📊 Meu Perfil & Estatísticas",
            "menu.util.controls": "⌨️ Controles",
            "menu.util.audio": "🔊 Áudio & Música",
            "menu.util.spectator": "🤖 Espectador (CPU vs CPU)",
            "menu.touchBadge": "📱 Modo Touch Ativo",
            "menu.footerHint": "Use W/A/S/D ou Setas + Enter ou clique na opção",
            "menu.legal": "Projeto de fãs gratuito, sem fins lucrativos e open-source (Licença MIT no código). Dragon Ball e seus personagens pertencem a Akira Toriyama / Bird Studio / Shueisha / Toei Animation.",
            "menu.sourceLabel": "Código-fonte:",
            "battleHub.title": "⚔️ Escolha o Formato da Batalha",
            "battleHub.p1Cpu.title": "🥊 1v1 vs CPU",
            "battleHub.p1Cpu.desc": "Duelo clássico contra a IA com barras de vida configuráveis (1 a 5) e Power Clash.",
            "battleHub.p1P2.title": "🎮 1v1 Local (P1 vs P2)",
            "battleHub.p1P2.desc": "Desafie um amigo no mesmo teclado (Layout Compacto 60%/TKL ou Numpad) ou 2 controles.",
            "battleHub.m2v2.title": "👥 2v2 Simultâneo",
            "battleHub.m2v2.desc": "4 lutadores na arena ao mesmo tempo, troca de alvo [Q] e Fusões Metamoru/Potara.",
            "battleHub.db.title": "🐉 Corrida pelas Esferas 2.0",
            "battleHub.db.desc": "Radar da Bulma, caixas destrutíveis e invocação de Shenlong ou Porunga para 3 desejos!",
            "battleHub.online.title": "🌐 Jogar Online (1v1 & 2v2 Co-op)",
            "battleHub.online.desc": "Crie uma sala com código de 5 letras ou entre via link de convite (?room=XXXXX) em Peer-to-Peer WebRTC.",
            "common.close": "Fechar",
            "common.back": "← Voltar",
            "common.backMenu": "Voltar ao Menu",
            "common.applyClose": "Aplicar e Fechar",
            "common.ready": "Pronto",
            "common.reset": "Zerar Placar",
            "common.easy": "Fácil",
            "common.medium": "Médio",
            "common.hard": "Difícil",
            "common.infinite": "Infinito",
            "common.off": "Desligado",
            "common.on": "Ligado",
            "select.title": "Seleção de Lutadores",
            "select.rulesBtn": "⚙️ Regras da Luta",
            "select.controlsBtn": "⌨️ Controles",
            "select.fightBtn": "⚔️ LUTAR!",
            "select.startTournament": "INICIAR TORNEIO!",
            "select.start2v2": "INICIAR 2v2!",
            "select.editP1": "Editar P1",
            "select.editP2": "Editar P2",
            "select.confirmP1": "Confirmar P1",
            "select.confirmP2": "Confirmar P2",
            "select.confirmedP1": "✓ P1 Confirmado",
            "select.confirmedP2": "✓ P2 Confirmado",
            "select.confirmTeam1": "Confirmar Time 1",
            "select.confirmTeam2": "Confirmar Time 2",
            "select.readyTeam1": "✓ Time 1 Pronto",
            "select.readyTeam2": "✓ Time 2 Pronto",
            "select.sheet.race": "Raça & Passiva Biológica",
            "select.sheet.class": "Classe & Bônus de Estilo",
            "select.sheet.skills": "Técnicas",
            "select.sheet.spec": "Especial [I]",
            "select.sheet.ult": "Suprema [Seg. I]",
            "select.sheet.trans": "Transf./Rec. [O]",
            "select.saga.all": "Todos",
            "select.saga.classic": "Clássico",
            "select.saga.saiyan": "Saiyajin",
            "select.saga.frieza": "Freeza",
            "select.saga.cell": "Cell",
            "select.saga.buu": "Majin Buu",
            "select.saga.super": "Super",
            "select.saga.gt": "GT",
            "select.saga.movies": "Filmes",
            "select.rematchLabel": "Revanche: P1 {p1} × {p2} P2",
            "select.bar": "Barra",
            "select.bars": "Barras",
            "rules.title": "⚙️ Regras da Luta",
            "rules.hpBars": "Barras de Vida (HP):",
            "rules.timer": "Timer Dinâmico:",
            "rules.aiDiff": "Dificuldade IA:",
            "rules.drops": "Drops / Itens:",
            "rules.dropsNormal": "Normal (20s)",
            "rules.dropsChaos": "Caos (12s)",
            "rules.arena": "Arena:",
            "rules.dbMode": "Modo Esferas:",
            "rules.dbModeOn": "Corrida pelas Esferas 2.0",
            "rules.matchup": "Confronto:",
            "rules.dbEra": "Regra de Era:",
            "rules.dbEraStd": "Padrão / Namekusei",
            "rules.dbEraClassic": "Clássico (Roubo Rápido)",
            "rules.dbEraGt": "GT (Corrompido)",
            "rules.dbEnd": "Encerramento:",
            "rules.dbEndWish": "3 Desejos (Contínuo)",
            "rules.dbEndInst": "Vitória Instantânea (Clássico)",
            "rules.mode2v2": "Modo 2v2:",
            "story.diffLabel": "Dificuldade da Campanha:",
            "story.diffRec": "Recomendado (Canônico)",
            "story.done": "Concluído ✓",
            "story.open": "Disponível",
            "story.locked": "Bloqueado 🔒",
            "story.play": "Iniciar Episódio",
            "story.replay": "Jogar Novamente",
            "story.lockHint": "Vença o anterior",
            "story.export": "💾 Exportar Save",
            "story.import": "📂 Importar Save",
            "story.reset": "🗑 Resetar Progresso",
            "story.saga_classico.tab": "Saga 1: Clássico",
            "story.saga_saiyajin.tab": "Saga 2: Saiyajins",
            "story.saga_namekusei_freeza.tab": "Saga 3: Namekusei & Freeza",
            "story.saga_androides_cell.tab": "Saga 4: Androides & Cell",
            "story.saga_majin_buu.tab": "Saga 5: Majin Buu",
            "story.saga_dragon_ball_super.tab": "Saga 6: Dragon Ball Super",
            "story.saga_gt.tab": "Saga 7: Dragon Ball GT",
            "story.saga_filmes.tab": "🎬 Filmes & Especiais",
            "story.saga_classico.title": "Saga 1: Dragon Ball Clássico",
            "story.saga_classico.sub": "Da Primeira Corrida pelas Esferas à Red Ribbon e 23º Torneio",
            "story.saga_saiyajin.title": "Saga 2: Saga Saiyajin",
            "story.saga_saiyajin.sub": "A Chegada de Raditz, Nappa e o Duelo Contra Vegeta Oozaru",
            "story.saga_namekusei_freeza.title": "Saga 3: Planeta Namekusei & Freeza",
            "story.saga_namekusei_freeza.sub": "A Corrida pelas Esferas, o Esquadrão Ginyu e o Imperador do Universo",
            "story.saga_androides_cell.title": "Saga 4: Androides & Jogos de Cell",
            "story.saga_androides_cell.sub": "A Ameaça Cibernética e o Despertar de Gohan",
            "story.saga_majin_buu.title": "Saga 5: Saga Majin Buu",
            "story.saga_majin_buu.sub": "Da Nave de Babidi ao Despertar do Terror Majin e Batalha Final",
            "story.saga_dragon_ball_super.title": "Saga 6: Dragon Ball Super",
            "story.saga_dragon_ball_super.sub": "Dos Deuses da Destruição ao Torneio do Poder",
            "story.saga_gt.title": "Saga 7: Dragon Ball GT",
            "story.saga_gt.sub": "Baby Vegeta, Super 17 e a Guerra dos Dragões Malignos",
            "story.saga_filmes.title": "Filmes & Especiais (Saga 8)",
            "story.saga_filmes.sub": "Categoria Dedicada — 10 Batalhas Icônicas dos Filmes e Especiais de Dragon Ball Z",
            "training.modalTitle": "📚 Treino Prático — Escolha uma Categoria",
            "training.freeBtn": "Treino Livre (Sem Metas)",
            "training.trainNow": "Treinar Agora",
            "training.pickFighters": "Lutadores",
            "training.changeTopic": "Trocar Tema",
            "training.panelTitle": "📚 Treino Prático",
            "training.cat.movimentacao.title": "Movimentação e Esquiva",
            "training.cat.movimentacao.desc": "Domine o voo livre 360°, o Teleporte atrás do rival e o Dragon Dash.",
            "training.obj.fly_move": "Voe pela arena (movimente-se livremente)",
            "training.obj.teleport_l": "Faça um Teleporte rápido [L]",
            "training.obj.dragon_dash": "Ative o Dragon Dash [Segurar L]",
            "training.cat.combos.title": "Combos e Golpes Pesados",
            "training.cat.combos.desc": "Conecte sequências corpo a corpo e quebre a guarda com ataques pesados.",
            "training.obj.combo_4": "Acerte um combo de 4 golpes seguidos [J]",
            "training.obj.heavy_u": "Use Agarrão ou Golpe Pesado [U]",
            "training.cat.defesa.title": "Defesa e Contra-Ataque",
            "training.cat.defesa.desc": "Bloqueie rajadas, acerte a Defesa Perfeita e rebata disparos de Ki.",
            "training.obj.guard_hold": "Segure a Defesa para bloquear ataques",
            "training.obj.perfect_parry": "Faça uma Defesa Perfeita (toque Defesa na hora do impacto)",
            "training.obj.ki_deflect": "Rebata uma esfera de Ki do adversário",
            "training.cat.energia.title": "Disparos de Energia e Duelo de Feixes",
            "training.cat.energia.desc": "Dispare rajadas de energia, Técnicas Especiais e Técnicas Supremas.",
            "training.obj.ki_blast_k": "Dispare uma rajada de energia [K]",
            "training.obj.special_i": "Execute uma Técnica Especial [I]",
            "training.obj.ultimate_hold_i": "Carregue e lance uma Técnica Suprema [Segurar I]",
            "training.cat.transformacoes.title": "Transformações e Fusões",
            "training.cat.transformacoes.desc": "Desperte formas superiores e libere todo o potencial do lutador.",
            "training.obj.transform_o": "Ative uma Transformação ou Poder [O]",
            "training.obj.transform_max_o": "Alcance a Forma Máxima [Segurar O ou topo das formas]",
            "training.cat.esferas_itens.title": "Esferas do Dragão e Itens",
            "training.cat.esferas_itens.desc": "Recolha itens táticos e Esferas do Dragão espalhados pela arena.",
            "training.obj.collect_item_or_ball": "Colete 1 Item ou Esfera do Dragão na arena",
            "training.obj.collect_second": "Colete um 2º Item ou Esfera na arena",
            "pause.title": "PAUSADO",
            "pause.resume": "Continuar",
            "pause.select": "Trocar Lutadores",
            "pause.storyMap": "Mapa da Saga",
            "pause.menu": "Menu Principal",
            "pause.subTouch": "Combate suspenso — toque em Continuar para voltar",
            "pause.subKb": "Combate suspenso — pressione [Esc] ou [P] para voltar",
            "pause.subKb2p": "Combate suspenso — pressione [Esc] para voltar",
            "ko.stats": "ESTATÍSTICAS DA LUTA",
            "ko.rematch": "Revanche [R]",
            "ko.select": "Trocar Lutadores",
            "ko.menu": "Menu Principal",
            "ko.sessionRow": "Placar da Sessão — P1 {p1} × {p2} P2",
            "stats.title": "Estatísticas da Luta",
            "stats.tabCharts": "Gráficos & Métricas P1 vs P2",
            "stats.tabLog": "Log de Batalha",
            "stats.victoryCardBtn": "📸 Gerar Card da Vitória",
            "stats.copyCsvRow": "Copiar Linha CSV",
            "stats.copyCsvHead": "Copiar CSV c/ Cabeçalho",
            "stats.copyJson": "Copiar JSON Completo",
            "stats.copied": "Copiado!",
            "vcard.title": "📸 Card da Vitória",
            "vcard.header": "🐉 DRAGON ARENA 2D • CARD DA VITÓRIA",
            "vcard.rematch": "Placar da Revanche: P1  {p1}  ×  {p2}  P2",
            "vcard.meta": "Duração: {dur}s • Arena: {arena}",
            "vcard.statsLine": "Dano: {d1} vs {d2} • Max Combo: {c1} vs {c2}",
            "vcard.footer": "Jogue grátis no navegador: 77near77.github.io/dragon-arena-2d/",
            "vcard.download": "⬇️ Baixar PNG",
            "vcard.champ": "🏆 CAMPEÃO: {name}",
            "session.title": "📊 Estatísticas da Sessão",
            "session.subtitle": "Placar de Revanche Persistente",
            "session.resetBtn": "🗑 Zerar Placar da Sessão",
            "session.lastMatchBtn": "📈 Ver Última Luta & Card",
            "session.storyProgress": "Modo História: {done} / {total} episódios concluídos",
            "audio.title": "🔊 Configurações de Áudio",
            "audio.master": "Volume Geral",
            "audio.bgm": "Música (BGM)",
            "audio.voice": "Vozes & Narrador",
            "audio.sfx": "Efeitos Sonoros (SFX)",
            "audio.narratorToggle": "Narrador no Modo História",
            "audio.ambientSynthToggle": "Sintetizador Ambiente (fallback sem MP3)",
            "audio.externalAudioToggle": "Usar Áudios Externos (MP3 em assets/audio/)",
            "audio.testLabel": "Testar Trilha / Voz",
            "audio.testBgm": "🔊 Testar BGM",
            "audio.testVoice": "🎙️ Testar Locutor",
            "audio.muteBtn": "🔊 Som",
            "audio.mutedBtn": "🔇 Mudo",
            "audio.customSection": "Sons Customizados (SFX)",
            "audio.statusBgmReady": "Trilha ativa: {track}",
            "audio.statusBgmFallback": "Fallback ambiente ativo (adicione .mp3 em assets/audio/bgm/)",
            "audio.statusBgmSilent": "Silêncio limpo (nenhum .mp3 em assets/audio/bgm/)",
            "audio.statusExternalDisabled": "Áudios externos desativados (zero 404 • ative 'Usar Áudios Externos' quando adicionar .mp3)",
            "audio.statusVoiceFallback": "Prévia: adicione .mp3 em assets/audio/voice/ (fallback limpo)",
            "portrait.title": "Gire o Celular na Horizontal",
            "portrait.desc": "O Dragon Arena 2D foi feito para jogar em modo paisagem (horizontal), garantindo visão total da arena e botões confortáveis.",
            "portrait.btn": "⛶ Tentar Girar / Tela Cheia",
            "combat.comboBreaker": "ESCAPE DE COMBO!",
            "combat.powerClash": "DISPUTA DE FORÇA!",
            "combat.powerClashWin": "VENCEU A DISPUTA!",
            "combat.beamClash": "DUELO DE FEIXES!",
            "combat.beamClashPvp": "DUELO DE FEIXES! P1 [{p1J}/{p1I}] vs P2 [{p2J}/{p2I}]!",
            "combat.beamClashSolo": "DUELO DE FEIXES! APERTE [{p1J}] OU [{p1I}]!",
            "combat.perfectParry": "DEFESA PERFEITA!",
            "combat.wishGranted": "DESEJO REALIZADO!",
            "combat.wishSummon": "{dragon} INVOCADO! ESCOLHA UM DESEJO!",
            "combat.emptyCrate": "VAZIA!",
            "combat.fight": "LUTAR!",
            "combat.episodeFight": "EPISÓDIO {num}: LUTEM!",
            "combat.objDone": "✅ OBJETIVO CONCLUÍDO!",
            "combat.trainingDone": "TREINO CONCLUÍDO! ✅",
            "hint.lowKi.touch": "⚡ Sem energia! Segure o botão KI para recarregar.",
            "hint.lowKi.kb": "⚡ Sem energia! Segure [{key}] para recarregar Ki.",
            "hint.comboBreak.touch": "💨 Preso no combo? Toque no botão L para escapar!",
            "hint.comboBreak.kb": "💨 Preso no combo? Aperte [{key}] para escapar!",
            "hint.specialReady.touch": "💥 Energia pronta! Toque I (Especial) ou segure I (Suprema).",
            "hint.specialReady.kb": "💥 Energia pronta! Toque [{key}] para Especial ou segure para Suprema.",
            "hint.guardTip.touch": "🛡️ Segure DEF para bloquear — toque na hora do golpe para Defesa Perfeita!",
            "hint.guardTip.kb": "🛡️ Segure [{key}] para defender — toque na hora do golpe para Defesa Perfeita!",
            "race.saiyajin.name": "Saiyajin",
            "race.saiyajin.passiveName": "Zenkai",
            "race.saiyajin.passiveDesc": "<50% HP: +6% Dano | <25% HP: +12% Dano e +15% Carga de Ki.",
            "race.majin.name": "Majin",
            "race.majin.passiveName": "Corpo Regenerativo",
            "race.majin.passiveDesc": "Regenera HP (+2.0/s, máx 20) após 2.8s sem dano com Ki >30%. [K] Soco Elástico.",
            "race.namekuseijin.name": "Namekuseijin",
            "race.namekuseijin.passiveName": "Regeneração Namekuseijin",
            "race.namekuseijin.passiveDesc": "1×/luta <35% HP: cura +12 HP e zera Guard Decay. Agarrão [U] com alcance 1.35×.",
            "race.androide.name": "Androide",
            "race.androide.passiveName": "Reator de Energia Infinita",
            "race.androide.passiveDesc": "Regenera +4.8 Ki/s passivamente, guarda reduz 80% do dano e é imune a dreno de Ki.",
            "race.freeza.name": "Icejin / Clã do Freeza",
            "race.freeza.passiveName": "Sobrevivência Imperial",
            "race.freeza.passiveDesc": "<25% HP sofre -15% de dano e 1×/luta resiste com 1 HP. [K] Death Beam perfurante.",
            "race.humano.name": "Humano",
            "race.humano.passiveName": "Mestria Técnica",
            "race.humano.passiveDesc": "Teleporte [L] custa -15% Ki e janela de Defesa Perfeita ampliada para 180ms.",
            "race.demonio.name": "Demônio",
            "race.demonio.passiveName": "Energia Sombria",
            "race.demonio.passiveDesc": "4º golpe J, U e I corrompem a guarda inimiga (-40% regen por 3.5s). [K] Projétil Sombrio.",
            "race.shin_jin.name": "Shin-jin / Kais",
            "race.shin_jin.passiveName": "Serenidade Divina",
            "race.shin_jin.passiveDesc": "+15% velocidade de carga de Ki, imune a cegueira e 1× <30% HP cura +10 HP.",
            "race.hakaishin.name": "Deus da Destruição",
            "race.hakaishin.passiveName": "Aura da Destruição",
            "race.hakaishin.passiveDesc": "+25% penetração em [I] e 4º J/U aplicam Erosão Hakai (+8% dano sofrido por 2.5s).",
            "race.anjo.name": "Anjo",
            "race.anjo.passiveName": "Instinto Angelical",
            "race.anjo.passiveDesc": "Esquiva automática em estado LIVRE (-8 Ki, CD 1.8s) e Teleporte custa -20% Ki.",
            "race.tsufurujin.name": "Tsufurujin",
            "race.tsufurujin.passiveName": "Parasita & Ódio Saiyajin",
            "race.tsufurujin.passiveDesc": "4º J, U e I drenam 8 Ki do alvo (+6 Ki) e causam +8% dano contra Saiyajins.",
            "race.mutante_galactico.name": "Mutante Galáctico",
            "race.mutante_galactico.passiveName": "Formação de Elite",
            "race.mutante_galactico.passiveDesc": "+10% carga de Ki com aliado vivo e +8% dano pós-Teleporte [L] ou Combo Cancel.",
            "race.dragao_maligno.name": "Dragão Maligno",
            "race.dragao_maligno.passiveName": "Energia Negativa",
            "race.dragao_maligno.passiveDesc": "U e I aplicam -25% carga de Ki (3s); imune a dreno GT e +10% dano com Esferas.",
            "class.duelista.name": "DUELISTA",
            "class.duelista.summary": "+13% Vel • +12% Vel. Combo • -15% Custo TP • +15% Dano pós-TP & 4º hit J",
            "class.guerreiro.name": "GUERREIRO",
            "class.guerreiro.summary": "+10% Dano Físico • +5% HP/DEF • +12% Dano no Combo Cancel [J→U/I]",
            "class.mago.name": "MAGO DE KI",
            "class.mago.summary": "+25% Dano Energia • -20% Custo Ki • +12% Dano >380px & Impulso Clash",
            "class.juggernaut.name": "JUGGERNAUT",
            "class.juggernaut.summary": "+20% HP/DEF • +28% Dano Físico • -30% CD [U] • Super Armor em [U] • +15% Queda",
            "class.tatico.name": "TÁTICO",
            "class.tatico.summary": "+30% Regen DEF • -30% CD Parry • +14 Ki/+10 DEF no Parry • +25% Dano pós-Parry",
            "comp.title": "📚 Compêndio Dragon Arena",
            "comp.searchPlaceholder": "Buscar raça, classe, técnica ou lutador...",
            "comp.tab.races": "13 Raças",
            "comp.tab.classes": "5 Classes",
            "comp.tab.mechanics": "Golpes & Mecânicas",
            "comp.tab.fighters": "Catálogo de Lutadores",
            "comp.noResults": "Nenhum resultado encontrado para \"{query}\".",
            "comp.race.passive": "Passiva:",
            "comp.race.kType": "Ataque [K]:",
            "comp.race.fighters": "Lutadores ({count}):",
            "comp.class.bonus": "Bônus Situacional:",
            "comp.fighter.spec": "Especial [I]:",
            "comp.fighter.ult": "Suprema [Seg. I]:",
            "comp.fighter.trans": "Transf./Rec. [O]:",
            "mech.comboJ.title": "Combo Corpo a Corpo (4 Hits)",
            "mech.comboJ.keys": "Tecla [J]",
            "mech.comboJ.desc": "Sequência rápida de 4 golpes. O 3º e o 4º hit podem ser cancelados diretamente para Especial [I] ou Pesado [U]. Ao atingir 10 hits seguidos, arremessa o inimigo ao solo.",
            "mech.kiK.title": "Disparo de Ki / Ataque Racial",
            "mech.kiK.keys": "Tecla [K]",
            "mech.kiK.desc": "Dispara rajadas de Ki curvadas para pressionar à distância, ou ataques raciais exclusivos: Soco Elástico (Majin), Death Beam (Icejin), Projétil Sombrio (Demônio) e Orbe Hakai (Deus da Destruição).",
            "mech.heavyU.title": "Agarrão Aéreo & Golpe Pesado",
            "mech.heavyU.keys": "Tecla [U] (Toque / Segurar)",
            "mech.heavyU.desc": "Toque perto (≤108px) para executar um Agarrão Aéreo após 110ms de startup; longe ou segurando [U] dispara o Giratório Pesado (-80 DEF), capaz de quebrar a guarda inimiga.",
            "mech.specialI.title": "Técnica Especial & Suprema",
            "mech.specialI.keys": "Tecla [I] (Toque / Segurar)",
            "mech.specialI.desc": "Toque [I] para disparar a Especial (Feixe, Perfurante, Rajada ou Cortante). Segure [I] com 50+ Ki para carregar a Técnica Suprema devastadora.",
            "mech.transformO.title": "Transformações & Recursos",
            "mech.transformO.keys": "Tecla [O] (Toque / Segurar + J/K/U/L)",
            "mech.transformO.desc": "Toque [O] para ascender ou ativar recursos táticos únicos. Personagens ramificados permitem segurar [O] + J/K/U/L para escolher formas ou reverter. Segurar [O] em transformações lineares salta direto para a forma máxima (80 Ki).",
            "mech.fusionOQ.title": "Fusões Metamoru & Potara (2v2)",
            "mech.fusionOQ.keys": "Segurar [O] + [Q]",
            "mech.fusionOQ.desc": "Em batalhas 2v2 simultâneas com duplas compatíveis (ex: Goku + Vegeta, Goten + Trunks), segure [O]+[Q] para fundir em Gogeta, Vegito, Gotenks ou Zamasu Fundido!",
            "mech.comboBreakL.title": "Teleporte, Dash & Escape de Combo",
            "mech.comboBreakL.keys": "Tecla [L]",
            "mech.comboBreakL.desc": "Toque [L] para Teleportar atrás do alvo (12 Ki); segure para Dragon Dash; ou aperte [L] após levar 2+ hits em combo (22 Ki) para ativar o Escape de Combo repulsivo.",
            "mech.powerClash.title": "Disputa de Força & Duelo de Feixes",
            "mech.powerClash.keys": "[U] vs [U] / [I] vs [I]",
            "mech.powerClash.desc": "Quando dois [U] colidem em até 115px (Power Clash) ou dois feixes [I] se chocam (Beam Clash), aperte rapidamente [J]/[K]/[U] ou [J]/[I] para vencer a disputa e arremessar o rival!",
            "mech.perfectParry.title": "Defesa & Defesa Perfeita (Parry)",
            "mech.perfectParry.keys": "Tecla [L-Shift]",
            "mech.perfectParry.desc": "Segurar bloqueia ataques (mas sofre desgaste contínuo de guarda). Tocar Defesa dentro de 150ms do impacto ativa a Defesa Perfeita, anulando dano e recuperando Ki/DEF.",
            "mech.kiDeflect.title": "Rebater Ki (Ki Deflect)",
            "mech.kiDeflect.keys": "[L-Shift] no momento exato",
            "mech.kiDeflect.desc": "Uma Defesa Perfeita contra rajadas de Ki rebate o projétil de volta para o atirador com 2× velocidade e +25% de dano!",
            "mech.dragonBalls.title": "Corrida pelas Esferas 2.0",
            "mech.dragonBalls.keys": "Modo Esferas / [J] [K] [U] no Desejo",
            "mech.dragonBalls.desc": "Quebre caixas e rochas (evitando iscas vazias!), acompanhe o Radar da Bulma e reúna as 7 Esferas para invocar Shenlong ou Porunga e escolher 1 de 3 desejos táticos.",
            "select.saga.whatif": "✨ E Se...?",
            "select.whatifNotice": "Conteúdo bônus inspirado na comunidade (Não-Canônico) — desbloqueável via conquistas no modo Difícil",
            "select.locked": "Bloqueado 🔒",
            "comp.tab.whatif": "✨ E Se...?",
            "story.saga_torneios.tab": "🏆 Torneios Tenkaichi Budokai",
            "story.saga_torneios.title": "Torneios Tenkaichi Budokai",
            "story.saga_torneios.sub": "Finais clássicas com escolha livre de lado (Jogue como Lutador A ou B)",
            "story.playAs": "Jogar como {name}",
            "story.sideA": "Lado A",
            "story.sideB": "Lado B",
            "whatif.unlock.zaiko_xicor": "Vença no Difícil com Goku (Saga Super) ou Gohan (Saga Majin Buu)",
            "whatif.unlock.majin_broly": "Vença no Difícil com Broly ou Vegeta (Saga Cell/Buu)",
            "whatif.unlock.goku_black_rose_kaioken": "Vença no Difícil com Goku Black",
            "whatif.unlock.gohan_ssj4_whatif": "Vença no Difícil com Gohan (Saga Cell) ou Goku (GT)",
            "whatif.unlock.vegeta_ultra_ego": "Vença no Difícil com Vegeta (Saga Super) ou Beerus",
            "whatif.unlock.raditz_ssj": "Vença no Difícil com Raditz",
            "seal.bronze": "Selo Bronze (Fácil)",
            "seal.prata": "Selo Prata (Médio)",
            "seal.ouro": "Selo Ouro (Difícil)",
            "seal.rubi": "Selo Rubi (Impecável no Difícil)",
            "combat.newSeal": "🏅 NOVO SELO: {seal}!",
            "combat.newUnlock": "✨ DESBLOQUEADO: {name}!",
            "profile.title": "📊 Perfil de Carreira & Estatísticas",
            "profile.careerTitle": "Carreira Unificada & Curiosidades",
            "profile.recordsTitle": "Recordes Históricos",
            "profile.transferTitle": "Transferência PC ↔ Celular",
            "profile.winRate": "Taxa de Vitórias",
            "profile.bestStreak": "Maior Sequência",
            "profile.favFighter": "Lutador Favorito",
            "profile.lethalFighter": "Mais Letal (3+ lutas)",
            "profile.favArena": "Arena Favorita",
            "profile.favMode": "Modo Favorito",
            "profile.archetype": "Estilo do Jogador",
            "profile.sealsEarned": "Selos Brotato",
            "profile.whatIfProgress": "Elenco 'E Se...?'",
            "profile.recMaxCombo": "Maior Combo",
            "profile.recFastKo": "K.O. Mais Rápido",
            "profile.recParries": "Defesas Perfeitas",
            "profile.recClashes": "Duelos de Feixes Vencidos",
            "profile.recFusions": "Fusões Realizadas",
            "profile.recWishes": "Desejos Invocados",
            "profile.arch.brawler": "Lutador Corpo a Corpo",
            "profile.arch.kiMaster": "Mestre de Ki & Feixes",
            "profile.arch.guardian": "Muralha Defensiva",
            "profile.arch.hunter": "Caçador das Esferas",
            "profile.arch.balanced": "Artista Marcial Completo",
            "profile.noneYet": "Nenhum ainda",
            "profile.codeHint": "Copie este código compacto e cole em outro dispositivo (PC ↔ Celular) para transferir selos, desbloqueios, recordes e Modo História.",
            "profile.copyCode": "📋 Copiar Código",
            "profile.importCode": "📥 Colar / Importar Código",
            "profile.codePlaceholder": "Cole o código DA-PROFILE-... aqui para importar",
            "profile.exportJson": "💾 Exportar Perfil (.json)",
            "profile.importJson": "📂 Importar (.json)",
            "profile.freeModeOn": "🔓 Desbloquear Elenco 'E Se...?' (Modo Livre)",
            "profile.freeModeOff": "🔒 Reativar Trava de Conquistas 'E Se...?'",
            "profile.codeCopied": "Código DA-PROFILE copiado!",
            "profile.codeImported": "Perfil importado com sucesso!",
            "profile.codeInvalid": "Código de perfil inválido ou corrompido.",
            "online.title": "🌐 Lobby Online (P2P WebRTC)",
            "online.createTitle": "⚡ Criar Nova Sala",
            "online.createDesc": "Escolha o modo, gere um código de 5 letras e envie o link de convite para seu amigo.",
            "online.mode1v1": "⚔️ 1v1 Online",
            "online.mode2v2": "👥 2v2 Co-op Online",
            "online.createBtn": "⚡ Criar Sala Online",
            "online.joinTitle": "🔗 Entrar em uma Sala",
            "online.joinDesc": "Digite o código de 5 caracteres enviado pelo anfitrião ou abra um link ?room=XXXXX.",
            "online.codePlaceholder": "CÓDIGO (5 LETRAS)",
            "online.joinBtn": "🔗 Entrar na Sala",
            "online.roomCodeLabel": "Código da Sala",
            "online.copyInviteBtn": "📋 Copiar Link de Convite",
            "online.inviteCopied": "Link copiado!",
            "online.hostPanel": "👑 Host (P1)",
            "online.guestPanel": "🎮 Convidado (P2)",
            "online.youTag": "VOCÊ",
            "online.sagaFilter": "Saga",
            "online.fighterLabel": "Lutador",
            "online.randomBtn": "🎲 Aleatório",
            "online.rulesTitle": "⚙️ Regras da Partida (Somente Host)",
            "online.ruleMode": "Modo",
            "online.ruleArena": "Arena",
            "online.ruleHpBars": "Barras HP",
            "online.ruleTimer": "Timer",
            "online.ruleDrops": "Drops",
            "online.ruleDiff": "Dificuldade CPU (2v2)",
            "online.readyBtn": "✅ Estou Pronto!",
            "online.unreadyBtn": "↩️ Cancelar Pronto",
            "online.readyBadge": "✅ PRONTO!",
            "online.pickingBadge": "⏳ Escolhendo...",
            "online.waitingGuestBadge": "⏳ Aguardando Convidado...",
            "online.startBtn": "⚔️ INICIAR BATALHA ONLINE!",
            "online.waitingHostStart": "Aguardando o Host iniciar a batalha...",
            "online.leaveBtn": "🚪 Sair da Sala",
            "online.rematchBtn": "🔄 Revanche Online",
            "online.returnLobbyBtn": "🚪 Voltar ao Lobby Online",
            "online.status.offline": "Offline",
            "online.status.creating": "Criando sala...",
            "online.status.waiting": "Aguardando convidado...",
            "online.status.connecting": "Conectando à sala...",
            "online.status.connected": "Conectado",
            "online.status.disconnected": "Desconectado",
            "online.status.error": "Erro de conexão",
            "online.unavailable": "PeerJS indisponível (verifique conexão com a internet para jogar online).",
            "online.invalidCode": "Informe um código válido de 5 caracteres.",
            "online.rematchPending": "Solicitando revanche ao parceiro...",
            "cloud.sectionTitle": "☁️ Nuvem Multi-Dispositivo (Opcional)",
            "cloud.syncTitle": "Sincronização na Nuvem",
            "cloud.guestBadge": "Modo Visitante (Offline)",
            "cloud.connectedBadge": "☁️ Conectado",
            "cloud.guestHint": "Modo Visitante Local Ativo — use o Código de Perfil acima ou configure suas chaves Supabase em dados.js para sincronizar automaticamente entre PC e celular.",
            "cloud.emailPlaceholder": "Seu e-mail",
            "cloud.passwordPlaceholder": "Sua senha (mín. 6 caracteres)",
            "cloud.signInBtn": "Entrar",
            "cloud.signUpBtn": "Criar Conta",
            "cloud.signOutBtn": "🚪 Sair",
            "cloud.syncNowBtn": "🔄 Sincronizar Agora",
            "cloud.connectedAs": "Conectado como: {email}",
            "cloud.lastSync": "Última sincronização: {time}",
            "cloud.neverSynced": "Ainda não sincronizado",
            "cloud.statusSyncing": "Sincronizando com a nuvem...",
            "cloud.statusSynced": "Perfil sincronizado com sucesso!",
            "cloud.statusSignedIn": "Login realizado com sucesso!",
            "cloud.statusSignedUp": "Conta criada! Verifique seu e-mail se a confirmação estiver ativada.",
            "cloud.statusSignedOut": "Sessão encerrada. Seu progresso local continua salvo.",
            "cloud.errInvalidCreds": "Informe um e-mail válido e senha com pelo menos 6 caracteres.",
            "cloud.errGeneric": "Não foi possível conectar à nuvem. Modo local mantido."
        },
        "en": {
            "app.title": "Dragon Arena 2D — v17.2",
            "menu.badge": "TENKAICHI BUDOKAI • V17.2",
            "menu.subtitle": "High-Speed Aerial Anime Arena Fighter",
            "menu.pillar.story": "📖 Story Mode",
            "menu.pillar.story.tag": "9 TABS",
            "menu.pillar.story.sub": "45 canonical episodes, movies & Tenkaichi Finals",
            "menu.pillar.battle": "⚔️ Battle",
            "menu.pillar.battle.tag": "VERSUS",
            "menu.pillar.battle.sub": "1v1 vs CPU • Local 2P • Simultaneous 2v2 • Dragon Balls 2.0 • Online P2P",
            "menu.onlineBtn": "🌐 Play Online",
            "menu.pillar.tournament": "🏆 Tournaments 2.0",
            "menu.pillar.tournament.tag": "5 FORMATS",
            "menu.pillar.tournament.sub": "8/16/32 brackets, Other World Cup & MVP Ranking",
            "menu.pillar.training": "📚 Wiki & Training",
            "menu.pillar.training.tag": "6 TOPICS + WIKI",
            "menu.pillar.training.sub": "6-category Practical Training or open the Compendium Wiki",
            "menu.compendiumBtn": "📚 Compendium",
            "menu.util.stats": "📊 My Profile & Stats",
            "menu.util.controls": "⌨️ Controls",
            "menu.util.audio": "🔊 Audio & Music",
            "menu.util.spectator": "🤖 Spectator (CPU vs CPU)",
            "menu.touchBadge": "📱 Touch Mode Active",
            "menu.footerHint": "Use W/A/S/D or Arrows + Enter, or click an option",
            "menu.legal": "Free, non-profit, open-source fan project (MIT code license). Dragon Ball and its characters belong to Akira Toriyama / Bird Studio / Shueisha / Toei Animation.",
            "menu.sourceLabel": "Source code:",
            "battleHub.title": "⚔️ Choose Battle Format",
            "battleHub.p1Cpu.title": "🥊 1v1 vs CPU",
            "battleHub.p1Cpu.desc": "Classic duel against AI with configurable health bars (1–5) and Power Clashes.",
            "battleHub.p1P2.title": "🎮 Local 1v1 (P1 vs P2)",
            "battleHub.p1P2.desc": "Challenge a friend on the same keyboard (Compact 60%/TKL or Numpad) or 2 gamepads.",
            "battleHub.m2v2.title": "👥 Simultaneous 2v2",
            "battleHub.m2v2.desc": "4 fighters live in the arena, [Q] target lock-on, and Metamoru/Potara Fusions.",
            "battleHub.db.title": "🐉 Dragon Ball Rush 2.0",
            "battleHub.db.desc": "Bulma's Radar, destructible crates, and summon Shenron or Porunga for 3 wishes!",
            "battleHub.online.title": "🌐 Play Online (1v1 & 2v2 Co-op)",
            "battleHub.online.desc": "Create a 5-letter room code or join via invite link (?room=XXXXX) over Peer-to-Peer WebRTC.",
            "common.close": "Close",
            "common.back": "← Back",
            "common.backMenu": "Back to Menu",
            "common.applyClose": "Apply & Close",
            "common.ready": "Done",
            "common.reset": "Reset Score",
            "common.easy": "Easy",
            "common.medium": "Medium",
            "common.hard": "Hard",
            "common.infinite": "Infinite",
            "common.off": "Off",
            "common.on": "On",
            "select.title": "Fighter Select",
            "select.rulesBtn": "⚙️ Match Rules",
            "select.controlsBtn": "⌨️ Controls",
            "select.fightBtn": "⚔️ FIGHT!",
            "select.startTournament": "START TOURNAMENT!",
            "select.start2v2": "START 2v2!",
            "select.editP1": "Edit P1",
            "select.editP2": "Edit P2",
            "select.confirmP1": "Confirm P1",
            "select.confirmP2": "Confirm P2",
            "select.confirmedP1": "✓ P1 Ready",
            "select.confirmedP2": "✓ P2 Ready",
            "select.confirmTeam1": "Confirm Team 1",
            "select.confirmTeam2": "Confirm Team 2",
            "select.readyTeam1": "✓ Team 1 Ready",
            "select.readyTeam2": "✓ Team 2 Ready",
            "select.sheet.race": "Race & Biological Passive",
            "select.sheet.class": "Class & Style Bonus",
            "select.sheet.skills": "Techniques",
            "select.sheet.spec": "Special [I]",
            "select.sheet.ult": "Ultimate [Hold I]",
            "select.sheet.trans": "Transf./Res. [O]",
            "select.saga.all": "All",
            "select.saga.classic": "Classic",
            "select.saga.saiyan": "Saiyan",
            "select.saga.frieza": "Frieza",
            "select.saga.cell": "Cell",
            "select.saga.buu": "Majin Buu",
            "select.saga.super": "Super",
            "select.saga.gt": "GT",
            "select.saga.movies": "Movies",
            "select.rematchLabel": "Rematch: P1 {p1} × {p2} P2",
            "select.bar": "Bar",
            "select.bars": "Bars",
            "rules.title": "⚙️ Match Rules",
            "rules.hpBars": "Health Bars (HP):",
            "rules.timer": "Dynamic Timer:",
            "rules.aiDiff": "AI Difficulty:",
            "rules.drops": "Drops / Items:",
            "rules.dropsNormal": "Normal (20s)",
            "rules.dropsChaos": "Chaos (12s)",
            "rules.arena": "Arena:",
            "rules.dbMode": "Dragon Ball Mode:",
            "rules.dbModeOn": "Dragon Ball Rush 2.0",
            "rules.matchup": "Matchup:",
            "rules.dbEra": "Era Rule:",
            "rules.dbEraStd": "Standard / Namek",
            "rules.dbEraClassic": "Classic (Fast Steal)",
            "rules.dbEraGt": "GT (Corrupted)",
            "rules.dbEnd": "Win Rule:",
            "rules.dbEndWish": "3 Wishes (Continuous)",
            "rules.dbEndInst": "Instant Victory (Classic)",
            "rules.mode2v2": "2v2 Mode:",
            "story.diffLabel": "Campaign Difficulty:",
            "story.diffRec": "Recommended (Canon)",
            "story.done": "Completed ✓",
            "story.open": "Available",
            "story.locked": "Locked 🔒",
            "story.play": "Start Episode",
            "story.replay": "Play Again",
            "story.lockHint": "Clear previous",
            "story.export": "💾 Export Save",
            "story.import": "📂 Import Save",
            "story.reset": "🗑 Reset Progress",
            "story.saga_classico.tab": "Saga 1: Classic",
            "story.saga_saiyajin.tab": "Saga 2: Saiyans",
            "story.saga_namekusei_freeza.tab": "Saga 3: Namek & Frieza",
            "story.saga_androides_cell.tab": "Saga 4: Androids & Cell",
            "story.saga_majin_buu.tab": "Saga 5: Majin Buu",
            "story.saga_dragon_ball_super.tab": "Saga 6: Dragon Ball Super",
            "story.saga_gt.tab": "Saga 7: Dragon Ball GT",
            "story.saga_filmes.tab": "🎬 Movies & Specials",
            "story.saga_classico.title": "Saga 1: Dragon Ball Classic",
            "story.saga_classico.sub": "From the First Dragon Ball Hunt to Red Ribbon and the 23rd Tournament",
            "story.saga_saiyajin.title": "Saga 2: Saiyan Saga",
            "story.saga_saiyajin.sub": "The Arrival of Raditz, Nappa, and the Duel vs Great Ape Vegeta",
            "story.saga_namekusei_freeza.title": "Saga 3: Planet Namek & Frieza",
            "story.saga_namekusei_freeza.sub": "The Dragon Ball Hunt, Ginyu Force, and the Emperor of the Universe",
            "story.saga_androides_cell.title": "Saga 4: Androids & Cell Games",
            "story.saga_androides_cell.sub": "The Cybernetic Threat and Gohan's Awakening",
            "story.saga_majin_buu.title": "Saga 5: Majin Buu Saga",
            "story.saga_majin_buu.sub": "From Babidi's Ship to the Majin Terror and Final Battle",
            "story.saga_dragon_ball_super.title": "Saga 6: Dragon Ball Super",
            "story.saga_dragon_ball_super.sub": "From Gods of Destruction to the Tournament of Power",
            "story.saga_gt.title": "Saga 7: Dragon Ball GT",
            "story.saga_gt.sub": "Baby Vegeta, Super 17, and the Shadow Dragon War",
            "story.saga_filmes.title": "Movies & Specials (Saga 8)",
            "story.saga_filmes.sub": "Dedicated Category — 10 Iconic Dragon Ball Z Movie & Special Battles",
            "training.modalTitle": "📚 Practical Training — Choose a Category",
            "training.freeBtn": "Free Training (No Goals)",
            "training.trainNow": "Train Now",
            "training.pickFighters": "Fighters",
            "training.changeTopic": "Change Topic",
            "training.panelTitle": "📚 Practical Training",
            "training.cat.movimentacao.title": "Movement & Dodging",
            "training.cat.movimentacao.desc": "Master 360° flight, behind-the-foe Z-Vanish, and Dragon Dash.",
            "training.obj.fly_move": "Fly around the arena (move freely)",
            "training.obj.teleport_l": "Perform a quick Z-Vanish teleport [L]",
            "training.obj.dragon_dash": "Activate Dragon Dash [Hold L]",
            "training.cat.combos.title": "Combos & Heavy Strikes",
            "training.cat.combos.desc": "Land melee combo chains and break guards with heavy attacks.",
            "training.obj.combo_4": "Land a 4-hit melee combo [J]",
            "training.obj.heavy_u": "Use Aerial Throw or Heavy Spin [U]",
            "training.cat.defesa.title": "Defense & Counter-Attacks",
            "training.cat.defesa.desc": "Block incoming blasts, time a Perfect Parry, and deflect Ki orbs.",
            "training.obj.guard_hold": "Hold Guard to block attacks",
            "training.obj.perfect_parry": "Land a Perfect Parry (tap Guard on impact)",
            "training.obj.ki_deflect": "Deflect an opponent's Ki blast",
            "training.cat.energia.title": "Energy Blasts & Beam Clashes",
            "training.cat.energia.desc": "Fire Ki blasts, Special Techniques, and Ultimate attacks.",
            "training.obj.ki_blast_k": "Fire a Ki blast [K]",
            "training.obj.special_i": "Launch a Special Technique [I]",
            "training.obj.ultimate_hold_i": "Charge and fire an Ultimate [Hold I]",
            "training.cat.transformacoes.title": "Transformations & Fusions",
            "training.cat.transformacoes.desc": "Ascend to higher forms and unleash your fighter's full power.",
            "training.obj.transform_o": "Activate a Transformation or Skill [O]",
            "training.obj.transform_max_o": "Reach Max Form [Hold O or top form]",
            "training.cat.esferas_itens.title": "Dragon Balls & Items",
            "training.cat.esferas_itens.desc": "Gather tactical items and Dragon Balls across the arena.",
            "training.obj.collect_item_or_ball": "Collect 1 Item or Dragon Ball in the arena",
            "training.obj.collect_second": "Collect a 2nd Item or Dragon Ball in the arena",
            "pause.title": "PAUSED",
            "pause.resume": "Resume",
            "pause.select": "Change Fighters",
            "pause.storyMap": "Saga Map",
            "pause.menu": "Main Menu",
            "pause.subTouch": "Combat paused — tap Resume to continue",
            "pause.subKb": "Combat paused — press [Esc] or [P] to resume",
            "pause.subKb2p": "Combat paused — press [Esc] to resume",
            "ko.stats": "MATCH STATISTICS",
            "ko.rematch": "Rematch [R]",
            "ko.select": "Change Fighters",
            "ko.menu": "Main Menu",
            "ko.sessionRow": "Session Score — P1 {p1} × {p2} P2",
            "stats.title": "Match Statistics",
            "stats.tabCharts": "Charts & P1 vs P2 Metrics",
            "stats.tabLog": "Battle Log",
            "stats.victoryCardBtn": "📸 Generate Victory Card",
            "stats.copyCsvRow": "Copy CSV Row",
            "stats.copyCsvHead": "Copy CSV w/ Header",
            "stats.copyJson": "Copy Full JSON",
            "stats.copied": "Copied!",
            "vcard.title": "📸 Victory Card",
            "vcard.header": "🐉 DRAGON ARENA 2D • VICTORY CARD",
            "vcard.rematch": "Rematch Score: P1  {p1}  ×  {p2}  P2",
            "vcard.meta": "Duration: {dur}s • Arena: {arena}",
            "vcard.statsLine": "Damage: {d1} vs {d2} • Max Combo: {c1} vs {c2}",
            "vcard.footer": "Play free in your browser: 77near77.github.io/dragon-arena-2d/",
            "vcard.download": "⬇️ Download PNG",
            "vcard.champ": "🏆 CHAMPION: {name}",
            "session.title": "📊 Session Statistics",
            "session.subtitle": "Persistent Rematch Scoreboard",
            "session.resetBtn": "🗑 Reset Session Score",
            "session.lastMatchBtn": "📈 View Last Match & Card",
            "session.storyProgress": "Story Mode: {done} / {total} episodes cleared",
            "audio.title": "🔊 Audio Settings",
            "audio.master": "Master Volume",
            "audio.bgm": "Music (BGM)",
            "audio.voice": "Voices & Narrator",
            "audio.sfx": "Sound Effects (SFX)",
            "audio.narratorToggle": "Story Mode Narrator",
            "audio.ambientSynthToggle": "Procedural Ambient Synth (no MP3 fallback)",
            "audio.externalAudioToggle": "Use External Audio (MP3 in assets/audio/)",
            "audio.testLabel": "Test Track / Voice",
            "audio.testBgm": "🔊 Test BGM",
            "audio.testVoice": "🎙️ Test Announcer",
            "audio.muteBtn": "🔊 Sound",
            "audio.mutedBtn": "🔇 Muted",
            "audio.customSection": "Custom Sounds (SFX)",
            "audio.statusBgmReady": "Active BGM: {track}",
            "audio.statusBgmFallback": "Ambient fallback active (add .mp3 in assets/audio/bgm/)",
            "audio.statusBgmSilent": "Clean silence (no .mp3 in assets/audio/bgm/)",
            "audio.statusExternalDisabled": "External audio disabled (zero 404 • enable 'Use External Audio' after adding .mp3 files)",
            "audio.statusVoiceFallback": "Preview: add .mp3 in assets/audio/voice/ (clean fallback)",
            "portrait.title": "Rotate Phone to Landscape",
            "portrait.desc": "Dragon Arena 2D is built for landscape (horizontal) mode, giving full arena visibility and comfortable touch controls.",
            "portrait.btn": "⛶ Rotate / Fullscreen",
            "combat.comboBreaker": "COMBO BREAKER!",
            "combat.powerClash": "POWER CLASH!",
            "combat.powerClashWin": "CLASH WON!",
            "combat.beamClash": "BEAM CLASH!",
            "combat.beamClashPvp": "BEAM CLASH! P1 [{p1J}/{p1I}] vs P2 [{p2J}/{p2I}]!",
            "combat.beamClashSolo": "BEAM CLASH! MASH [{p1J}] OR [{p1I}]!",
            "combat.perfectParry": "PERFECT PARRY!",
            "combat.wishGranted": "WISH GRANTED!",
            "combat.wishSummon": "{dragon} SUMMONED! CHOOSE A WISH!",
            "combat.emptyCrate": "EMPTY!",
            "combat.fight": "FIGHT!",
            "combat.episodeFight": "EPISODE {num}: FIGHT!",
            "combat.objDone": "✅ OBJECTIVE COMPLETE!",
            "combat.trainingDone": "TRAINING COMPLETE! ✅",
            "hint.lowKi.touch": "⚡ Low energy! Hold the KI button to charge.",
            "hint.lowKi.kb": "⚡ Low energy! Hold [{key}] to charge Ki.",
            "hint.comboBreak.touch": "💨 Caught in a combo? Tap the L button to escape!",
            "hint.comboBreak.kb": "💨 Caught in a combo? Press [{key}] to Combo Break!",
            "hint.specialReady.touch": "💥 Energy ready! Tap I (Special) or hold I (Ultimate).",
            "hint.specialReady.kb": "💥 Energy ready! Tap [{key}] for Special or hold for Ultimate.",
            "hint.guardTip.touch": "🛡️ Hold DEF to guard — tap right on impact for a Perfect Parry!",
            "hint.guardTip.kb": "🛡️ Hold [{key}] to guard — tap right on impact for a Perfect Parry!",
            "race.saiyajin.name": "Saiyan",
            "race.saiyajin.passiveName": "Zenkai",
            "race.saiyajin.passiveDesc": "<50% HP: +6% Damage | <25% HP: +12% Damage & +15% Ki Charge speed.",
            "race.majin.name": "Majin",
            "race.majin.passiveName": "Regenerative Body",
            "race.majin.passiveDesc": "Regenerates HP (+2.0/s, max 20) after 2.8s without damage when Ki >30%. [K] Elastic Punch.",
            "race.namekuseijin.name": "Namekian",
            "race.namekuseijin.passiveName": "Namekian Regeneration",
            "race.namekuseijin.passiveDesc": "1×/match <35% HP: heals +12 HP and clears Guard Decay. [U] Grab has 1.35× reach.",
            "race.androide.name": "Android",
            "race.androide.passiveName": "Infinite Energy Reactor",
            "race.androide.passiveDesc": "Passively regenerates +4.8 Ki/s, guard blocks 80% damage, and immune to Ki drain.",
            "race.freeza.name": "Icejin / Frieza Clan",
            "race.freeza.passiveName": "Imperial Survival",
            "race.freeza.passiveDesc": "<25% HP takes -15% damage and survives lethal hit once at 1 HP. [K] Piercing Death Beam.",
            "race.humano.name": "Human",
            "race.humano.passiveName": "Technical Mastery",
            "race.humano.passiveDesc": "Z-Vanish [L] costs -15% Ki and Perfect Parry window extends to 180ms.",
            "race.demonio.name": "Demon",
            "race.demonio.passiveName": "Dark Energy",
            "race.demonio.passiveDesc": "4th hit J, U, and I corrupt enemy guard (-40% regen for 3.5s). [K] Dark Projectile.",
            "race.shin_jin.name": "Shin-jin / Kais",
            "race.shin_jin.passiveName": "Divine Serenity",
            "race.shin_jin.passiveDesc": "+15% Ki charge speed, immune to Solar Flare blind, and 1× <30% HP heals +10 HP.",
            "race.hakaishin.name": "God of Destruction",
            "race.hakaishin.passiveName": "Aura of Destruction",
            "race.hakaishin.passiveDesc": "+25% guard penetration on [I] and 4th hit J/U inflict Hakai Erosion (+8% dmg taken, 2.5s).",
            "race.anjo.name": "Angel",
            "race.anjo.passiveName": "Angelic Instinct",
            "race.anjo.passiveDesc": "Auto-dodges attacks while IDLE (-8 Ki, 1.8s CD) and Z-Vanish costs -20% Ki.",
            "race.tsufurujin.name": "Tuffle",
            "race.tsufurujin.passiveName": "Parasite & Saiyan Hatred",
            "race.tsufurujin.passiveDesc": "4th hit J, U, and I drain 8 Ki (+6 Ki) and deal +8% bonus damage against Saiyans.",
            "race.mutante_galactico.name": "Galactic Mutant",
            "race.mutante_galactico.passiveName": "Elite Formation",
            "race.mutante_galactico.passiveDesc": "+10% Ki charge with living ally and +8% damage after Z-Vanish [L] or Combo Cancel.",
            "race.dragao_maligno.name": "Shadow Dragon",
            "race.dragao_maligno.passiveName": "Negative Energy",
            "race.dragao_maligno.passiveDesc": "U and I apply -25% Ki charge (3s); immune to GT drain and +10% damage holding Dragon Balls.",
            "class.duelista.name": "DUELIST",
            "class.duelista.summary": "+13% Speed • +12% Combo Speed • -15% TP Cost • +15% post-TP & 4th J hit dmg",
            "class.guerreiro.name": "WARRIOR",
            "class.guerreiro.summary": "+10% Physical Dmg • +5% HP/DEF • +12% Combo Cancel [J→U/I] damage",
            "class.mago.name": "KI MAGE",
            "class.mago.summary": "+25% Energy Dmg • -20% Ki Cost • +12% Dmg >380px & Beam Clash boost",
            "class.juggernaut.name": "JUGGERNAUT",
            "class.juggernaut.summary": "+20% HP/DEF • +28% Physical Dmg • -30% [U] CD • Super Armor on [U] • +15% Slam",
            "class.tatico.name": "TACTICIAN",
            "class.tatico.summary": "+30% DEF Regen • -30% Parry CD • +14 Ki/+10 DEF on Parry • +25% post-Parry dmg",
            "comp.title": "📚 Dragon Arena Compendium",
            "comp.searchPlaceholder": "Search race, class, skill or fighter...",
            "comp.tab.races": "13 Races",
            "comp.tab.classes": "5 Classes",
            "comp.tab.mechanics": "Moves & Mechanics",
            "comp.tab.fighters": "Fighter Catalog",
            "comp.noResults": "No results found for \"{query}\".",
            "comp.race.passive": "Passive:",
            "comp.race.kType": "[K] Attack:",
            "comp.race.fighters": "Fighters ({count}):",
            "comp.class.bonus": "Situational Bonus:",
            "comp.fighter.spec": "Special [I]:",
            "comp.fighter.ult": "Ultimate [Hold I]:",
            "comp.fighter.trans": "Transf./Res. [O]:",
            "mech.comboJ.title": "Melee Combo (4 Hits)",
            "mech.comboJ.keys": "Key [J]",
            "mech.comboJ.desc": "Fast 4-hit melee chain. Hits 3 and 4 can cancel directly into Special [I] or Heavy [U]. Reaching 10 consecutive hits slams the opponent to the ground.",
            "mech.kiK.title": "Ki Blast / Racial Attack",
            "mech.kiK.keys": "Key [K]",
            "mech.kiK.desc": "Fires curving Ki blasts to pressure at range, or signature racial attacks: Elastic Punch (Majin), Death Beam (Icejin), Dark Orb (Demon), and Hakai Orb (God of Destruction).",
            "mech.heavyU.title": "Aerial Throw & Heavy Spin",
            "mech.heavyU.keys": "Key [U] (Tap / Hold)",
            "mech.heavyU.desc": "Tap up close (≤108px) for an Aerial Throw after a 110ms startup; at range or holding [U] unleashes Heavy Spin (-80 DEF) to shatter enemy guard.",
            "mech.specialI.title": "Special & Ultimate Techniques",
            "mech.specialI.keys": "Key [I] (Tap / Hold)",
            "mech.specialI.desc": "Tap [I] to fire your Special (Beam, Piercing, Barrage, or Slicing Disc). Hold [I] with 50+ Ki to charge your devastating Ultimate.",
            "mech.transformO.title": "Transformations & Resources",
            "mech.transformO.keys": "Key [O] (Tap / Hold + J/K/U/L)",
            "mech.transformO.desc": "Tap [O] to ascend or trigger unique tactical resources. Branched fighters hold [O] + J/K/U/L to pick forms or revert. Holding [O] on linear forms skips straight to Max Form (80 Ki).",
            "mech.fusionOQ.title": "Metamoru & Potara Fusions (2v2)",
            "mech.fusionOQ.keys": "Hold [O] + [Q]",
            "mech.fusionOQ.desc": "In simultaneous 2v2 battles with compatible pairs (e.g., Goku + Vegeta, Goten + Trunks), hold [O]+[Q] to fuse live into Gogeta, Vegito, Gotenks, or Fused Zamasu!",
            "mech.comboBreakL.title": "Z-Vanish, Dash & Combo Breaker",
            "mech.comboBreakL.keys": "Key [L]",
            "mech.comboBreakL.desc": "Tap [L] to Z-Vanish behind foes (12 Ki); hold to Dragon Dash; or tap [L] after taking 2+ combo hits (22 Ki) for a shockwave Combo Breaker.",
            "mech.powerClash.title": "Power Clash & Beam Clash",
            "mech.powerClash.keys": "[U] vs [U] / [I] vs [I]",
            "mech.powerClash.desc": "When two [U] attacks collide within 115px (Power Clash) or two beams [I] meet (Beam Clash), mash [J]/[K]/[U] or [J]/[I] to overwhelm and slam your rival!",
            "mech.perfectParry.title": "Guard & Perfect Parry",
            "mech.perfectParry.keys": "Key [L-Shift]",
            "mech.perfectParry.desc": "Holding blocks attacks (with gradual guard decay). Tapping Guard within 150ms of impact triggers a Perfect Parry, nullifying damage and restoring Ki/DEF.",
            "mech.kiDeflect.title": "Ki Deflect",
            "mech.kiDeflect.keys": "[L-Shift] on impact",
            "mech.kiDeflect.desc": "A Perfect Parry against incoming Ki blasts rebounds the projectile right back at the shooter at 2× speed and +25% damage!",
            "mech.dragonBalls.title": "Dragon Ball Rush 2.0",
            "mech.dragonBalls.keys": "Dragon Ball Mode / [J] [K] [U] Wish",
            "mech.dragonBalls.desc": "Smash crates and rocks (avoiding empty decoys!), follow Bulma's Radar, and gather all 7 Dragon Balls to summon Shenron or Porunga for 1 of 3 tactical wishes.",
            "select.saga.whatif": "✨ What If...?",
            "select.whatifNotice": "Non-Canon Fanbase Bonus Content — unlockable via achievements on Hard difficulty",
            "select.locked": "Locked 🔒",
            "comp.tab.whatif": "✨ What If...?",
            "story.saga_torneios.tab": "🏆 Tenkaichi Tournaments",
            "story.saga_torneios.title": "Tenkaichi Budokai Tournaments",
            "story.saga_torneios.sub": "Classic tournament finals with free Side A / Side B selection",
            "story.playAs": "Play as {name}",
            "story.sideA": "Side A",
            "story.sideB": "Side B",
            "whatif.unlock.zaiko_xicor": "Win on Hard with Goku (Super) or Gohan (Buu Saga)",
            "whatif.unlock.majin_broly": "Win on Hard with Broly or Vegeta (Cell/Buu Saga)",
            "whatif.unlock.goku_black_rose_kaioken": "Win on Hard with Goku Black",
            "whatif.unlock.gohan_ssj4_whatif": "Win on Hard with Gohan (Cell Saga) or Goku (GT)",
            "whatif.unlock.vegeta_ultra_ego": "Win on Hard with Vegeta (Super) or Beerus",
            "whatif.unlock.raditz_ssj": "Win on Hard with Raditz",
            "seal.bronze": "Bronze Seal (Easy)",
            "seal.prata": "Silver Seal (Medium)",
            "seal.ouro": "Gold Seal (Hard)",
            "seal.rubi": "Ruby Seal (Flawless Hard)",
            "combat.newSeal": "🏅 NEW SEAL: {seal}!",
            "combat.newUnlock": "✨ UNLOCKED: {name}!",
            "profile.title": "📊 Career Profile & Stats",
            "profile.careerTitle": "Unified Career & Highlights",
            "profile.recordsTitle": "All-Time Records",
            "profile.transferTitle": "Cross-Device Transfer (PC ↔ Mobile)",
            "profile.winRate": "Win Rate",
            "profile.bestStreak": "Best Win Streak",
            "profile.favFighter": "Favorite Fighter",
            "profile.lethalFighter": "Most Lethal (3+ matches)",
            "profile.favArena": "Favorite Arena",
            "profile.favMode": "Favorite Mode",
            "profile.archetype": "Player Archetype",
            "profile.sealsEarned": "Brotato Seals",
            "profile.whatIfProgress": "'What If...?' Roster",
            "profile.recMaxCombo": "Highest Combo",
            "profile.recFastKo": "Fastest K.O.",
            "profile.recParries": "Perfect Parries",
            "profile.recClashes": "Beam Clashes Won",
            "profile.recFusions": "Fusions Triggered",
            "profile.recWishes": "Dragon Wishes",
            "profile.arch.brawler": "Close-Quarters Brawler",
            "profile.arch.kiMaster": "Ki & Beam Master",
            "profile.arch.guardian": "Defensive Wall",
            "profile.arch.hunter": "Dragon Ball Hunter",
            "profile.arch.balanced": "All-Round Martial Artist",
            "profile.noneYet": "None yet",
            "profile.codeHint": "Copy this compact code and paste it on another device (PC ↔ Mobile) to transfer seals, unlocks, records, and Story progress.",
            "profile.copyCode": "📋 Copy Code",
            "profile.importCode": "📥 Paste / Import Code",
            "profile.codePlaceholder": "Paste your DA-PROFILE-... code here to import",
            "profile.exportJson": "💾 Export Profile (.json)",
            "profile.importJson": "📂 Import (.json)",
            "profile.freeModeOn": "🔓 Unlock 'What If...?' Roster (Free Mode)",
            "profile.freeModeOff": "🔒 Re-enable Achievement Locks",
            "profile.codeCopied": "DA-PROFILE code copied!",
            "profile.codeImported": "Profile imported successfully!",
            "profile.codeInvalid": "Invalid or corrupted profile code.",
            "online.title": "🌐 Online Lobby (P2P WebRTC)",
            "online.createTitle": "⚡ Create New Room",
            "online.createDesc": "Pick a mode, generate a 5-letter room code, and send the invite link to your friend.",
            "online.mode1v1": "⚔️ 1v1 Online",
            "online.mode2v2": "👥 2v2 Co-op Online",
            "online.createBtn": "⚡ Create Online Room",
            "online.joinTitle": "🔗 Join a Room",
            "online.joinDesc": "Enter the 5-character code sent by the host or open a ?room=XXXXX invite link.",
            "online.codePlaceholder": "CODE (5 CHARS)",
            "online.joinBtn": "🔗 Join Room",
            "online.roomCodeLabel": "Room Code",
            "online.copyInviteBtn": "📋 Copy Invite Link",
            "online.inviteCopied": "Invite link copied!",
            "online.hostPanel": "👑 Host (P1)",
            "online.guestPanel": "🎮 Guest (P2)",
            "online.youTag": "YOU",
            "online.sagaFilter": "Saga",
            "online.fighterLabel": "Fighter",
            "online.randomBtn": "🎲 Random",
            "online.rulesTitle": "⚙️ Match Rules (Host Only)",
            "online.ruleMode": "Mode",
            "online.ruleArena": "Arena",
            "online.ruleHpBars": "HP Bars",
            "online.ruleTimer": "Timer",
            "online.ruleDrops": "Drops",
            "online.ruleDiff": "CPU Difficulty (2v2)",
            "online.readyBtn": "✅ I'm Ready!",
            "online.unreadyBtn": "↩️ Cancel Ready",
            "online.readyBadge": "✅ READY!",
            "online.pickingBadge": "⏳ Picking...",
            "online.waitingGuestBadge": "⏳ Waiting for Guest...",
            "online.startBtn": "⚔️ START ONLINE BATTLE!",
            "online.waitingHostStart": "Waiting for Host to start the battle...",
            "online.leaveBtn": "🚪 Leave Room",
            "online.rematchBtn": "🔄 Online Rematch",
            "online.returnLobbyBtn": "🚪 Back to Online Lobby",
            "online.status.offline": "Offline",
            "online.status.creating": "Creating room...",
            "online.status.waiting": "Waiting for guest...",
            "online.status.connecting": "Connecting to room...",
            "online.status.connected": "Connected",
            "online.status.disconnected": "Disconnected",
            "online.status.error": "Connection error",
            "online.unavailable": "PeerJS unavailable (check internet connection to play online).",
            "online.invalidCode": "Enter a valid 5-character room code.",
            "online.rematchPending": "Requesting rematch from partner...",
            "cloud.sectionTitle": "☁️ Cross-Device Cloud (Optional)",
            "cloud.syncTitle": "Cloud Sync",
            "cloud.guestBadge": "Guest Mode (Offline)",
            "cloud.connectedBadge": "☁️ Connected",
            "cloud.guestHint": "Local Guest Mode Active — use the Profile Code above or configure your Supabase keys in dados.js to auto-sync between PC and mobile.",
            "cloud.emailPlaceholder": "Your email",
            "cloud.passwordPlaceholder": "Your password (min. 6 chars)",
            "cloud.signInBtn": "Sign In",
            "cloud.signUpBtn": "Create Account",
            "cloud.signOutBtn": "🚪 Sign Out",
            "cloud.syncNowBtn": "🔄 Sync Now",
            "cloud.connectedAs": "Signed in as: {email}",
            "cloud.lastSync": "Last sync: {time}",
            "cloud.neverSynced": "Not synced yet",
            "cloud.statusSyncing": "Syncing with cloud...",
            "cloud.statusSynced": "Profile synced successfully!",
            "cloud.statusSignedIn": "Signed in successfully!",
            "cloud.statusSignedUp": "Account created! Check your email if confirmation is enabled.",
            "cloud.statusSignedOut": "Signed out. Your local progress remains safely saved.",
            "cloud.errInvalidCreds": "Enter a valid email and password with at least 6 characters.",
            "cloud.errGeneric": "Could not reach the cloud. Local mode preserved."
        }
    };

    function normalizeLanguage(lang) {
        if (!lang) return "pt-BR";
        const lower = String(lang).trim().toLowerCase();
        if (lower === "en" || lower.startsWith("en-")) return "en";
        return "pt-BR";
    }

    function detectInitialLanguage() {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
                if (saved === "en" || saved === "pt-BR") return saved;
            }
        } catch (err) {
            // Ignora erro de localStorage
        }
        try {
            if (typeof navigator !== "undefined") {
                const navLang = String(navigator.language || navigator.userLanguage || "pt-BR").toLowerCase();
                return navLang.startsWith("pt") ? "pt-BR" : "en";
            }
        } catch (err) {
            // Fallback seguro
        }
        return "pt-BR";
    }

    let currentLanguage = detectInitialLanguage();

    function getLanguage() {
        return currentLanguage;
    }

    function t(key, vars = null) {
        const dict = IDIOMAS[currentLanguage] || IDIOMAS["pt-BR"];
        let str = (dict && Object.prototype.hasOwnProperty.call(dict, key))
            ? dict[key]
            : (IDIOMAS["pt-BR"] && Object.prototype.hasOwnProperty.call(IDIOMAS["pt-BR"], key)
                ? IDIOMAS["pt-BR"][key]
                : String(key));
        if (vars && typeof vars === "object") {
            for (const [k, v] of Object.entries(vars)) {
                str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v !== undefined && v !== null ? v : ""));
            }
        }
        return str;
    }

    function applyTranslations(rootEl) {
        if (typeof document === "undefined") return;
        const scope = rootEl || document;
        try {
            if (scope === document && document.documentElement) {
                document.documentElement.lang = currentLanguage;
            }
            if (scope === document) {
                document.title = t("app.title");
            }
            if (typeof scope.querySelectorAll === "function") {
                scope.querySelectorAll("[data-i18n]").forEach((el) => {
                    const key = el.getAttribute("data-i18n");
                    if (key) el.textContent = t(key);
                });
                scope.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
                    const key = el.getAttribute("data-i18n-placeholder");
                    if (key) el.setAttribute("placeholder", t(key));
                });
                scope.querySelectorAll("[data-i18n-title]").forEach((el) => {
                    const key = el.getAttribute("data-i18n-title");
                    if (key) el.setAttribute("title", t(key));
                });
            }
        } catch (err) {
            // Ignora em ambientes headless sem DOM completo
        }
    }

    function setLanguage(lang) {
        currentLanguage = normalizeLanguage(lang);
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                window.localStorage.setItem(LANG_STORAGE_KEY, currentLanguage);
            }
        } catch (err) {
            // Ignora erro de localStorage
        }
        applyTranslations();
        if (typeof DA.onLanguageChange === "function") {
            try {
                DA.onLanguageChange(currentLanguage);
            } catch (err) {
                // Ignora erro de callback
            }
        }
        return currentLanguage;
    }

    // ==========================================
    // 5B. PERFIL ÚNICO DE CARREIRA, SELOS BROTATO & E SE...? (v16.3b)
    // ==========================================
    const PROFILE_STORAGE_KEY = "da_profile_v1";
    const SEAL_ORDER = { bronze: 1, prata: 2, ouro: 3, rubi: 4 };

    function createEmptyProfile() {
        return {
            version: 1,
            updatedAt: null,
            totalMatches: 0,
            wins: 0,
            losses: 0,
            curStreak: 0,
            bestStreak: 0,
            fighters: {},
            arenas: {},
            modes: {},
            seals: {},
            whatIfUnlocks: {},
            whatIfFreeMode: false,
            style: {
                physDmg: 0,
                kiDmg: 0,
                parries: 0,
                deflects: 0,
                balls: 0
            },
            records: {
                maxCombo: 0,
                fastestWinSec: null,
                perfectParriesTotal: 0,
                beamClashesWon: 0,
                fusionsTotal: 0,
                wishesTotal: 0
            }
        };
    }

    function sanitizeProfile(raw) {
        const base = createEmptyProfile();
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
        base.updatedAt = typeof raw.updatedAt === "string" ? raw.updatedAt : null;
        base.totalMatches = Math.max(0, Math.floor(Number(raw.totalMatches) || 0));
        base.wins = Math.max(0, Math.floor(Number(raw.wins) || 0));
        base.losses = Math.max(0, Math.floor(Number(raw.losses) || 0));
        base.curStreak = Math.max(0, Math.floor(Number(raw.curStreak) || 0));
        base.bestStreak = Math.max(base.curStreak, Math.floor(Number(raw.bestStreak) || 0));
        base.whatIfFreeMode = Boolean(raw.whatIfFreeMode);

        if (raw.fighters && typeof raw.fighters === "object" && !Array.isArray(raw.fighters)) {
            for (const [fid, st] of Object.entries(raw.fighters)) {
                if (!st || typeof st !== "object") continue;
                base.fighters[fid] = {
                    played: Math.max(0, Math.floor(Number(st.played) || 0)),
                    wins: Math.max(0, Math.floor(Number(st.wins) || 0)),
                    dmg: Math.max(0, Math.round(Number(st.dmg) || 0))
                };
            }
        }
        if (raw.arenas && typeof raw.arenas === "object" && !Array.isArray(raw.arenas)) {
            for (const [aid, cnt] of Object.entries(raw.arenas)) {
                const n = Math.max(0, Math.floor(Number(cnt) || 0));
                if (n > 0) base.arenas[aid] = n;
            }
        }
        if (raw.modes && typeof raw.modes === "object" && !Array.isArray(raw.modes)) {
            for (const [mid, cnt] of Object.entries(raw.modes)) {
                const n = Math.max(0, Math.floor(Number(cnt) || 0));
                if (n > 0) base.modes[mid] = n;
            }
        }
        if (raw.seals && typeof raw.seals === "object" && !Array.isArray(raw.seals)) {
            for (const [fid, s] of Object.entries(raw.seals)) {
                if (SEAL_ORDER[s]) base.seals[fid] = s;
            }
        }
        if (raw.whatIfUnlocks && typeof raw.whatIfUnlocks === "object" && !Array.isArray(raw.whatIfUnlocks)) {
            for (const [cid, val] of Object.entries(raw.whatIfUnlocks)) {
                if (val) base.whatIfUnlocks[cid] = true;
            }
        }
        if (raw.style && typeof raw.style === "object") {
            base.style.physDmg = Math.max(0, Math.round(Number(raw.style.physDmg) || 0));
            base.style.kiDmg = Math.max(0, Math.round(Number(raw.style.kiDmg) || 0));
            base.style.parries = Math.max(0, Math.floor(Number(raw.style.parries) || 0));
            base.style.deflects = Math.max(0, Math.floor(Number(raw.style.deflects) || 0));
            base.style.balls = Math.max(0, Math.floor(Number(raw.style.balls) || 0));
        }
        if (raw.records && typeof raw.records === "object") {
            base.records.maxCombo = Math.max(0, Math.floor(Number(raw.records.maxCombo) || 0));
            const fast = Number(raw.records.fastestWinSec);
            base.records.fastestWinSec = (Number.isFinite(fast) && fast > 0) ? Number(fast.toFixed(1)) : null;
            base.records.perfectParriesTotal = Math.max(0, Math.floor(Number(raw.records.perfectParriesTotal) || 0));
            base.records.beamClashesWon = Math.max(0, Math.floor(Number(raw.records.beamClashesWon) || 0));
            base.records.fusionsTotal = Math.max(0, Math.floor(Number(raw.records.fusionsTotal) || 0));
            base.records.wishesTotal = Math.max(0, Math.floor(Number(raw.records.wishesTotal) || 0));
        }
        return base;
    }

    let careerProfileCache = null;

    function loadCareerProfile() {
        let loaded = createEmptyProfile();
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
                if (raw) {
                    loaded = sanitizeProfile(JSON.parse(raw));
                }
            }
        } catch (err) {
            loaded = createEmptyProfile();
        }
        careerProfileCache = loaded;
        evaluateWhatIfUnlocks(careerProfileCache);
        return careerProfileCache;
    }

    function saveCareerProfile(profileObj) {
        const clean = sanitizeProfile(profileObj || careerProfileCache || createEmptyProfile());
        clean.updatedAt = new Date().toISOString();
        careerProfileCache = clean;
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(clean));
            }
        } catch (err) {
            // Ignora falha de localStorage
        }
        return clean;
    }

    function getCareerProfile() {
        if (!careerProfileCache) return loadCareerProfile();
        return careerProfileCache;
    }

    function evaluateWhatIfUnlocks(profileObj) {
        const prof = profileObj || getCareerProfile();
        if (!prof.whatIfUnlocks) prof.whatIfUnlocks = {};
        const newlyUnlocked = [];
        for (const ch of PERSONAGENS) {
            if (!ch || !ch.whatIf || prof.whatIfUnlocks[ch.id]) continue;
            const rule = ch.unlockRule;
            if (!rule || !Array.isArray(rule.anyIds)) continue;
            const ok = rule.anyIds.some((reqId) => {
                const seal = prof.seals && prof.seals[reqId];
                return seal && (SEAL_ORDER[seal] || 0) >= 3; // ouro ou rubi (Difícil)
            });
            if (ok) {
                prof.whatIfUnlocks[ch.id] = true;
                newlyUnlocked.push(ch.id);
            }
        }
        return newlyUnlocked;
    }

    function isFighterUnlocked(charId) {
        const ch = typeof charId === "object" ? charId : getPersonagemById(charId);
        if (!ch || !ch.whatIf) return true;
        const prof = getCareerProfile();
        return Boolean(prof.whatIfFreeMode || (prof.whatIfUnlocks && prof.whatIfUnlocks[ch.id]));
    }

    function getFighterSeal(charId) {
        const prof = getCareerProfile();
        return (prof.seals && prof.seals[charId]) || null;
    }

    function toggleWhatIfFreeMode(forceVal) {
        const prof = getCareerProfile();
        prof.whatIfFreeMode = typeof forceVal === "boolean" ? forceVal : !prof.whatIfFreeMode;
        saveCareerProfile(prof);
        return prof.whatIfFreeMode;
    }

    function recordProfileMatch(summary) {
        if (!summary || typeof summary !== "object") return null;
        const prof = getCareerProfile();
        const charId = summary.charId || "goku_fim";
        const arenaId = summary.arenaId || "tenkaichi";
        const modeKey = summary.modeKey || "P1_VS_CPU";
        const won = Boolean(summary.won);

        prof.totalMatches += 1;
        if (won) {
            prof.wins += 1;
            prof.curStreak += 1;
            if (prof.curStreak > prof.bestStreak) prof.bestStreak = prof.curStreak;
        } else {
            prof.losses += 1;
            prof.curStreak = 0;
        }

        if (!prof.fighters[charId]) prof.fighters[charId] = { played: 0, wins: 0, dmg: 0 };
        prof.fighters[charId].played += 1;
        if (won) prof.fighters[charId].wins += 1;
        prof.fighters[charId].dmg += Math.max(0, Math.round(Number(summary.totalDmg) || 0));

        prof.arenas[arenaId] = (prof.arenas[arenaId] || 0) + 1;
        prof.modes[modeKey] = (prof.modes[modeKey] || 0) + 1;

        prof.style.physDmg += Math.max(0, Math.round(Number(summary.physDmg) || 0));
        prof.style.kiDmg += Math.max(0, Math.round(Number(summary.kiDmg) || 0));
        prof.style.parries += Math.max(0, Math.floor(Number(summary.parries) || 0));
        prof.style.deflects += Math.max(0, Math.floor(Number(summary.deflects) || 0));
        prof.style.balls += Math.max(0, Math.floor(Number(summary.balls) || 0));

        const combo = Math.max(0, Math.floor(Number(summary.maxCombo) || 0));
        if (combo > prof.records.maxCombo) prof.records.maxCombo = combo;
        if (won) {
            const dur = Number(summary.durationSec);
            if (Number.isFinite(dur) && dur > 0.2 && (prof.records.fastestWinSec === null || dur < prof.records.fastestWinSec)) {
                prof.records.fastestWinSec = Number(dur.toFixed(1));
            }
        }
        prof.records.perfectParriesTotal += Math.max(0, Math.floor(Number(summary.parries) || 0));
        prof.records.beamClashesWon += Math.max(0, Math.floor(Number(summary.beamClashesWon) || 0));
        prof.records.fusionsTotal += Math.max(0, Math.floor(Number(summary.fusionsTotal) || 0));
        prof.records.wishesTotal += Math.max(0, Math.floor(Number(summary.wishesTotal) || 0));

        let newSeal = null;
        if (won && summary.eligibleForSeal) {
            const d = clamp(Math.round(Number(summary.diff) || 2), 1, 3);
            const candidate = d >= 3 ? (summary.lostZeroBars ? "rubi" : "ouro") : (d === 2 ? "prata" : "bronze");
            const prevSeal = prof.seals[charId] || null;
            if ((SEAL_ORDER[candidate] || 0) > (SEAL_ORDER[prevSeal] || 0)) {
                prof.seals[charId] = candidate;
                newSeal = candidate;
            }
        }

        const newUnlocks = evaluateWhatIfUnlocks(prof);
        saveCareerProfile(prof);
        return { newSeal, newUnlocks, profile: prof };
    }

    function getProfileSummary() {
        const prof = getCareerProfile();
        const winRatePct = prof.totalMatches > 0 ? Math.round((prof.wins / prof.totalMatches) * 100) : 0;

        let favFighter = null;
        let favPlayed = 0;
        let lethalFighter = null;
        let lethalRate = -1;
        for (const [fid, st] of Object.entries(prof.fighters || {})) {
            if (st.played > favPlayed) {
                favPlayed = st.played;
                favFighter = { id: fid, played: st.played, wins: st.wins };
            }
            if (st.played >= 3) {
                const rate = Math.round((st.wins / st.played) * 100);
                if (rate > lethalRate || (rate === lethalRate && lethalFighter && st.played > lethalFighter.played)) {
                    lethalRate = rate;
                    lethalFighter = { id: fid, played: st.played, wins: st.wins, rate };
                }
            }
        }

        let favArena = null;
        let favArenaCnt = 0;
        for (const [aid, cnt] of Object.entries(prof.arenas || {})) {
            if (cnt > favArenaCnt) {
                favArenaCnt = cnt;
                favArena = { id: aid, count: cnt };
            }
        }

        let favMode = null;
        let favModeCnt = 0;
        for (const [mid, cnt] of Object.entries(prof.modes || {})) {
            if (cnt > favModeCnt) {
                favModeCnt = cnt;
                favMode = { id: mid, count: cnt };
            }
        }

        const st = prof.style || {};
        let archetypeKey = "profile.arch.balanced";
        if (st.balls >= 14 && (st.balls * 25) >= Math.max(st.physDmg, st.kiDmg) * 0.25) {
            archetypeKey = "profile.arch.hunter";
        } else if ((st.parries + st.deflects) >= 10 && (st.parries + st.deflects) * 45 >= Math.max(st.physDmg, st.kiDmg) * 0.45) {
            archetypeKey = "profile.arch.guardian";
        } else if (st.physDmg > st.kiDmg * 1.25 && st.physDmg > 0) {
            archetypeKey = "profile.arch.brawler";
        } else if (st.kiDmg > st.physDmg * 1.25 && st.kiDmg > 0) {
            archetypeKey = "profile.arch.kiMaster";
        }

        const totalWhatIf = PERSONAGENS.filter((p) => p && p.whatIf).length;
        const whatIfUnlockedCount = PERSONAGENS.filter((p) => p && p.whatIf && (prof.whatIfUnlocks && prof.whatIfUnlocks[p.id])).length;
        const sealsCount = Object.keys(prof.seals || {}).length;

        return {
            profile: prof,
            winRatePct,
            favFighter,
            lethalFighter,
            favArena,
            favMode,
            archetypeKey,
            sealsCount,
            whatIfUnlockedCount,
            totalWhatIf
        };
    }

    function encodeUtf8Base64(str) {
        try {
            if (typeof TextEncoder !== "undefined" && typeof btoa === "function") {
                const bytes = new TextEncoder().encode(str);
                let bin = "";
                for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
                return btoa(bin);
            }
        } catch (err) {
            // fallback abaixo
        }
        if (typeof Buffer !== "undefined") {
            return Buffer.from(str, "utf8").toString("base64");
        }
        return btoa(unescape(encodeURIComponent(str)));
    }

    function decodeUtf8Base64(b64) {
        try {
            if (typeof TextDecoder !== "undefined" && typeof atob === "function") {
                const bin = atob(b64);
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                return new TextDecoder().decode(bytes);
            }
        } catch (err) {
            // fallback abaixo
        }
        if (typeof Buffer !== "undefined") {
            return Buffer.from(b64, "base64").toString("utf8");
        }
        return decodeURIComponent(escape(atob(b64)));
    }

    function exportProfileCode() {
        const prof = getCareerProfile();
        const storyCe = (gameState.story && gameState.story.completedEpisodes) || {};
        const storyCd = (gameState.story && gameState.story.completedDifficulties) || {};
        const payload = {
            v: 1,
            p: prof,
            s: { ce: storyCe, cd: storyCd }
        };
        return "DA-PROFILE-" + encodeUtf8Base64(JSON.stringify(payload));
    }

    function importProfileCode(codeStr) {
        try {
            const raw = String(codeStr || "").trim();
            if (!raw.startsWith("DA-PROFILE-")) {
                return { ok: false, error: "invalid_prefix" };
            }
            const jsonText = decodeUtf8Base64(raw.slice("DA-PROFILE-".length).trim());
            const parsed = JSON.parse(jsonText);
            if (!parsed || typeof parsed !== "object" || !parsed.p) {
                return { ok: false, error: "invalid_payload" };
            }
            const savedProf = saveCareerProfile(sanitizeProfile(parsed.p));
            if (parsed.s && gameState.story) {
                if (parsed.s.ce && typeof parsed.s.ce === "object" && !Array.isArray(parsed.s.ce)) {
                    gameState.story.completedEpisodes = parsed.s.ce;
                }
                if (parsed.s.cd && typeof parsed.s.cd === "object" && !Array.isArray(parsed.s.cd)) {
                    gameState.story.completedDifficulties = sanitizeCompletedDifficulties(parsed.s.cd);
                }
                saveStoryProgress();
            }
            return { ok: true, profile: savedProf };
        } catch (err) {
            return { ok: false, error: err && err.message ? err.message : "decode_error" };
        }
    }

    function exportProfileJSON() {
        const prof = getCareerProfile();
        return JSON.stringify({
            version: 1,
            versao: CONFIG.VERSAO,
            exportedAt: new Date().toISOString(),
            profile: prof,
            story: {
                storyDifficulty: normalizeStoryDifficulty(gameState.story ? gameState.story.storyDifficulty : "RECOMENDADO"),
                completedEpisodes: (gameState.story && gameState.story.completedEpisodes) || {},
                completedDifficulties: sanitizeCompletedDifficulties(gameState.story ? gameState.story.completedDifficulties : {})
            }
        }, null, 2);
    }

    function importProfileJSON(jsonText) {
        try {
            const parsed = JSON.parse(String(jsonText || ""));
            if (!parsed || typeof parsed !== "object" || !parsed.profile) return false;
            saveCareerProfile(sanitizeProfile(parsed.profile));
            if (parsed.story && gameState.story) {
                if (parsed.story.completedEpisodes && typeof parsed.story.completedEpisodes === "object") {
                    gameState.story.completedEpisodes = parsed.story.completedEpisodes;
                }
                if (parsed.story.completedDifficulties && typeof parsed.story.completedDifficulties === "object") {
                    gameState.story.completedDifficulties = sanitizeCompletedDifficulties(parsed.story.completedDifficulties);
                }
                if (parsed.story.storyDifficulty) {
                    gameState.story.storyDifficulty = normalizeStoryDifficulty(parsed.story.storyDifficulty);
                }
                saveStoryProgress();
            }
            return true;
        } catch (err) {
            return false;
        }
    }

    const CLOUD_CONFIG_STORAGE_KEY = "da_cloud_cfg_v1";
    const baseCloudCfg = (typeof window !== "undefined" && window.DA_CLOUD_CONFIG && typeof window.DA_CLOUD_CONFIG === "object")
        ? window.DA_CLOUD_CONFIG
        : { url: "https://mdtriwsezbgdibbcxvtv.supabase.co", anonKey: "sb_publishable_PqwHIsOtELTmw5ncltIqlg_QTB6yiua", telemetryEnabled: true };
    const resolvedCloudCfg = {
        url: typeof baseCloudCfg.url === "string" ? baseCloudCfg.url.trim() : "",
        anonKey: typeof baseCloudCfg.anonKey === "string" ? baseCloudCfg.anonKey.trim() : "",
        telemetryEnabled: baseCloudCfg.telemetryEnabled !== false
    };
    try {
        if (typeof window !== "undefined" && window.localStorage) {
            const rawCloudCfg = window.localStorage.getItem(CLOUD_CONFIG_STORAGE_KEY);
            if (rawCloudCfg) {
                const parsedCloud = JSON.parse(rawCloudCfg);
                if (parsedCloud && typeof parsedCloud === "object") {
                    if (typeof parsedCloud.url === "string" && parsedCloud.url.trim()) {
                        resolvedCloudCfg.url = parsedCloud.url.trim();
                    }
                    if (typeof parsedCloud.anonKey === "string" && parsedCloud.anonKey.trim()) {
                        resolvedCloudCfg.anonKey = parsedCloud.anonKey.trim();
                    }
                    if (typeof parsedCloud.telemetryEnabled === "boolean") {
                        resolvedCloudCfg.telemetryEnabled = parsedCloud.telemetryEnabled;
                    }
                }
            }
        }
    } catch (err) {
        // Ignora indisponibilidade de localStorage
    }
    if (typeof window !== "undefined") {
        window.DA_CLOUD_CONFIG = resolvedCloudCfg;
    }

    loadCareerProfile();

    // ==========================================
    // 6. EXPOSIÇÃO NO NAMESPACE GLOBAL
    // ==========================================
    Object.assign(DA, {
        CLOUD_CONFIG_STORAGE_KEY,
        ESTADOS,
        ESTADO_LABEL,
        HABILIDADES,
        RACAS,
        CLASSES,
        ARENAS,
        PERSONAGENS,
        CONFIG,
        DROPS_ARENA,
        COMBO_STEPS,
        PESADOS_U,
        MODIFICADORES,
        PERFIL_PERSONAGEM,
        TRANSFORMACOES_E_RECURSOS,
        FUSOES,
        STORY_SAGAS,
        STORY_SCENES,
        BGM_TRACKS,
        VOICE_CLIPS,
        TRAINING_CATEGORIES,
        IDIOMAS,
        LANG_STORAGE_KEY,
        getLanguage,
        setLanguage,
        t,
        applyTranslations,
        PROFILE_STORAGE_KEY,
        SEAL_ORDER,
        createEmptyProfile,
        loadCareerProfile,
        saveCareerProfile,
        getCareerProfile,
        isFighterUnlocked,
        getFighterSeal,
        toggleWhatIfFreeMode,
        evaluateWhatIfUnlocks,
        recordProfileMatch,
        getProfileSummary,
        exportProfileCode,
        importProfileCode,
        exportProfileJSON,
        importProfileJSON,
        resetSessionScore,
        CONTROL_STORAGE_KEY,
        CONTROL_ACTION_KEYS,
        CONTROL_ACTION_META,
        CONTROL_PRESETS,
        loadControlBindings,
        saveControlBindings,
        getControlBindings,
        applyControlPreset,
        setCustomKeyBinding,
        formatKeyLabel,
        getPlayerControlLabels,
        TOUCH_STORAGE_KEY,
        TOUCH_DEFAULTS,
        detectTouchDevice,
        loadTouchSettings,
        applyTouchSettingsToDOM,
        getTouchSettings,
        saveTouchSettings,
        isTouchControlsActive,
        canvas,
        ctx,
        controlsPanel,
        controlsToggleHint,
        gameState,
        clamp,
        lerp,
        normalizeAngle,
        drawRoundedRectPath,
        pointToSegmentDist,
        getPersonagemById,
        getHabilidade,
        getPesadoUConfig,
        getCharacterProfile,
        getStorySaga,
        getStoryEpisode,
        isStoryEpisodeUnlocked,
        loadStorySave,
        saveStoryProgress,
        exportStorySaveJSON,
        importStorySaveJSON,
        resetStorySave,
        createEmptyStats,
        createEmptyTournamentState,
        createEmptyFusionTeamState,
        createEmptyFusionState,
        createEmptyDbWishState,
        isVillainOrBoss,
        logBattleEvent,
        recordHpSnapshot,
        exportMatchCSV,
        exportMatchJSON,
        serializeMatchState,
        createFighter,
        getMatchHpBars,
        computeMatchTimerForBars,
        getActiveFighters,
        getLivingFighters,
        getEnemiesOf,
        getAlliesOf,
        getOpponent,
        cycleTargetLock,
        getFusionPartner,
        getAvailableFusions,
        generateScenery,
        resetMatch,
        queueOnlineSfx: function queueOnlineSfx(sfxKey, opts) {
            if (!sfxKey) return false;
            const net = DA.net;
            if (net && net.status === "connected" && net.role === "host" && typeof net.queueSfx === "function") {
                return net.queueSfx(sfxKey, opts);
            }
            return false;
        }
    });
    DA.debugOverlay = DA.debugOverlay || { hitboxes: false, aiTracer: false };
})();