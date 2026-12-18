import { FORMATIONS, LINKS, TYPE_ES } from "./config.js";
import { state, POKEDEX } from "./state.js";

export const POKEMON_CACHE = window.POKEMON_CACHE || {};
window.POKEMON_CACHE = POKEMON_CACHE;

function pdNormalizeTypes(raw, fallback = ["normal"]) {
  if (!Array.isArray(raw)) return fallback;
  const list = raw
    .map(t => (typeof t === "string" ? t : (t?.type?.name ?? t?.name ?? "")))
    .map(t => String(t).toLowerCase().trim())
    .filter(Boolean);
  return list.length ? [...new Set(list)] : fallback;
}

const STAGE1_POOL = [
  1, 4, 7, 10, 13, 16, 19, 25, 29, 32, 37, 43, 58, 60, 63, 66, 69, 74, 79,
  90, 92, 102, 111, 116, 129, 133, 147, 152, 155, 158, 170, 179, 216, 228,
  246, 252, 255, 258, 280, 304, 328, 349, 363, 371, 374, 387, 390, 393,
  403, 443, 447, 495, 498, 501, 529, 551, 570, 607, 610, 633, 650, 653,
  656, 661, 679, 704, 722, 725, 728, 744, 747, 782
];

const STAGE2_POOL = [
  2, 5, 8, 11, 14, 17, 22, 24, 26, 28, 31, 34, 38, 45, 62, 65, 68, 71, 76,
  80, 91, 103, 121, 130, 134, 135, 136, 148, 154, 157, 160, 169, 171, 181,
  196, 197, 208, 212, 229, 230, 232, 247, 253, 256, 259, 272, 277, 286,
  305, 310, 319, 323, 330, 334, 342, 350, 364, 372, 375, 388, 391, 394,
  398, 405, 407, 409, 423, 424, 429, 430, 444, 450, 452, 454, 460, 461,
  462, 464, 466, 467, 468, 470, 471, 472, 473, 475, 477, 478, 497, 500,
  503, 530, 534, 553, 555, 560, 571, 579, 594, 596, 598, 609, 612, 615,
  620, 625, 628, 634, 651, 654, 657, 663, 678, 680, 691, 700, 705, 709,
  715, 723, 726, 729, 745, 748, 752, 760, 763, 768, 783
];

const STAGE3_POOL = [
  3, 6, 9, 12, 15, 18, 149, 248, 282, 289, 297, 306, 308, 335, 359, 365,
  373, 376, 389, 392, 395, 445, 448, 479, 635, 637, 652, 655, 658, 681,
  706, 724, 727, 730, 778, 784
];

const MYTHIC_EPIC_POOL = [
  151, 251, 385, 386, 491, 492, 493, 647, 648, 649, 719, 720, 721
];

const LEGENDARY_POOL = [
  144, 145, 146, 150, 243, 244, 245, 249, 250, 377, 378, 379, 380, 381,
  382, 383, 384, 480, 481, 482, 483, 484, 485, 486, 487, 488, 638, 639,
  640, 641, 642, 643, 644, 645, 646, 716, 717, 718
];

const ALL_NON_LEG_POOL = [...STAGE1_POOL, ...STAGE2_POOL, ...STAGE3_POOL, ...MYTHIC_EPIC_POOL];

const ATTACK_BY_TYPE = {
  fire: { name: "Llamarada", color: "#ff5722" },
  water: { name: "Hidrobomba", color: "#38bdf8" },
  grass: { name: "Rayo Solar", color: "#4cd964" },
  electric: { name: "Trueno", color: "#ffd23f" },
  ice: { name: "Rayo Hielo", color: "#7dd3fc" },
  fighting: { name: "A Bocajarro", color: "#ef4444" },
  poison: { name: "Bomba Lodo", color: "#a855f7" },
  ground: { name: "Terremoto", color: "#d97706" },
  flying: { name: "Pájaro Osado", color: "#93c5fd" },
  psychic: { name: "Psíquico", color: "#ec4899" },
  bug: { name: "Zumbido", color: "#84cc16" },
  rock: { name: "Roca Afilada", color: "#a8a29e" },
  ghost: { name: "Bola Sombra", color: "#7e22ce" },
  dragon: { name: "Cometa Draco", color: "#6366f1" },
  dark: { name: "Pulso Umbrío", color: "#334155" },
  steel: { name: "Foco Resplandor", color: "#94a3b8" },
  fairy: { name: "Fuerza Lunar", color: "#f9a8d4" },
  normal: { name: "Hiperrayo", color: "#e2e8f0" }
};

