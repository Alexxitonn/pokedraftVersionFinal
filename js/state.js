import { SAVE_KEY_PREFIX, DEX_KEY, CITIES } from "./config.js";

export let activeSlot = 1;
export let POKEDEX = [];

export function setPokedexData(list) {
  if (Array.isArray(list) && list.length) {
    POKEDEX = list;
  }
}

// Alias compatible por si se importa como setPokedex
export function setPokedex(list) {
  setPokedexData(list);
}

export function createInitialState(mode = "m") {
  const league = createLeagueState("Mi Club FC");
  return {
    mode,
    club: "Mi Club FC",
    year: 1,
    coins: 2500000,
    fans: 12000,
    trophies: 0,
    formation: "4-3-3",
    col: [],
    xi: Array(11).fill(null),
    academy: [],
    academyOffers: [],
    incomingOffers: [],
    marketTargets: [],
    items: { rit: 2, tir: 2, pas: 2, reg: 2, def: 2, fis: 2 },
    statBonus: {},
    nicknames: {},
    motes: {},
    career: {},
    history: [],
    league
  };
}

export let state = createInitialState("m");

function createLeagueState(clubName) {
  const teams = CITIES.map((city, idx) => ({
    id: idx,
    name: idx === 0 ? clubName : `${city} FC`,
    me: idx === 0,
    str: idx === 0 ? 72 : 66 + ((idx * 3) % 18),
    pj: 0,
    gf: 0,
    gc: 0,
    pt: 0
  }));

  const fix = [];
  const n = teams.length;
  const roundsSingle = n - 1;
  const half = n / 2;
  const rot = teams.map((_, i) => i).slice(1);

  for (let r = 0; r < roundsSingle; r++) {
    const arr = [0, ...rot];
    const pairs = [];
    for (let i = 0; i < half; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    fix.push(pairs);
    rot.unshift(rot.pop());
  }

  const vuelta = fix.map(roundPairs => roundPairs.map(([a, b]) => [b, a]));
  return {
    round: 0,
    teams,
    fix: [...fix, ...vuelta]
  };
}

export function startNewSeason() {
  state.league = createLeagueState(state.club);
  state.academyOffers = [];
  state.incomingOffers = [];
  state.marketTargets = [];
}

export function ensureState() {
  if (!state.league || !Array.isArray(state.league.teams) || !Array.isArray(state.league.fix)) {
    state.league = createLeagueState(state.club || "Mi Club FC");
  }
  if (!Array.isArray(state.col)) state.col = [];
  if (!Array.isArray(state.xi) || state.xi.length !== 11) state.xi = Array(11).fill(null);
  state.col.forEach(card => {
    if (card && typeof card.shiny !== "boolean") card.shiny = false;
  });
  if (!Array.isArray(state.academy)) state.academy = [];
  if (!Array.isArray(state.academyOffers)) state.academyOffers = [];
  if (!Array.isArray(state.incomingOffers)) state.incomingOffers = [];
  if (!Array.isArray(state.marketTargets)) state.marketTargets = [];
  if (!state.items) state.items = { rit: 2, tir: 2, pas: 2, reg: 2, def: 2, fis: 2 };
  if (!state.statBonus) state.statBonus = {};
  if (!state.nicknames) state.nicknames = {};
  if (!state.motes) state.motes = {};
  if (!state.career) state.career = {};
  if (!Array.isArray(state.history)) state.history = [];
}

export function setState(next) {
  state = next;
  ensureState();
}

export function addCardToClub(id, shiny = false) {
  const uid = Date.now() + Math.floor(Math.random() * 100000);
  const gens = ["🔴", "🟡", "🟢", "🔵", "⚫", "🟣", "🌺"];
  const nat = { flag: gens[id % gens.length] };
  state.col.push({ uid, id, nat, shiny: Boolean(shiny) });
  return uid;
}

export function addMoney(reason, amount) {
  state.coins = Math.max(0, (state.coins || 0) + Math.round(amount));
  state.history.unshift({
    reason,
    amount: Math.round(amount),
    date: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  if (state.history.length > 40) state.history.length = 40;
}

export function formatMoney(n) {
  return `${Number(n || 0).toLocaleString("es-ES")} ₽`;
}

function slotKey(slot = activeSlot) {
  return `${SAVE_KEY_PREFIX}slot_${slot}`;
}

export function save(slot = activeSlot) {
  try {
    localStorage.setItem(slotKey(slot), JSON.stringify(state));
  } catch (e) {
    console.warn("No se pudo guardar en localStorage:", e);
  }
}

export function loadSavedState(slot = activeSlot) {
  activeSlot = slot;
  try {
    const raw = localStorage.getItem(slotKey(slot));
    if (raw) {
      state = JSON.parse(raw);
      ensureState();
      return true;
    }
  } catch (e) {
    console.warn("Error cargando ranura:", e);
  }
  state = createInitialState("m");
  return false;
}

export function deleteSlot(slot) {
  try {
    localStorage.removeItem(slotKey(slot));
  } catch (e) {
    console.warn("Error borrando ranura:", e);
  }
}

export function getSlotSummary(slot) {
  try {
    const raw = localStorage.getItem(slotKey(slot));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      club: parsed.club || "Mi Club FC",
      year: parsed.year || 1,
      cards: Array.isArray(parsed.col) ? parsed.col.length : 0,
      coins: parsed.coins || 0
    };
  } catch (e) {
    return null;
  }
}

export function loadDexFromCache() {
  try {
    const raw = localStorage.getItem(DEX_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) {
      POKEDEX = parsed;
      return parsed;
    }
  } catch (e) {
    console.warn("Error leyendo caché Pokédex:", e);
  }
  return null;
}

export function saveDexToCache(list) {
  try {
    if (Array.isArray(list) && list.length) {
      POKEDEX = list;
      localStorage.setItem(DEX_KEY, JSON.stringify(list));
    }
  } catch (e) {
    console.warn("Error guardando caché Pokédex:", e);
  }
}
