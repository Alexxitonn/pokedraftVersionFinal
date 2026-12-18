export const SAVE_KEY_PREFIX = "pokedraft_fc_v1_";
export const DEX_KEY = "pokedraft_fc_dex_v1";

export const FORMATIONS = {
  "4-3-3": ["POR", "LI", "DFC", "DFC", "LD", "MC", "MC", "MC", "EI", "DEL", "ED"],
  "4-4-2": ["POR", "LI", "DFC", "DFC", "LD", "EI", "MC", "MC", "ED", "DEL", "DEL"],
  "4-2-3-1": ["POR", "LI", "DFC", "DFC", "LD", "MC", "MC", "EI", "MC", "ED", "DEL"],
  "3-4-3": ["POR", "DFC", "DFC", "DFC", "LI", "MC", "MC", "LD", "EI", "DEL", "ED"],
  "5-3-2": ["POR", "LI", "DFC", "DFC", "DFC", "LD", "MC", "MC", "MC", "DEL", "DEL"]
};

export const LINKS = {
  "4-3-3": [
    [0, 2], [1, 2], [2, 3], [3, 4],
    [1, 5], [2, 5], [2, 6], [3, 6], [3, 7], [4, 7],
    [5, 6], [6, 7],
    [5, 8], [6, 9], [7, 10], [8, 9], [9, 10]
  ],
  "4-4-2": [
    [0, 2], [1, 2], [2, 3], [3, 4],
    [1, 5], [2, 6], [3, 7], [4, 8],
    [5, 6], [6, 7], [7, 8],
    [6, 9], [7, 10], [9, 10]
  ],
  "4-2-3-1": [
    [0, 2], [1, 2], [2, 3], [3, 4],
    [2, 5], [3, 6], [5, 6],
    [5, 7], [5, 8], [6, 8], [6, 9],
    [7, 8], [8, 9], [8, 10]
  ],
  "3-4-3": [
    [0, 2], [1, 2], [2, 3],
    [1, 4], [2, 5], [3, 6], [3, 7],
    [4, 5], [5, 6], [6, 7],
    [4, 8], [5, 9], [6, 9], [7, 10], [8, 9], [9, 10]
  ],
  "5-3-2": [
    [0, 2], [1, 2], [2, 3], [3, 4], [4, 5],
    [2, 6], [3, 7], [4, 8],
    [6, 7], [7, 8],
    [6, 9], [7, 9], [8, 10], [9, 10]
  ]
};

export const TYPE_ES = {
  normal: "NOR", fire: "FUE", water: "AGU", grass: "PLA", electric: "ELE",
  ice: "HIE", fighting: "LUC", poison: "VEN", ground: "TIE", flying: "VOL",
  psychic: "PSI", bug: "BIC", rock: "ROC", ghost: "FAN", dragon: "DRA",
  dark: "SIN", steel: "ACE", fairy: "HAD"
};

export const PACKS = [
  { id: "bronce", name: "Sobre Bronce", tier: "bro", cost: 1100000, godChance: 0.002 },
  { id: "oro", name: "Sobre Oro", tier: "oro", cost: 2650000, godChance: 0.008 },
  { id: "epico", name: "Sobre Épico", tier: "epi", cost: 5200000, godChance: 0.018 }
];

export const CONSUMABLES = [
  { key: "rit", name: "Carburante", stat: "RIT", cost: 650000 },
  { key: "tir", name: "Proteína", stat: "TIR", cost: 650000 },
  { key: "pas", name: "Calcio", stat: "PAS", cost: 650000 },
  { key: "reg", name: "Zinc", stat: "REG", cost: 650000 },
  { key: "def", name: "Hierro", stat: "DEF", cost: 650000 },
  { key: "fis", name: "Más PS", stat: "FIS", cost: 650000 }
];

export const CITIES = [
  "Azulona", "Plateada", "Celeste", "Carmín", "Azafrán", "Fucsia", "Canela",
  "Cerezo", "Violeta", "Olivo", "Iris", "Caoba", "Endrino", "Petalburgo",
  "Férrica", "Calagua", "Arrecípolis", "Jubileo", "Canal", "Ciudad Pirita"
];

export const NATIONALITIES = [
  { name: "Kanto", flag: "🔴" },
  { name: "Johto", flag: "🟡" },
  { name: "Hoenn", flag: "🟢" },
  { name: "Sinnoh", flag: "🔵" },
  { name: "Teselia", flag: "⚫" },
  { name: "Kalos", flag: "🟣" },
  { name: "Alola", flag: "🌺" }
];

export const LEAGUES = [
  { name: "Liga Pokémon de Kanto", teams: CITIES }
];

export const TOURNAMENTS = [
  { name: "Copa Índigo", prize: 3600000, rivalBase: 76 },
  { name: "Liga Campeones Poké", prize: 6800000, rivalBase: 85 }
];