function hashSeed(n) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function syncPokedexCache(list = POKEDEX) {
  if (!Array.isArray(list)) return;
  list.forEach(p => {
    if (!p || !p.id || !Array.isArray(p.types) || !p.types.length) return;
    const prev = POKEMON_CACHE[p.id] || {};
    POKEMON_CACHE[p.id] = {
      ...prev,
      id: p.id,
      name: p.name || prev.name || `Pokemon ${p.id}`,
      types: pdNormalizeTypes(p.types, pdNormalizeTypes(prev.types, ["normal"]))
    };
  });
}

syncPokedexCache();

export function getGen(id) {
  if (id <= 151) return 1;
  if (id <= 251) return 2;
  if (id <= 386) return 3;
  if (id <= 493) return 4;
  if (id <= 649) return 5;
  if (id <= 721) return 6;
  return 7;
}

export function isLegendary(id) {
  return LEGENDARY_POOL.includes(Number(id));
}

export function getEvoStage(id) {
  const num = Number(id);
  if (LEGENDARY_POOL.includes(num)) return "legendary";
  if (MYTHIC_EPIC_POOL.includes(num)) return "mythic";
  if (STAGE3_POOL.includes(num)) return 3;
  if (STAGE2_POOL.includes(num)) return 2;
  if (STAGE1_POOL.includes(num)) return 1;
  return 2;
}

export function getPokemon(id) {
  const num = Number(id);
  let fromDex = null;
  if ((!POKEMON_CACHE[num] || !Array.isArray(POKEMON_CACHE[num].types)) && Array.isArray(POKEDEX)) {
    fromDex = POKEDEX.find(item => Number(item.id) === num && Array.isArray(item.types) && item.types.length);
    if (fromDex) {
      POKEMON_CACHE[num] = {
        id: fromDex.id,
        name: fromDex.name,
        types: pdNormalizeTypes(fromDex.types, ["normal"])
      };
    }
  }

  const cached = POKEMON_CACHE[num];
  const isLeg = LEGENDARY_POOL.includes(num);
  const stage = getEvoStage(num);
  const floorMap = { legendary: 90, mythic: 84, 3: 79, 2: 71, 1: 58 };

  if (cached && Array.isArray(cached.types) && cached.types.length) {
    return {
      ...cached,
      name: cached.name || `Pokemon ${num}`,
      types: pdNormalizeTypes(cached.types, pdNormalizeTypes(fromDex?.types, ["normal"])),
      baseOvr: Math.max(floorMap[stage] || 68, cached.baseOvr || 68)
    };
  }

  const baseMap = { legendary: 90, mythic: 84, 3: 79, 2: 71, 1: 56 };
  const baseVal = baseMap[stage] ?? 66;
  const spread = Math.floor(hashSeed(num + 99) * 6);

  return {
    id: num,
    name: `Pokemon ${num}`,
    types: ["normal"],
    baseOvr: isLeg ? Math.min(97, baseVal + spread) : Math.min(89, baseVal + spread)
  };
}

export function getPos(id) {
  const mod = Number(id) % 16;
  if (mod === 0) return "POR";
  if (mod === 1 || mod === 2 || mod === 3) return "DFC";
  if (mod === 4) return "LI";
  if (mod === 5) return "LD";
  if (mod === 6 || mod === 7 || mod === 8 || mod === 9) return "MC";
  if (mod === 10) return "EI";
  if (mod === 11) return "ED";
  return "DEL";
}

function normalizePosGroup(pos) {
  if (pos === "POR") return "POR";
  if (pos === "DFC") return "DFC";
  if (pos === "LI" || pos === "CAR_I") return "LI";
  if (pos === "LD" || pos === "CAR_D") return "LD";
  if (pos === "MC" || pos === "MCD" || pos === "MCO") return "MC";
  if (pos === "EI") return "EI";
  if (pos === "ED") return "ED";
  return "DEL";
}

export function getPosPenalty(pos, slotPos) {
  if (!slotPos) return 0;
  const p = normalizePosGroup(pos);
  const s = normalizePosGroup(slotPos);
  if (p === s) return 0;
  if (s === "POR" || p === "POR") return 25;

  if ((p === "LI" && s === "LD") || (p === "LD" && s === "LI")) return 4;
  if ((p === "EI" && s === "ED") || (p === "ED" && s === "EI")) return 4;
  if ((p === "LI" || p === "LD") && s === "DFC") return 6;
  if (p === "DFC" && (s === "LI" || s === "LD")) return 6;
  if (p === "MC" && (s === "EI" || s === "ED" || s === "DEL")) return 6;
  if ((p === "EI" || p === "ED") && s === "DEL") return 5;
  return 12;
}

export function getStats(id, withBonus = true) {
  const num = Number(id);
  const p = getPokemon(num);
  const pos = getPos(num);
  const leg = LEGENDARY_POOL.includes(num);
  const base = leg ? Math.max(90, p.baseOvr || 91) : (p.baseOvr || (58 + Math.floor(hashSeed(num) * 24)));
  const bonus = (withBonus && state?.statBonus?.[num]) ? state.statBonus[num] : {};

  const posBias = leg
    ? { rit: 2, tir: 2, pas: 2, reg: 2, def: 2, fis: 2 }
    : ({
        POR: { def: 8, fis: 6, rit: -4, tir: -12 },
        DFC: { def: 7, fis: 6, rit: -2, tir: -8 },
        LI:  { rit: 6, fis: 4, pas: 3, tir: -4 },
        LD:  { rit: 6, fis: 4, pas: 3, tir: -4 },
        MC:  { pas: 7, reg: 5, rit: 1 },
        EI:  { rit: 7, reg: 6, def: -6 },
        ED:  { rit: 7, reg: 6, def: -6 },
        DEL: { tir: 8, reg: 4, rit: 3, def: -9 }
      }[pos] || {});

  const calc = (key, offset) => {
    const jitter = leg
      ? Math.round((hashSeed(num + offset) - 0.35) * 8)
      : Math.round((hashSeed(num + offset) - 0.5) * 12);
    const raw = base + jitter + (posBias[key] || 0) + (bonus[key] || 0);
    const minStat = leg ? 85 : 42;
    return Math.max(minStat, Math.min(99, raw));
  };

  return {
    rit: calc("rit", 11),
    tir: calc("tir", 23),
    pas: calc("pas", 37),
    reg: calc("reg", 53),
    def: calc("def", 71),
    fis: calc("fis", 89)
  };
}

export function getOVR(id, withBonus = true) {
  const st = getStats(id, withBonus);
  return Math.round((st.rit + st.tir + st.pas + st.reg + st.def + st.fis) / 6);
}

export function getRarity(id) {
  const num = Number(id);
  if (LEGENDARY_POOL.includes(num)) return "leg";
  if (MYTHIC_EPIC_POOL.includes(num)) return "epi";
  if (STAGE3_POOL.includes(num)) return "oro";
  if (STAGE2_POOL.includes(num)) return "pla";
  return "bro";
}

export function getPrice(ovr, shiny = false) {
  let base = 420000;
  if (ovr >= 90) base = 9500000;
  else if (ovr >= 85) base = 6200000;
  else if (ovr >= 80) base = 3500000;
  else if (ovr >= 74) base = 1850000;
  else if (ovr >= 68) base = 920000;
  return shiny ? Math.round(base * 1.45) : base;
}

export function getSellPrice(ovr, shiny = false) {
  const ratio = shiny ? 0.22 : 0.16;
  return Math.round(getPrice(ovr, shiny) * ratio);
}

export function formatName(id, uid = null) {
  if (uid && state?.nicknames?.[uid]) return state.nicknames[uid];
  const p = getPokemon(id);
  const raw = String(p.name || `Pokemon ${id}`).replace(/^#/, "");
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function spriteUrls(id, shiny = false) {
  const num = Number(id);
  if (shiny) {
    return [
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${num}.png`,
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${num}.png`,
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/shiny/${num}.png`
    ];
  }
  return [
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${num}.png`,
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${num}.png`,
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${num}.png`
  ];
}

export function rollShiny(rng = Math.random, boost = 1) {
  return rng() < 0.025 * boost;
}

export function getOwnedPokemonIds() {
  const ids = new Set();
  (state?.col || []).forEach(c => c && c.id && ids.add(Number(c.id)));
  (state?.academy || []).forEach(k => k && k.id && ids.add(Number(k.id)));
  return ids;
}

export function randomPokemonId(rng = Math.random, onlyGood = false, poolType = "evolved", excludeIds = new Set()) {
  const owned = getOwnedPokemonIds();
  const blocked = new Set([...owned, ...excludeIds]);

  const pickFrom = pool => {
    const filtered = pool.filter(id => !blocked.has(Number(id)));
    const source = filtered.length ? filtered : pool;
    return source[Math.floor(rng() * source.length)];
  };

  if (poolType === "base" || poolType === "bronze") return pickFrom(STAGE1_POOL);
  if (poolType === "gold") {
    if (rng() < 0.004) return pickFrom(LEGENDARY_POOL);
    if (rng() < 0.03) return pickFrom(MYTHIC_EPIC_POOL);
    return pickFrom([...STAGE3_POOL, ...STAGE2_POOL]);
  }
  if (poolType === "epic") {
    if (rng() < 0.018) return pickFrom(LEGENDARY_POOL);
    if (rng() < 0.25) return pickFrom(MYTHIC_EPIC_POOL);
    return pickFrom(STAGE3_POOL);
  }
  if (onlyGood) {
    if (rng() < 0.025) return pickFrom(LEGENDARY_POOL);
    return pickFrom([...MYTHIC_EPIC_POOL, ...STAGE3_POOL]);
  }
  return pickFrom(ALL_NON_LEG_POOL);
}

export function linkLevel(idA, idB) {
  if (!idA || !idB) return 0;
  const pA = getPokemon(idA);
  const pB = getPokemon(idB);
  const sameGen = getGen(idA) === getGen(idB);
  const sharedType = pA.types.some(t => pB.types.includes(t));
  if (sameGen && sharedType) return 2;
  if (sameGen || sharedType) return 1;
  return 0;
}

export function calcChemistry(xiIds, formation) {
  const links = LINKS[formation] || [];
  if (!links.length) return 0;
  let score = 0;
  links.forEach(([i, j]) => {
    const lvl = linkLevel(xiIds[i], xiIds[j]);
    score += lvl === 2 ? 10 : lvl === 1 ? 6 : 2;
  });
  return Math.min(100, Math.round((score / (links.length * 10)) * 100));
}

export function calcTeamRating(xiIds, formation, capId = null, isPlayerMode = false, withBonus = true) {
  const slots = FORMATIONS[formation] || [];
  const valid = xiIds.filter(Boolean);
  if (!valid.length) return 50;
  let total = 0;
  xiIds.forEach((id, idx) => {
    if (!id) return;
    let val = getOVR(id, withBonus);
    val -= getPosPenalty(getPos(id), slots[idx]);
    if (capId && id === capId) val += 2;
    total += val;
  });
  let avg = total / valid.length;
  if (isPlayerMode) avg += 1.5;
  return avg;
}

export function simMatch(strHome, strAway, homeAdv = 1) {
  const diff = (strHome + homeAdv * 1.8) - strAway;
  const expH = Math.max(0.4, 1.55 + diff * 0.08);
  const expA = Math.max(0.3, 1.25 - diff * 0.07);

  const poisson = lambda => {
    const L = Math.exp(-lambda);
    let k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > L && k < 8);
    return Math.max(0, k - 1);
  };

  return [poisson(expH), poisson(expA)];
}

export function generateRivalXI(targetStr = 72, formation = "4-3-3") {
  const slots = FORMATIONS[formation] || [];
  const used = new Set(getOwnedPokemonIds());

  return slots.map(slotPos => {
    const exactMatch = ALL_NON_LEG_POOL.filter(id => !used.has(id) && getPosPenalty(getPos(id), slotPos) === 0);
    const pool = exactMatch.length ? exactMatch : ALL_NON_LEG_POOL.filter(id => !used.has(id));
    const source = pool.length ? pool : ALL_NON_LEG_POOL;

    let pick = source[Math.floor(Math.random() * source.length)];
    for (let t = 0; t < 16; t++) {
      const cand = source[Math.floor(Math.random() * source.length)];
      if (Math.abs(getOVR(cand, false) - targetStr) <= 9) {
        pick = cand;
        break;
      }
    }
    used.add(pick);
    return pick;
  });
}

export function checkAndAssignMote(uid, id) {
  if (!state?.career?.[uid] || state.motes?.[uid]) return;
  const cr = state.career[uid];
  if (cr.goals >= 5) state.motes[uid] = "El Killer";
  else if (cr.saves >= 10) state.motes[uid] = "El Muro";
  else if (cr.steals >= 12) state.motes[uid] = "El Pulpo";
  else if (cr.matches >= 15) state.motes[uid] = "Leyenda";
}

export function getAttackInfo(id) {
  const p = getPokemon(id);
  const mainType = p.types[0] || "normal";
  return ATTACK_BY_TYPE[mainType] || ATTACK_BY_TYPE.normal;
}

export function isShinyCard(uid = null, cardObj = null) {
  if (cardObj && typeof cardObj.shiny === "boolean") return cardObj.shiny;
  if (uid) {
    const found = state?.col?.find(c => c.uid === uid);
    if (found) return Boolean(found.shiny);
  }
  return false;
}

export function getPokemonSafe(id) {
  try {
    return getPokemon(id);
  } catch {
    return { id: Number(id) || 1, name: `Pokemon ${id}`, types: ["normal"], baseOvr: 65 };
  }
}

export function createSeededRng(seedStr) {
  let h = 2166136261 >>> 0;
  const s = String(seedStr || "pokedraft");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function () {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRivalXIForFixture(year, round, rivalName, targetStr = 72, formation = "4-3-3") {
  const rng = createSeededRng(`${year}:${round}:${rivalName}`);
  const slots = FORMATIONS[formation] || FORMATIONS["4-3-3"];
  const used = new Set(getOwnedPokemonIds());
  const poolAll = Object.keys(POKEMON_CACHE).map(Number).filter(id => id > 0 && id <= 784 && !isLegendary(id));
  const fallbackPool = poolAll.length ? poolAll : [3, 6, 9, 18, 59, 65, 68, 76, 94, 130, 143, 149];

  return slots.map(slotPos => {
    const exact = fallbackPool.filter(id => !used.has(id) && getPosPenalty(getPos(id), slotPos) === 0);
    const pool = exact.length ? exact : fallbackPool.filter(id => !used.has(id));
    const source = pool.length ? pool : fallbackPool;

    let pick = source[Math.floor(rng() * source.length)];
    for (let i = 0; i < 14; i++) {
      const cand = source[Math.floor(rng() * source.length)];
      if (Math.abs(getOVR(cand, false) - targetStr) <= 8) {
        pick = cand;
        break;
      }
    }
    used.add(pick);
    return pick;
  });
}

export const EVOLUTION_CHAINS = {
  1: [2, 3], 4: [5, 6], 7: [8, 9], 10: [11, 12], 13: [14, 15], 16: [17, 18],
  19: [20], 21: [22], 23: [24], 25: [26], 27: [28], 29: [30, 31], 32: [33, 34],
  37: [38], 39: [40], 43: [44, 45], 58: [59], 60: [61, 62], 63: [64, 65],
  66: [67, 68], 69: [70, 71], 74: [75, 76], 79: [80], 92: [93, 94], 116: [117, 230],
  129: [130], 133: [134], 147: [148, 149], 152: [153, 154], 155: [156, 157],
  158: [159, 160], 172: [25, 26], 173: [35, 36], 174: [39, 40], 179: [180, 181],
  246: [247, 248], 252: [253, 254], 255: [256, 257], 258: [259, 260], 280: [281, 282],
  371: [372, 373], 374: [375, 376], 387: [388, 389], 390: [391, 392], 393: [394, 395],
  443: [444, 445], 633: [634, 635], 650: [651, 652], 653: [654, 655], 656: [657, 658]
};

export function getEvoStageForId(id) {
  const num = Number(id);
  if (isLegendary(num)) return 3;
  for (const chain of Object.values(EVOLUTION_CHAINS)) {
    const idx = chain.indexOf(num);
    if (idx === 0) return 2;
    if (idx === 1) return 3;
  }
  return 1;
}

export function getEvolvedPokemonId(baseId, ovr = 0) {
  const num = Number(baseId);
  const chain = EVOLUTION_CHAINS[num];
  if (!chain || !chain.length) return num;
  if (ovr >= 82 && chain[1]) return chain[1];
  if (ovr >= 72) return chain[0];
  return num;
}

export function getCardTierFromEvo(id, ovr = 0) {
  const num = Number(id);
  if (isLegendary(num)) return "leg";
  const stage = getEvoStageForId(num);
  if (stage >= 3 || ovr >= 84) return "oro";
  if (stage === 2 || ovr >= 72) return "pla";
  return "bro";
}

export let POKEMON_TYPES_EXTERNAL = null;

export async function loadPokemonTypesTable(url = "") {
  if (!url) return false;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res || !res.ok) return false;
    const table = await res.json();
    if (!table || typeof table !== "object") return false;
    POKEMON_TYPES_EXTERNAL = table;
    for (const [k, entry] of Object.entries(table)) {
      const id = Number(k);
      if (!id || !entry || !Array.isArray(entry.types) || !entry.types.length) continue;
      const prev = POKEMON_CACHE[id] || {};
      POKEMON_CACHE[id] = {
        ...prev,
        id,
        name: entry.name || prev.name,
        types: pdNormalizeTypes(entry.types, pdNormalizeTypes(prev.types, ["normal"]))
      };
    }
    return true;
  } catch {
    return false;
  }
}

export function getPokemonTypesSafe(id) {
  const n = Number(id);
  const ext = POKEMON_TYPES_EXTERNAL?.[String(n)];
  if (ext && Array.isArray(ext.types) && ext.types.length) return ext.types;
  const cached = POKEMON_CACHE?.[n];
  if (cached && Array.isArray(cached.types) && cached.types.length) return cached.types;
  return ["normal"];
}

export const REAL_EVO_CHAINS = {
  1: [2, 3], 4: [5, 6], 7: [8, 9], 10: [11, 12], 13: [14, 15], 16: [17, 18],
  19: [20], 21: [22], 23: [24], 25: [26], 27: [28], 29: [30, 31], 32: [33, 34],
  35: [36], 37: [38], 39: [40], 41: [42, 169], 43: [44, 45], 46: [47], 48: [49],
  50: [51], 52: [53], 54: [55], 56: [57], 58: [59], 60: [61, 62], 63: [64, 65],
  66: [67, 68], 69: [70, 71], 72: [73], 74: [75, 76], 77: [78], 79: [80],
  81: [82, 462], 84: [85], 86: [87], 88: [89], 90: [91], 92: [93, 94],
  95: [208], 96: [97], 98: [99], 100: [101], 102: [103], 104: [105], 109: [110],
  111: [112, 464], 116: [117, 230], 118: [119], 120: [121], 129: [130], 133: [134],
  138: [139], 140: [141], 147: [148, 149], 152: [153, 154], 155: [156, 157],
  158: [159, 160], 172: [25, 26], 173: [35, 36], 174: [39, 40], 175: [176, 468], 177: [178],
  179: [180, 181], 183: [184], 187: [188, 189], 191: [192], 194: [195],
  204: [205], 209: [210], 216: [217], 218: [219], 220: [221, 473], 223: [224],
  226: [226], 228: [229], 231: [232], 246: [247, 248], 252: [253, 254],
  255: [256, 257], 258: [259, 260], 261: [262], 263: [264], 265: [266, 267],
  270: [271, 272], 273: [274, 275], 276: [277], 278: [279], 280: [281, 282],
  285: [286], 287: [288, 289], 290: [291], 293: [294, 295], 296: [297],
  304: [305, 306], 307: [308], 309: [310], 315: [407], 316: [317], 318: [319],
  320: [321], 322: [323], 325: [326], 328: [329, 330], 333: [334], 339: [340],
  341: [342], 343: [344], 345: [346], 347: [348], 349: [350], 353: [354],
  355: [356, 477], 360: [202], 361: [362], 363: [364, 365], 371: [372, 373],
  374: [375, 376], 387: [388, 389], 390: [391, 392], 393: [394, 395],
  396: [397, 398], 399: [400], 401: [402], 403: [404, 405], 406: [315, 407],
  408: [409], 410: [411], 415: [416], 418: [419], 420: [421], 422: [423],
  425: [426], 427: [428], 431: [432], 434: [435], 436: [437], 443: [444, 445],
  447: [448], 449: [450], 451: [452], 453: [454], 456: [457], 459: [460],
  495: [496, 497], 498: [499, 500], 501: [502, 503], 504: [505], 506: [507, 508],
  509: [510], 519: [520, 521], 522: [523], 524: [525, 526], 527: [528],
  529: [530], 532: [533, 534], 535: [536, 537], 540: [541, 542], 543: [544, 545],
  546: [547], 548: [549], 551: [552, 553], 554: [555], 557: [558], 559: [560],
  562: [563], 564: [565], 566: [567], 568: [569], 572: [573], 574: [575, 576],
  577: [578, 579], 580: [581], 582: [583, 584], 585: [586], 587: [587],
  590: [591], 592: [593], 595: [596], 597: [598], 599: [600, 601], 602: [603, 604],
  605: [606], 607: [608, 609], 610: [611, 612], 613: [614], 619: [620],
  622: [623], 624: [625], 627: [628], 629: [630], 633: [634, 635], 636: [637],
  650: [651, 652], 653: [654, 655], 656: [657, 658], 659: [660], 661: [662, 663],
  664: [665, 666], 667: [668], 669: [670, 671], 672: [673], 674: [675],
  677: [678], 679: [680, 681], 682: [683], 684: [685], 686: [687], 688: [689],
  690: [691], 692: [693], 694: [695], 696: [697], 698: [699], 704: [705, 706],
  708: [709], 712: [713], 714: [715], 722: [723, 724], 725: [726, 727],
  728: [729, 730], 731: [732, 733], 734: [735], 736: [737, 738], 742: [743],
  744: [745], 747: [748], 749: [750], 751: [752], 753: [754], 755: [756],
  757: [758], 759: [760], 761: [762, 763], 767: [768], 769: [770], 779: [779],
  782: [783, 784]
};

export function getNextEvolutionId(id, ovr = 0) {
  const n = Number(id);
  const chain = REAL_EVO_CHAINS[n];
  if (!chain || !chain.length) return n;
  if (ovr >= 82 && chain[1]) return chain[1];
  if (ovr >= 72) return chain[0];
  return n;
}