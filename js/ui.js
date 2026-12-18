// PD_PACK_FX_V2
function pdTriggerPackFx(el, mode) {
  try {
    const target = el?.closest?.(".pack-card, .mat-card, .booster-card, .card, .pack-stage, [data-action]") || el;
    const rect = target?.getBoundingClientRect?.();
    const cx = rect && rect.width ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect && rect.height ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const fx = document.createElement("div");
    if (mode === "keep") {
      fx.className = "pd-pack-ball";
      fx.style.left = cx + "px";
      fx.style.top = cy + "px";
      document.body.appendChild(fx);
      setTimeout(() => fx.remove(), 580);
    } else {
      fx.className = "pd-pack-stamp";
      fx.textContent = "VENDIDO";
      fx.style.left = cx + "px";
      fx.style.top = cy + "px";
      document.body.appendChild(fx);
      setTimeout(() => fx.remove(), 520);
    }
  } catch {}
}

// PD_PACK_FX_V1
function pdFindPackCardEl(btn) {
  return btn?.closest?.(".pack-card, .mat-card, .booster-card, .card, [data-pack-card]") ||
         document.querySelector(".pack-stage .is-active, .pack-carousel .active, .pack-card");
}
function pdPlayPackAnim(btn, mode) {
  return new Promise(resolve => {
    const card = pdFindPackCardEl(btn);
    if (!card) return resolve();
    card.classList.add("pd-fx-host");
    const fx = document.createElement("div");
    if (mode === "keep") {
      fx.className = "pd-catch-ball";
      card.appendChild(fx);
      setTimeout(() => { fx.remove(); resolve(); }, 460);
    } else {
      card.classList.add("pd-fx-sold");
      fx.className = "pd-sold-stamp";
      fx.textContent = "VENDIDO";
      card.appendChild(fx);
      setTimeout(() => { fx.remove(); resolve(); }, 420);
    }
  });
}

function safeSlotLabel(pos) {
  const map = {
    POR: "POR", DFC: "DFC", LI: "LI", LD: "LD",
    CAR_I: "LI", CAR_D: "LD", MCD: "MC", MCO: "MC",
    MC: "MC", EI: "EI", ED: "ED", DEL: "DEL"
  };
  return map[pos] || pos || "MC";
}
import { FORMATIONS, LINKS, PACKS, LEAGUES, TYPE_ES, CONSUMABLES, CITIES, TOURNAMENTS } from "./config.js";
import { state, setState, save, createInitialState, startNewSeason, ensureState, addCardToClub, addMoney, getSlotSummary, loadSavedState, deleteSlot, activeSlot, formatMoney } from "./state.js";
import {
  getGen, getPos, getPosPenalty, getOVR, getRarity, getPrice, getSellPrice, getPokemon,
  formatName, spriteUrls, randomPokemonId, rollShiny, isLegendary, isShinyCard,
  linkLevel, calcChemistry, calcTeamRating, simMatch, getStats, generateRivalXI,
  checkAndAssignMote, getAttackInfo
, getCardTierFromEvo , getNextEvolutionId } from "./engine.js";
function checkAndEvolveCard(card) {
  if (!card || !card.id) return false;
  const currentOvr = getOVR(card.id, true);
  const nextId = getEvolvedPokemonId(card.id, currentOvr);
  if (!nextId || Number(nextId) === Number(card.id)) return false;

  const alreadyOwned = (state.col || []).some(c => c.uid !== card.uid && Number(c.id) === Number(nextId));
  if (alreadyOwned) return false;

  const oldId = card.id;
  card.id = nextId;
  if (state.statBonus && state.statBonus[oldId]) {
    state.statBonus[nextId] = { ...(state.statBonus[nextId] || {}), ...state.statBonus[oldId] };
  }
  return true;
}

function evolveClubIfEligible() {
  if (!Array.isArray(state?.col)) return false;
  let changed = false;
  state.col.forEach(card => {
    if (checkAndEvolveCard(card)) changed = true;
  });
  return changed;
}
function evolveCardInPlace(card) {
  if (!card || !card.id) return false;
  const ovr = getOVR(card.id, true);
  const nextId = typeof getEvolvedPokemonId === "function" ? getEvolvedPokemonId(card.id, ovr) : card.id;
  if (!nextId || Number(nextId) === Number(card.id)) return false;

  const dup = (state.col || []).some(c => c.uid !== card.uid && Number(c.id) === Number(nextId));
  if (dup) return false;

  const oldId = card.id;
  card.id = nextId;
  if (state.statBonus && state.statBonus[oldId]) {
    state.statBonus[nextId] = { ...(state.statBonus[nextId] || {}), ...state.statBonus[oldId] };
  }
  return true;
}

function evolveAllCardsNow() {
  if (!Array.isArray(state?.col)) return false;
  let changed = false;
  for (let pass = 0; pass < 2; pass++) {
    state.col.forEach(card => {
      if (evolveCardInPlace(card)) changed = true;
    });
  }
  return changed;
}
function syncClubEvolutionsAndXI() {
  if (!Array.isArray(state?.col)) return false;
  let changed = false;

  for (let pass = 0; pass < 2; pass++) {
    for (const card of state.col) {
      if (!card || !card.id) continue;
      const ovr = getOVR(card.id, true);
      const nextId = typeof getEvolvedIdByOvr === "function" ? getEvolvedIdByOvr(card.id, ovr) : card.id;
      if (!nextId || Number(nextId) === Number(card.id)) continue;
      const dup = state.col.some(c => c.uid !== card.uid && Number(c.id) === Number(nextId));
      if (dup) continue;

      const oldId = card.id;
      card.id = nextId;
      if (state.statBonus && state.statBonus[oldId]) {
        state.statBonus[nextId] = { ...(state.statBonus[nextId] || {}), ...state.statBonus[oldId] };
      }
      changed = true;
    }
  }

  if (Array.isArray(state.xi)) {
    const seen = new Set();
    state.xi = state.xi.map(uid => {
      if (!uid || seen.has(uid)) return null;
      seen.add(uid);
      return uid;
    });
  }
  return changed;
}
function applyTierClassesToDom() {
  if (!APP || typeof getCardTierFromEvo !== "function") return;
  APP.querySelectorAll("[data-id]").forEach(el => {
    const id = Number(el.dataset.id);
    if (!id) return;
    el.classList.remove("tier-bro", "tier-pla", "tier-oro", "tier-epi", "tier-leg");
    const ovr = getOVR(id, true);
    el.classList.add("tier-" + getCardTierFromEvo(id, ovr));
  });
}
function forceEvolvePidgeyAndClub() {
  if (!state || !Array.isArray(state.col)) return false;
  const chains = {
    16: [17, 18], 1: [2, 3], 4: [5, 6], 7: [8, 9], 10: [11, 12], 13: [14, 15],
    19: [20], 25: [26], 60: [61, 62], 63: [64, 65], 66: [67, 68], 74: [75, 76],
    92: [93, 94], 129: [130], 147: [148, 149], 246: [247, 248], 443: [444, 445]
  };
  let changed = false;
  for (let pass = 0; pass < 3; pass++) {
    for (const card of state.col) {
      if (!card || !card.id) continue;
      const oldId = Number(card.id);
      const chain = chains[oldId];
      if (!chain) continue;
      const ovr = getOVR(oldId, true);
      let nextId = oldId;
      if (ovr >= 82 && chain[1]) nextId = chain[1];
      else if (ovr >= 72) nextId = chain[0];
      if (nextId === oldId) continue;

      const dup = state.col.find(c => c.uid !== card.uid && Number(c.id) === nextId);
      if (dup) {
        if (state.statBonus && state.statBonus[oldId]) {
          state.statBonus[nextId] = { ...(state.statBonus[nextId] || {}), ...state.statBonus[oldId] };
        }
        state.col = state.col.filter(c => c.uid !== card.uid);
        if (Array.isArray(state.xi)) state.xi = state.xi.map(u => (u === card.uid ? dup.uid : u));
        changed = true;
        continue;
      }
      card.id = nextId;
      if (state.statBonus && state.statBonus[oldId]) {
        state.statBonus[nextId] = { ...(state.statBonus[nextId] || {}), ...state.statBonus[oldId] };
      }
      changed = true;
    }
  }
  return changed;
}
function getLiveState() {
  if (typeof state !== "undefined" && state && typeof state === "object") return state;
  if (window.__pdState && typeof window.__pdState === "object") return window.__pdState;
  return null;
}

function setInfiniteMoney(enabled = true) {
  const s = getLiveState();
  if (!s) return 0;
  window.__pdState = s;
  s.devInfiniteMoney = Boolean(enabled);

  if (s.devInfiniteMoney) {
    if (typeof s._prevMoneyBeforeDev !== "number") s._prevMoneyBeforeDev = Number(s.money || 0);
    const diff = 999999999 - Number(s.money || 0);
    if (diff !== 0 && typeof addMoney === "function") addMoney("DEV_INF", diff);
    else s.money = 999999999;
  } else if (typeof s._prevMoneyBeforeDev === "number") {
    const diff = s._prevMoneyBeforeDev - Number(s.money || 0);
    delete s._prevMoneyBeforeDev;
    if (diff !== 0 && typeof addMoney === "function") addMoney("DEV_RESTORE", diff);
  }

  if (typeof save === "function") save();
  if (typeof renderLayout === "function") {
    try { renderLayout(s.tab || "club"); } catch (_) {}
  }
  return s.money;
}

function keepDevMoneyActive() {
  const s = getLiveState();
  if (!s || !s.devInfiniteMoney) return;
  window.__pdState = s;
  if (Number(s.money || 0) < 100000000) {
    const diff = 999999999 - Number(s.money || 0);
    if (diff !== 0 && typeof addMoney === "function") addMoney("DEV_INF", diff);
    else s.money = 999999999;
  }
}

window.setInfiniteMoney = setInfiniteMoney;
window.darPasta = (n = 999999999) => {
  const s = getLiveState();
  if (!s) return 0;
  window.__pdState = s;
  const target = Number(n) || 0;
  const diff = target - Number(s.money || 0);
  if (diff !== 0 && typeof addMoney === "function") addMoney("DEV_PASTA", diff);
  else s.money = target;
  if (typeof save === "function") save();
  if (typeof renderLayout === "function") {
    try { renderLayout(s.tab || "club"); } catch (_) {}
  }
  return s.money;
};
let rotomQueue = [];
let rotomActive = false;
let rotomTimer = null;

function ensureRotomToastDom() {
  let wrap = document.getElementById("rotom-toast");
  if (wrap) return wrap;
  wrap = document.createElement("div");
  wrap.id = "rotom-toast";
  wrap.className = "rotom-toast-wrap";
  wrap.innerHTML = `
    <div class="rotom-dex-shell">
      <div class="rotom-dex-top">
        <span>ROTOMDEX</span>
        <div class="rotom-dex-leds"><i></i><i></i></div>
      </div>
      <div class="rotom-dex-screen">
        <div class="rotom-dex-msg" id="rotom-toast-msg"></div>
        <button type="button" class="rotom-dex-btn" id="rotom-toast-ok">OK</button>
      </div>
    </div>
    <div class="rotom-sprite-box">
      <img
        src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/479.gif"
        onerror="this.onerror=null;this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/479.png';"
        alt="Rotom"
      />
    </div>
  `;
  document.body.appendChild(wrap);
  wrap.querySelector("#rotom-toast-ok")?.addEventListener("click", () => hideRotomToastNow());
  return wrap;
}

function hideRotomToastNow() {
  clearTimeout(rotomTimer);
  const wrap = document.getElementById("rotom-toast");
  if (wrap) wrap.classList.remove("is-open");
  rotomTimer = setTimeout(() => {
    rotomActive = false;
    drainRotomQueue();
  }, 240);
}

function drainRotomQueue() {
  if (rotomActive || rotomQueue.length === 0) return;
  const item = rotomQueue.shift();
  rotomActive = true;
  const wrap = ensureRotomToastDom();
  const msgEl = wrap.querySelector("#rotom-toast-msg");
  if (msgEl) msgEl.textContent = String(item.msg ?? "");
  requestAnimationFrame(() => wrap.classList.add("is-open"));
  clearTimeout(rotomTimer);
  rotomTimer = setTimeout(() => hideRotomToastNow(), item.duration || 3800);
}

function showRotomToast(msg, duration = 3800) {
  rotomQueue.push({ msg, duration });
  drainRotomQueue();
}

window.showRotomToast = showRotomToast;
window.alert = (msg) => showRotomToast(msg, 3800);

function getCardCenter(el) {
  if (!el || typeof el.getBoundingClientRect !== "function") {
    return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
  }
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function playPokeballCatchToTarget(sourceEl, targetEl) {
  const card = (targetEl && targetEl.closest && targetEl.closest(".card, .player-card, .pitch-card, .bench-card")) || targetEl || document.body;
  const sprite = card && card.querySelector ? (card.querySelector(".im img, img") || card) : card;
  const dst = getCardCenter(sprite);
  const src = sourceEl ? getCardCenter(sourceEl) : { x: window.innerWidth * 0.16, y: window.innerHeight * 0.84 };

  const ball = document.createElement("div");
  ball.className = "pd-ball-throw";
  ball.style.setProperty("--x0", `${Math.round(src.x)}px`);
  ball.style.setProperty("--y0", `${Math.round(src.y)}px`);
  ball.style.setProperty("--dx", `${Math.round(dst.x - src.x)}px`);
  ball.style.setProperty("--dy", `${Math.round(dst.y - src.y)}px`);
  document.body.appendChild(ball);
  setTimeout(() => ball.remove(), 720);
}

function playSoldStampFx(cardOrBtn, text = "VENDIDO") {
  const host = (cardOrBtn && cardOrBtn.closest && (cardOrBtn.closest(".card, .player-card, .pitch-card, .bench-card") || cardOrBtn.parentElement)) || null;
  if (!host) return;
  host.classList.add("pd-sold-host");
  const stamp = document.createElement("div");
  stamp.className = "pd-sold-stamp";
  stamp.textContent = text;
  host.appendChild(stamp);
  setTimeout(() => stamp.remove(), 1100);
}

window.playPokeballCatchToTarget = playPokeballCatchToTarget;
window.playSoldStampFx = playSoldStampFx;
window.playPokeballCatchFx = (el) => playPokeballCatchToTarget(null, el);

function canPlayMatchXI() {
  const s = (typeof state !== "undefined" && state) ? state : (window.state || null);
  const xi = Array.isArray(s?.xi) ? s.xi : [];
  const validCount = xi.filter(Boolean).length;
  if (xi.length < 11 || validCount < 11) {
    showRotomToast(`Te faltan jugadores en el once (${validCount}/11). Completa tu alineación para jugar.`, 4200);
    return false;
  }
  return true;
}
window.canPlayMatchXI = canPlayMatchXI;

if (!window.__pdActionsBound) {
  window.__pdActionsBound = true;
  document.addEventListener("click", (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest("button, [data-action]") : null;
    if (!btn) return;
    const act = (btn.dataset?.action || "").toLowerCase();
    const txt = (btn.textContent || "").toLowerCase();
    const card = btn.closest ? btn.closest(".card, .player-card, .pitch-card, .bench-card") : null;

    // Bloquear inicio de partido si falta algún jugador del 11
    if (
      act.includes("match") || act.includes("play") || act.includes("partido") || act.includes("league") || act.includes("cup") ||
      txt.includes("jugar partido") || txt.includes("disputar") || txt.includes("iniciar partido")
    ) {
      if (!canPlayMatchXI()) {
        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation?.();
        return;
      }
    }

    // Venta -> sello VENDIDO (nunca en sobres)
    if (act.includes("sell") || act.includes("vend") || txt.includes("vender")) {
      playSoldStampFx(card || btn, "VENDIDO");
      return;
    }

    // Fichar -> lanzar Poké Ball hacia la carta (excluimos sobres/packs)
    if (
      !act.includes("pack") && !txt.includes("sobre") &&
      (act.includes("sign") || act.includes("fich") || act.includes("buy") || txt.includes("fichar") || txt.includes("comprar"))
    ) {
      playPokeballCatchToTarget(btn, card || btn);
    }
  }, true);
}
const APP = document.getElementById("app");
const MAX_BENCH = 20;

let dragUid = null;
let afterPackCallback = null;
let packItems = []; // [{ id, shiny, revealed, kept, soldAmount }]
let packActiveIdx = 0;
let packBusy = false;
let selectedMailIdx = 0;

const VITAMIN_SPRITES = {
  rit: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/carbos.png",
  tir: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/protein.png",
  pas: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/calcium.png",
  reg: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/zinc.png",
  def: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/iron.png",
  fis: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/hp-up.png"
};

const VITAMIN_SUBE = {
  rit: "+2 RIT",
  tir: "+2 TIR",
  pas: "+2 PAS",
  reg: "+2 REG",
  def: "+2 DEF",
  fis: "+2 FIS"
};

const BIO_LINES = [
  "Creció jugando en las calles de Ciudad Azafrán y nunca pierde un balón dividido.",
  "Ojeado en un torneo escolar de Johto; su entrenador lo considera una pieza clave.",
  "Tiene fama de llegar el primero a entrenar y el último en abandonar el estadio.",
  "Dicen que antes de cada partido importante visualiza los goles frente al espejo.",
  "Llegó con el cartel de promesa y se ha ganado a la afición a base de entrega.",
  "Un auténtico especialista en los momentos tensos de la segunda parte."
];

window.fallbackImg = function(img) {
  const step = (+img.dataset.step || 0) + 1;
  const shiny = img.dataset.shiny === "1";
  const urls = spriteUrls(+img.dataset.id, shiny);
  if (step < urls.length) { img.dataset.step = step; img.src = urls[step]; }
  else { img.onerror = null; img.style.display = "none"; }
};

function getEffectiveOVR(id, withBonus = true) {
  const st = getStats(id, withBonus);
  return Math.round((st.rit + st.tir + st.pas + st.reg + st.def + st.fis) / 6);
}

function getBenchCount() {
  return state.col.filter(c => !state.xi.includes(c.uid)).length;
}

function getVitaminImg(key, cls = "vit-sprite") {
  const src = VITAMIN_SPRITES[key] || VITAMIN_SPRITES.fis;
  return `<img class="${cls}" src="${src}" alt="${key}">`;
}

function formatCompactPrice(val) {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
  return `${Math.round(val / 1000)}k`;
}

function getVitaminBoostAmount(id, shiny = false) {
  const mult = (isLegendary(id) || shiny) ? 9 : 1;
  return 2 * mult;
}

function forceEvolveOnceOnLoad() {
  if (typeof syncClubEvolutionsAndXI === "function" && syncClubEvolutionsAndXI()) {
    save();
  }
}
function applyRealClubEvolutions() {
  if (!state || !Array.isArray(state.col)) return false;
  let changed = false;

  for (let pass = 0; pass < 3; pass++) {
    for (const card of [...state.col]) {
      if (!card || !card.id) continue;
      const oldId = Number(card.id);
      const ovr = getOVR(oldId, true);
      const nextId = typeof getNextEvolutionId === "function" ? Number(getNextEvolutionId(oldId, ovr)) : oldId;
      if (!nextId || nextId === oldId) continue;

      if (state.statBonus && state.statBonus[oldId]) {
        state.statBonus[nextId] = { ...(state.statBonus[nextId] || {}), ...state.statBonus[oldId] };
      }

      const existing = state.col.find(c => c.uid !== card.uid && Number(c.id) === nextId);
      if (existing) {
        if (card.shiny && !existing.shiny) existing.shiny = true;
        state.col = state.col.filter(c => c.uid !== card.uid);
        if (Array.isArray(state.xi)) {
          state.xi = state.xi.map(uid => (uid === card.uid ? existing.uid : uid));
        }
        if (state.captain === card.uid) state.captain = existing.uid;
        changed = true;
      } else {
        card.id = nextId;
        changed = true;
      }
    }
  }

  if (Array.isArray(state.xi)) {
    const seen = new Set();
    state.xi = state.xi.map(uid => {
      if (!uid || seen.has(uid)) return null;
      seen.add(uid);
      return uid;
    });
  }
  return changed;
}
function renderCard(id, attrs = "", penalty = 0, showPrice = true, uid = null, natObj = null, forceShiny = false) {
  const cardObj = uid ? state?.col?.find(c => c.uid === uid) : null;
  const shiny = Boolean(forceShiny || (cardObj && cardObj.shiny));
  const nat = natObj || cardObj?.nat || { flag: "🌍" };
  const st = getStats(id, true);
  const ovr = getEffectiveOVR(id, true) - penalty;
  const mote = uid && state?.motes?.[uid] ? `<div class="mote">«${state.motes[uid]}»</div>` : "";
  const shinyBadge = shiny ? `<span class="shiny-tag">✨ SHINY</span>` : "";
  return `
    <div class="card ${typeof getCardTierFromEvo === "function" ? getCardTierFromEvo(id, ovr) : getRarity(id)} tier-${typeof getCardTierFromEvo === "function" ? getCardTierFromEvo(id, ovr) : getRarity(id)} ${shiny ? "is-shiny" : ""}" ${attrs}>
      <div class="ch"><b>${ovr}</b><i>${getPos(id)}</i></div>
      ${shinyBadge}
      <div class="im"><img data-id="${id}" data-shiny="${shiny ? "1" : "0"}" src="${spriteUrls(id, shiny)[0]}" onerror="fallbackImg(this)"></div>
      <div class="nm">${formatName(id, uid)}</div>
      ${mote}
      <div class="fifa-stats">
        <span>RIT ${st.rit}</span><span>REG ${st.reg}</span>
        <span>TIR ${st.tir}</span><span>DEF ${st.def}</span>
        <span>PAS ${st.pas}</span><span>FIS ${st.fis}</span>
      </div>
      <div class="meta"><span>${nat.flag} G${getGen(id)}</span><span>${showPrice ? formatCompactPrice(getPrice(ovr, shiny)) : ""}</span></div>
    </div>
  `;
}

function renderBoosterHtml(tier, label, extraClass = "", attrs = "") {
  const artMap = {
    bro: { id: 6, set: "SCARLET & VIOLET" },
    oro: { id: 25, set: "30TH CELEBRATION" },
    epi: { id: 150, set: "BLACK & WHITE EX" }
  };
  const info = artMap[tier] || artMap.oro;
  const artUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${info.id}.png`;
  return `
    <div class="tcg-pack-wrap ${tier} ${extraClass}" ${attrs}>
      <div class="tcg-top-flap"><div class="tcg-hole"></div></div>
      <div class="tcg-body">
        <div class="tcg-shine"></div>
        <div class="tcg-logo">POKÉMON</div>
        <img class="tcg-art" src="${artUrl}" data-id="${info.id}" data-shiny="0" onerror="fallbackImg(this)">
        <div class="tcg-set">${info.set}</div>
        <div class="tcg-count">${label}</div>
      </div>
    </div>
  `;
}

function drawChemLines(xiIds, formation, pitchId = "pitch-box", svgId = "chem-svg") {
  requestAnimationFrame(() => {
    const pitch = document.getElementById(pitchId);
    const svg = document.getElementById(svgId);
    if (!pitch || !svg) return;
    const pRect = pitch.getBoundingClientRect();
    const cards = pitch.querySelectorAll("[data-slot]");
    const centers = {};
    cards.forEach(el => {
      const r = el.getBoundingClientRect();
      centers[el.dataset.slot] = { x: r.left - pRect.left + r.width / 2, y: r.top - pRect.top + r.height / 2 };
    });
    const colors = ["#ff4d4d", "#ffa500", "#4cd964"];
    svg.innerHTML = (LINKS[formation] || []).map(([i, j]) => {
      const a = centers[i], b = centers[j];
      if (!a || !b) return "";
      const lvl = (xiIds[i] && xiIds[j]) ? linkLevel(xiIds[i], xiIds[j]) : 0;
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${colors[lvl]}" stroke-width="3" stroke-opacity="0.85" />`;
    }).join("");
  });
}

const NAV_ITEMS = [
  ["inicio", "Inicio"],
  ["xi", "Once"],
  ["pl", "Plantilla"],
  ["cantera", "Cantera"],
  ["mercado", "Mercado"],
  ["correo", "Correo"],
  ["en", "Entreno"],
  ["pa", "Partido"],
  ["li", "Liga"],
  ["copas", "Copas"],
  ["shop", "Tienda"]
];

function renderLayout(activeTab, contentHtml) {
  ensureState();
  const L = state.league;
  const jornada = Math.min(L.round + 1, L.fix.length);
  const unreadCount = (state.incomingOffers || []).filter(o => !o.read).length;

  APP.innerHTML = `
    <div class="header">
      <div class="banner">
        <b>${state.club}</b> <small>(Ranura ${activeSlot})</small><br>
        <small>Temporada ${state.year} · Jornada ${jornada}/${L.fix.length}</small>
      </div>
      <button class="grn" data-action="header-continue">Continuar ▶</button>
      <div class="chip"><b>${formatMoney(state.coins)}</b></div>
      <div class="chip">Copas: <b>${state.trophies}</b></div>
      <button class="sec" data-action="menu">Ranuras</button>
    </div>
    ${contentHtml}
    <div class="bnav">
      ${NAV_ITEMS.map(([id, label]) => `
        <button class="${activeTab === id ? "on" : ""}" data-nav="${id}">
          ${label}${id === "correo" && unreadCount > 0 ? `<span class="mail-badge">${unreadCount}</span>` : ""}
        </button>
      `).join("")}
    </div>
  `;
  applyTierClassesToDom();
}

export function renderLoader(progress = 15, statusText = "Conectando con la Pokédex...") {
  APP.innerHTML = `
    <div class="splash-screen">
      <div class="pokeball-loader"></div>
      <h1 class="hero-title">POKEDRAFT FC</h1>
      <div class="loading-bar-wrap"><div class="loading-bar-fill" style="width:${progress}%"></div></div>
      <p>${statusText}</p>
    </div>
  `;
  applyTierClassesToDom();
}

export function renderMenu() {
  if (applyRealClubEvolutions()) { save(); }
  forceEvolveOnceOnLoad();
  const slots = [1, 2, 3].map(s => ({ slot: s, info: getSlotSummary(s) }));
  APP.innerHTML = `
    <div class="splash-screen">
      <h1 class="hero-title">POKEDRAFT FC</h1>
      <div class="hero-sub">ESTADIO PIXEL ART · SOBRES TCG REALES · 20 EQUIPOS</div>
      <div class="hero-cards">${[6, 150, 384].map(id => renderCard(id, "", 0, false)).join("")}</div>
      <div class="slot-grid">
        ${slots.map(({ slot, info }) => info ? `
          <div class="panel">
            <b>Ranura ${slot}: ${info.club}</b><br>
            <small>Temp. ${info.year} · ${info.cards} cartas<br>${formatMoney(info.coins)}</small><br><br>
            <button class="grn" data-action="load-slot" data-slot="${slot}">Continuar</button>
            <button class="red" data-action="del-slot" data-slot="${slot}">Borrar</button>
          </div>
        ` : `
          <div class="panel">
            <b>Ranura ${slot} Vacía</b><br><small>Empieza con 2.500.000 ₽</small><br><br>
            <button data-action="new-game" data-slot="${slot}" data-mode="m">Manager</button>
            <button class="blu" data-action="new-game" data-slot="${slot}" data-mode="j">Jugador</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;
  applyTierClassesToDom();
}

function autoBestXI() {
  const slots = FORMATIONS[state.formation];
  const used = new Set();
  state.xi = Array(11).fill(null);
  const order = [...slots.keys()].sort((a, b) => (slots[a] === "POR" ? -1 : 0) - (slots[b] === "POR" ? -1 : 0));
  order.forEach(idx => {
    const slotPos = slots[idx];
    const exactCandidates = state.col.filter(c => !used.has(c.uid) && getPosPenalty(getPos(c.id), slotPos) === 0);
    const pool = exactCandidates.length ? exactCandidates : state.col.filter(c => !used.has(c.uid));
    let bestCard = null, bestVal = -999;
    pool.forEach(card => {
      const pen = getPosPenalty(getPos(card.id), slotPos);
      const val = getEffectiveOVR(card.id, true) - pen * 3;
      if (val > bestVal) { bestVal = val; bestCard = card; }
    });
    if (bestCard) { used.add(bestCard.uid); state.xi[idx] = bestCard.uid; }
  });
}

function getClubXIIds() {
  return state.xi.map(uid => state.col.find(c => c.uid === uid)?.id || null);
}

function refreshDynamicOffers() {
  state.academyOffers = [];
  const acCount = Math.floor(Math.random() * 3) + 1;
  for (let i = 0; i < acCount; i++) {
    const id = randomPokemonId(Math.random, false, "base");
    state.academyOffers.push({ id, cost: i === 0 && Math.random() < 0.5 ? 0 : (380000 + Math.floor(Math.random() * 520000)) });
  }

  state.incomingOffers = [];
  const sellable = state.col.filter(c => !state.xi.includes(c.uid));
  const offerCount = Math.min(sellable.length, Math.random() < 0.2 ? 1 : Math.random() < 0.65 ? 2 : 3);
  const shuffled = [...sellable].sort(() => Math.random() - 0.5);
  const jornadaActual = Math.min((state.league?.round || 0) + 1, 38);

  for (let i = 0; i < offerCount; i++) {
    const pick = shuffled[i];
    const clubName = CITIES[Math.floor(Math.random() * CITIES.length)];
    const pokeName = formatName(pick.id, pick.uid);
    state.incomingOffers.push({
      uid: pick.uid,
      id: pick.id,
      nat: pick.nat,
      shiny: Boolean(pick.shiny),
      club: clubName,
      email: `fichajes@${clubName.toLowerCase().replace(/[^a-z0-9]/g, "")}fc.pk`,
      subject: `Oferta formal por ${pokeName} · ${clubName}`,
      dateLabel: `J${jornadaActual}`,
      read: false,
      offer: Math.round(getPrice(getEffectiveOVR(pick.id, true), Boolean(pick.shiny)) * (0.85 + Math.random() * 0.45))
    });
  }
  selectedMailIdx = 0;

  state.marketTargets = [];
  for (let i = 0; i < 4; i++) {
    const id = randomPokemonId(Math.random, false, "evolved");
    const shiny = rollShiny(Math.random, 0.75);
    state.marketTargets.push({
      id,
      shiny,
      club: CITIES[Math.floor(Math.random() * CITIES.length)],
      ask: getPrice(getEffectiveOVR(id, false), shiny)
    });
  }
}

function renderMailInbox() {
  const mails = state.incomingOffers || [];
  if (selectedMailIdx >= mails.length) selectedMailIdx = Math.max(0, mails.length - 1);
  const activeMail = mails[selectedMailIdx] || null;
  if (activeMail && !activeMail.read) {
    activeMail.read = true;
    save();
  }

  const readerHtml = activeMail ? `
    <div class="gmail-reader">
      <div class="between" style="border-bottom:2px solid #cbd5e1;padding-bottom:8px">
        <div>
          <div class="mail-subject"><b>${activeMail.subject}</b></div>
          <small style="color:#475569">De: <b>${activeMail.club}</b> &lt;${activeMail.email}&gt;</small>
        </div>
        <small>${activeMail.dateLabel}</small>
      </div>
      <p class="mail-body">
        Estimado mánager de <b>${state.club}</b>,<br><br>
        Desde la dirección deportiva de <b>${activeMail.club}</b> seguimos muy de cerca la evolución de
        <b>${formatName(activeMail.id, activeMail.uid)}</b>. Queremos presentar una propuesta económica por su traspaso:
      </p>
      <div class="mail-offer-box">
        ${renderCard(activeMail.id, "", 0, false, activeMail.uid, activeMail.nat, activeMail.shiny)}
        <div class="mail-offer-info">
          <div class="mail-player-title">Jugador: <b>${formatName(activeMail.id, activeMail.uid)}</b> (${getPos(activeMail.id)})</div>
          <div class="mail-price">Oferta: <b>${formatMoney(activeMail.offer)}</b></div>
          <div class="row" style="justify-content:flex-start;margin-top:8px">
            <button class="grn" data-action="accept-offer" data-idx="${selectedMailIdx}">Aceptar oferta</button>
            <button class="red" data-action="reject-offer" data-idx="${selectedMailIdx}">Rechazar</button>
          </div>
        </div>
      </div>
    </div>
  ` : `
    <div class="gmail-reader" style="display:flex;align-items:center;justify-content:center;text-align:center">
      <div>
        <div class="mail-subject" style="margin-bottom:6px">Bandeja vacía</div>
        <small style="color:#475569">No hay ofertas de otros clubes pendientes en este momento.</small>
      </div>
    </div>
  `;

  renderLayout("correo", `
    <h2>Correo · Ofertas de Traspaso</h2>
    <div class="gmail-shell">
      <div class="gmail-list">
        <div class="gmail-top">
          <b>Recibidos (${mails.length})</b>
          <small>PokéMail</small>
        </div>
        ${mails.map((m, i) => `
          <div class="mail-item ${!m.read ? "unread" : ""} ${i === selectedMailIdx ? "active" : ""}" data-action="select-mail" data-idx="${i}">
            <div class="between"><b>${m.club}</b><span>${m.dateLabel}</span></div>
            <div class="mail-preview">${m.subject}</div>
            <div style="color:#15803d;margin-top:2px">${formatMoney(m.offer)}</div>
          </div>
        `).join("") || `<div class="mail-empty">Sin mensajes en recibidos.</div>`}
      </div>
      ${readerHtml}
    </div>
  `);
}

function openBioModal(uid) {
  const card = state.col.find(c => c.uid === uid);
  if (!card) return;
  const id = card.id;
  const shiny = Boolean(card.shiny);
  const st = getStats(id, true);
  const ovr = getEffectiveOVR(id, true);
  const atk = getAttackInfo(id);
  const cr = state.career[uid] || { goals: 0, saves: 0, steals: 0, matches: 0 };
  const bio = BIO_LINES[id % BIO_LINES.length];
  const types = getPokemon(id).types.map(t => TYPE_ES[t] || t.toUpperCase()).join(" / ");

  const old = document.getElementById("bio-overlay");
  if (old) old.remove();

  const ov = document.createElement("div");
  ov.id = "bio-overlay";
  ov.className = "bio-overlay";
  ov.innerHTML = `
    <div class="bio-modal">
      <div class="between">
        <b class="bio-title">${formatName(id, uid)} · ${getPos(id)} ${shiny ? "✨ SHINY" : ""}</b>
        <button class="red" data-action="close-bio">X</button>
      </div>
      <div class="bio-top" style="margin-top:10px">
        ${renderCard(id, "", 0, false, uid, null, shiny)}
        <div class="bio-details">
          <div>Media actual: <b>${ovr}</b></div>
          <div>Tipos: <b>${types}</b></div>
          <div>${(isLegendary(id) || shiny) ? "<b>Bonus x9 en vitaminas activo</b>" : "Vitaminas estándar (+2)"}</div>
          <div>Partidos: <b>${cr.matches}</b> · Goles: <b>${cr.goals}</b> · Paradas: <b>${cr.saves}</b></div>
          <p class="bio-text">${bio}</p>
        </div>
      </div>
      <div class="bio-stats">
        <div class="bio-stat-box">RIT<b><br>${st.rit}</b></div>
        <div class="bio-stat-box">TIR<b><br>${st.tir}</b></div>
        <div class="bio-stat-box">PAS<b><br>${st.pas}</b></div>
        <div class="bio-stat-box">REG<b><br>${st.reg}</b></div>
        <div class="bio-stat-box">DEF<b><br>${st.def}</b></div>
        <div class="bio-stat-box">FIS<b><br>${st.fis}</b></div>
      </div>
      <div class="bio-atk-label"><b>Ataques en partido:</b></div>
      <div class="bio-attacks">
        <span class="atk-pill">${atk.name}</span>
        <span class="atk-pill">Disparo Potente</span>
        <span class="atk-pill">Remate Aéreo</span>
      </div>
    </div>
  `;
  document.body.appendChild(ov);
}

function renderClubHome() {
  if (applyRealClubEvolutions()) { save(); }
  if (syncClubEvolutionsAndXI()) { save(); }
  const L = state.league;
  const standing = [...L.teams].sort((a, b) => b.pt - a.pt || (b.gf - b.gc) - (a.gf - a.gc));
  const pos = standing.findIndex(t => t.me) + 1;
  const myCards = state.xi.map(uid => state.col.find(c => c.uid === uid)).filter(Boolean);
  const myIds = myCards.map(c => c.id);
  const myAvg = myIds.length ? (myIds.reduce((s, id) => s + getEffectiveOVR(id, true), 0) / myIds.length) : 0;
  const totalVal = state.col.reduce((s, c) => s + getPrice(getEffectiveOVR(c.id, true), Boolean(c.shiny)), 0);

  const match = L.fix[L.round]?.find(p => p.includes(0));
  const rival = match ? L.teams[match[0] === 0 ? match[1] : match[0]] : { name: "Fin Liga", str: 75 };
  const myStar = myCards[0] || { id: 6, shiny: false };
  const rivStar = generateRivalXI(rival.str || 75, "4-3-3")[0] || 22;
  const trio = myCards.slice(0, 3);
  while (trio.length < 3) trio.push({ id: 6, shiny: false });
  const capId = myIds[0] || 6;

  renderLayout("inicio", `
    <div class="home-grid">
      <div class="vs-banner">
        <div class="vs-top-pill">Liga · Jornada ${Math.min(L.round + 1, L.fix.length)}</div>
        <div class="vs-teams">
          <div class="vs-team-box"><b>${state.club}</b>Media ${myAvg.toFixed(0)}</div>
          <div class="vs-center">VS</div>
          <div class="vs-team-box"><b>${rival.name}</b>Media ${rival.str}</div>
        </div>
        <div class="vs-sprites">
          <img data-id="${myStar.id}" data-shiny="${myStar.shiny ? "1" : "0"}" src="${spriteUrls(myStar.id, myStar.shiny)[0]}" onerror="fallbackImg(this)">
          <img class="flip" data-id="${rivStar}" data-shiny="0" src="${spriteUrls(rivStar, false)[0]}" onerror="fallbackImg(this)">
        </div>
        <div class="vs-footer">
          <div class="vs-meta">En casa · Estadio PokéDraft · 18:00</div>
          <button class="grn vs-play-btn" data-nav="pa">¡Al partido!</button>
        </div>
      </div>

      <div class="club-card">
        <div class="between">
          <div>
            <b class="club-title">${state.club}</b><br>
            <small>${LEAGUES[0].name}</small>
          </div>
          <button class="sec" data-action="rename-club">Editar club</button>
        </div>
        <div class="club-trio">
          ${trio.map(c => `<img data-id="${c.id}" data-shiny="${c.shiny ? "1" : "0"}" src="${spriteUrls(c.id, c.shiny)[0]}" onerror="fallbackImg(this)">`).join("")}
        </div>
        <div class="club-stats-grid">
          <div class="mini-stat-box">Liga<b>${pos}º / 20</b></div>
          <div class="mini-stat-box">Media<b>${myAvg.toFixed(0)}</b></div>
          <div class="mini-stat-box">Valor<b>${formatCompactPrice(totalVal)}</b></div>
          <div class="mini-stat-box">Suplentes<b>${getBenchCount()}/${MAX_BENCH}</b></div>
          <div class="mini-stat-box">Afición<b>${(state.fans / 1000).toFixed(1)}k</b></div>
          <div class="mini-stat-box">Capitán<b>${formatName(capId)}</b></div>
        </div>
      </div>
    </div>
  `);
}

function renderPitchLines(slots, renderSlotFn) {
  const rows = [
    ["EI", "DEL", "ED"],
    ["MC"],
    ["LI", "DFC", "LD"],
    ["POR"]
  ];

  return rows.map(group => {
    const html = slots
      .map((p, i) => (group.includes(p) ? renderSlotFn(i) : ""))
      .join("");
    return html ? `<div class="row">${html}</div>` : "";
  }).join("");
}

function renderClubXI() {
  if (applyRealClubEvolutions()) { save(); }
  if (syncClubEvolutionsAndXI()) { save(); }
  const slots = FORMATIONS[state.formation];
  const xiIds = getClubXIIds();
  const rating = calcTeamRating(xiIds, state.formation, null, false, true);
  const chem = calcChemistry(xiIds, state.formation);
  const bench = state.col.filter(c => !state.xi.includes(c.uid)).sort((a, b) => getEffectiveOVR(b.id, true) - getEffectiveOVR(a.id, true));

  const renderSlot = idx => {
    const card = state.col.find(c => c.uid === state.xi[idx]);
    if (!card) return `<div class="card empty" data-slot="${idx}" data-drop-slot="${idx}">+${slots[idx]}</div>`;
    const pen = getPosPenalty(getPos(card.id), slots[idx]);
    return renderCard(card.id, `draggable="true" data-drag-uid="${card.uid}" data-action="view-bio" data-uid="${card.uid}" data-slot="${idx}" data-drop-slot="${idx}"`, pen, true, card.uid, null, card.shiny);
  };

  renderLayout("xi", `
    <h2>Alineación (${state.formation}) · Toca un titular para ver su biografía</h2>
    <div class="panel between">
      <div>
        <select id="club-fm-select">${Object.keys(FORMATIONS).map(f => `<option ${f === state.formation ? "selected" : ""}>${f}</option>`).join("")}</select>
        <button data-action="best-xi">Mejor Once</button>
      </div>
      <div class="row">
        <div class="chip"><b>${rating.toFixed(1)}</b> Media</div>
        <div class="chip"><b>${chem}</b> Química</div>
      </div>
    </div>
    <div class="grid-2">
      <div class="pitch-wrap"><div class="pitch" id="pitch-box"><svg id="chem-svg"></svg>${renderPitchLines(slots, renderSlot)}</div></div>
      <div class="panel"><b>Suplentes (${bench.length}/${MAX_BENCH})</b><div class="bench-list" style="margin-top:8px">${bench.map(c => renderCard(c.id, `draggable="true" data-drag-uid="${c.uid}" data-action="view-bio" data-uid="${c.uid}"`, 0, true, c.uid, null, c.shiny)).join("")}</div></div>
    </div>
  `);
  drawChemLines(xiIds, state.formation);
}

function renderSquadList() {
  if (applyRealClubEvolutions()) { save(); }
  if (syncClubEvolutionsAndXI()) { save(); }
  const sorted = [...state.col].sort((a, b) => getEffectiveOVR(b.id, true) - getEffectiveOVR(a.id, true));
  renderLayout("pl", `
    <h2>Plantilla (${state.col.length} · Suplentes: ${getBenchCount()}/${MAX_BENCH})</h2>
    <div class="panel">
      <table>
        <tr><th></th><th>Nombre</th><th>Pos</th><th>OVR</th><th>G/P/C</th><th>Acción</th></tr>
        ${sorted.map(c => {
          const ovr = getEffectiveOVR(c.id, true);
          const cr = state.career[c.uid] || { goals: 0, saves: 0, steals: 0 };
          return `
            <tr>
              <td><img data-id="${c.id}" data-shiny="${c.shiny ? "1" : "0"}" src="${spriteUrls(c.id, c.shiny)[0]}" onerror="fallbackImg(this)" width="34"></td>
              <td><b>${formatName(c.id, c.uid)}</b> ${c.shiny ? "✨" : ""} ${c.nat?.flag || ""}<br><small style="color:#b45309">${state.motes[c.uid] || ""}</small></td>
              <td>${getPos(c.id)}</td><td><b>${ovr}</b></td><td>${cr.goals}/${cr.saves}/${cr.steals}</td>
              <td>
                <button class="sec" data-action="rename-poke" data-uid="${c.uid}">Editar</button>
                <button class="red" data-action="sell-card" data-uid="${c.uid}">${formatCompactPrice(getSellPrice(ovr, c.shiny))}₽</button>
              </td>
            </tr>`;
        }).join("")}
      </table>
    </div>
  `);
}

function renderAcademy() {
  if (!state.academyOffers.length) refreshDynamicOffers();
  renderLayout("cantera", `
    <h2>Cantera Juvenil</h2>
    <div class="panel">
      <div class="academy-guide">
        <b>¿Cómo funciona la Cantera?</b>
        <p style="margin:6px 0 0;line-height:1.5">
          Aquí puedes fichar promesas jóvenes (hasta <b>6</b> en cantera). Cada jornada de liga que juegues suma <b>1 partido</b> a tus juveniles.
          Cuando completen los partidos requeridos (<b>4 partidos</b>), se activará el botón <b>Subir</b> para pasarlos a tu club como carta normal (siempre que tengas hueco en suplentes, máx. ${MAX_BENCH}). Las ofertas de cantera se renuevan cada jornada.
        </p>
      </div>
    </div>
    <div class="panel">
      <b>Tu Cantera (${state.academy.length}/6)</b>
      <div class="row" style="margin-top:8px">
        ${state.academy.map((p, idx) => `
          <div>
            ${renderCard(p.id, "", 0, false)}
            <div style="text-align:center">
              <small>${p.matchesDone}/${p.target} partidos</small><br>
              ${p.matchesDone >= p.target ? `<button class="grn" data-action="promote-kid" data-idx="${idx}">Subir</button>` : `<small>Creciendo...</small>`}
            </div>
          </div>
        `).join("") || "<small>Sin juveniles aún.</small>"}
      </div>
    </div>
    <div class="panel">
      <b>Ofertas de esta jornada</b>
      <div class="row" style="margin-top:8px">
        ${state.academyOffers.map((o, idx) => `
          <div>
            ${renderCard(o.id, "", 0, false)}
            <div style="text-align:center"><button class="${o.cost === 0 ? "grn" : ""}" data-action="sign-kid" data-idx="${idx}">${o.cost === 0 ? "Gratis" : formatMoney(o.cost)}</button></div>
          </div>
        `).join("")}
      </div>
    </div>
  `);
}

function renderMarket() {
  if (!state.marketTargets.length) refreshDynamicOffers();
  renderLayout("mercado", `
    <h2>Mercado de Fichajes (Suplentes: ${getBenchCount()}/${MAX_BENCH})</h2>
    <div class="panel">
      <div class="between">
        <b>Ofertas de clubes (${state.incomingOffers.length})</b>
        <button class="blu" data-nav="correo">Abrir Correo</button>
      </div>
      <small style="display:block;margin-top:6px">Las ofertas formales llegan a tu bandeja de <b>Correo</b> para revisarlas y responder.</small>
    </div>
    <div class="panel">
      <b>Estrellas disponibles</b>
      <div class="row" style="margin-top:10px">
        ${state.marketTargets.map((t, idx) => `
          <div style="text-align:center">
            ${renderCard(t.id, "", 0, true, null, null, t.shiny)}
            <small>${t.club}</small><br>
            <button data-action="make-offer" data-idx="${idx}">Pide ${formatMoney(t.ask)}</button>
          </div>
        `).join("")}
      </div>
    </div>
  `);
}

function renderTraining() {
  if (applyRealClubEvolutions()) { save(); }
  if (syncClubEvolutionsAndXI()) { save(); }
  renderLayout("en", `
    <h2>Vitaminas y Entrenamiento · Legendarios y Shinys multiplican x9</h2>
    <div class="panel">
      <div class="train-bar">
        ${CONSUMABLES.map(it => `<div class="chip">${getVitaminImg(it.key)} ${it.name} (${VITAMIN_SUBE[it.key] || "+2"}): <b>x${state.items[it.key] || 0}</b></div>`).join("")}
      </div>
    </div>
    <div class="train-grid">
      ${state.xi.map(uid => {
        const c = state.col.find(x => x.uid === uid);
        if (!c) return "";
        const boost = getVitaminBoostAmount(c.id, c.shiny);
        const multLabel = boost > 2 ? ` (+${boost} x9)` : ` (+${boost})`;
        return `
          <div class="train-card">
            ${renderCard(c.id, "", 0, false, c.uid, null, c.shiny)}
            <div class="vit-btn-grid">
              ${CONSUMABLES.map(it => `
                <button class="vit-btn" title="${it.name}: sube ${boost} en ${it.stat}" data-action="use-item" data-id="${c.id}" data-shiny="${c.shiny ? "1" : "0"}" data-key="${it.key}">
                  ${getVitaminImg(it.key)} <span>${multLabel}</span>
                </button>
              `).join("")}
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `);
}

function renderMiniPitch(xiIds, formation, pitchId, svgId) {
  const slots = FORMATIONS[formation];
  const renderSlot = idx => {
    const id = xiIds[idx];
    if (!id) return `<div class="card empty" data-slot="${idx}">+${slots[idx]}</div>`;
    const pen = getPosPenalty(getPos(id), slots[idx]);
    return renderCard(id, `data-slot="${idx}"`, pen, false);
  };
  return `<div class="pitch-wrap"><div class="pitch mini" id="${pitchId}"><svg id="${svgId}"></svg>${renderPitchLines(slots, renderSlot)}</div></div>`;
}

function renderMatchPreview() {
  if (syncClubEvolutionsAndXI()) { save(); }
  const L = state.league;
  if (L.round >= L.fix.length) {
    renderLayout("pa", `<h2>Fin de Liga (38/38)</h2><div class="panel"><button class="grn" data-action="finish-season">Cerrar Temporada</button></div>`);
    return;
  }
  const match = L.fix[L.round].find(pair => pair.includes(0));
  const rival = L.teams[match[0] === 0 ? match[1] : match[0]];
  const myIds = getClubXIIds();
  const rivalIds = generateRivalXI(rival.str, "4-3-3");
  const myStr = calcTeamRating(myIds, state.formation, null, false, true);

  renderLayout("pa", `
    <h2>Jornada ${L.round + 1}/${L.fix.length}: ${state.club} vs ${rival.name}</h2>
    <div class="grid-match">
      <div class="panel"><b>${state.club}</b> · Media ${myStr.toFixed(1)} · Q ${calcChemistry(myIds, state.formation)}${renderMiniPitch(myIds, state.formation, "p-me", "chem-svg-me")}</div>
      <div class="panel"><b>${rival.name}</b> · Media ${rival.str} · Q ${calcChemistry(rivalIds, "4-3-3")}${renderMiniPitch(rivalIds, "4-3-3", "p-riv", "chem-svg-riv")}</div>
    </div>
    <div class="panel" style="text-align:center">
      <button class="grn" data-action="play-round">Jugar Partido en Directo</button>
    </div>
  `);
  drawChemLines(myIds, state.formation, "p-me", "chem-svg-me");
  drawChemLines(rivalIds, "4-3-3", "p-riv", "chem-svg-riv");
}

function renderLeagueTable() {
  const L = state.league;
  const standing = [...L.teams].sort((a, b) => b.pt - a.pt || (b.gf - b.gc) - (a.gf - a.gc));
  renderLayout("li", `
    <h2>Liga Pokémon · Jornada ${Math.min(L.round + 1, L.fix.length)}/${L.fix.length}</h2>
    <div class="panel">
      <table>
        <tr><th>#</th><th>Equipo</th><th>PJ</th><th>GF</th><th>GC</th><th>Pts</th></tr>
        ${standing.map((t, i) => `<tr class="${t.me ? "me" : ""}"><td>${i + 1}</td><td>${t.name}</td><td>${t.pj}</td><td>${t.gf}</td><td>${t.gc}</td><td><b>${t.pt}</b></td></tr>`).join("")}
      </table>
    </div>
  `);
}

function renderTournaments() {
  renderLayout("copas", `
    <h2>Torneos Internacionales</h2>
    <div class="grid-match">
      ${TOURNAMENTS.map((t, idx) => `
        <div class="panel" style="text-align:center">
          <b>${t.name}</b><br><small>Premio: <b>${formatMoney(t.prize)}</b><br>Nivel rival: ${t.rivalBase}</small><br><br>
          <button class="grn" data-action="play-cup" data-idx="${idx}">Disputar Final</button>
        </div>
      `).join("")}
    </div>
  `);
}

function renderShop() {
  const packNotes = {
    bro: "1ª evo / base · Bronce · Posibilidad Shiny",
    oro: "2ª y 3ª evo · Plata/Oro · Posibilidad Shiny",
    epi: "3ª evo / singulares · Épica/Legendaria · Shiny"
  };

  renderLayout("shop", `
    <h2>Tienda: Sobres TCG y Vitaminas</h2>
    <div class="panel">
      <b>Sobres Pokémon TCG (Suplentes: ${getBenchCount()}/${MAX_BENCH})</b>
      <div class="row" style="margin-top:18px;gap:22px">
        ${PACKS.map((p, idx) => `
          <div style="text-align:center">
            ${renderBoosterHtml(p.tier, "5 CARTAS", "", `data-action="buy-pack" data-idx="${idx}"`)}
            <div style="margin-top:10px">
              <button data-action="buy-pack" data-idx="${idx}">${p.name}<br>${formatMoney(p.cost)}</button><br>
              <small style="display:block;margin-top:6px;max-width:185px">${packNotes[p.tier] || ""}</small>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
    <div class="panel">
      <b>Vitaminas Pokémon (+2 base · x9 en Legendarios y Shinys)</b>
      <div class="row" style="margin-top:12px">
        ${CONSUMABLES.map(it => `
          <div class="chip" style="flex-direction:column;min-width:135px;padding:10px">
            ${getVitaminImg(it.key, "vit-sprite-lg")}
            <b>${it.name}</b><small>${VITAMIN_SUBE[it.key] || it.stat}</small>
            <button class="grn" data-action="buy-item" data-key="${it.key}">${formatMoney(it.cost)}</button>
          </div>
        `).join("")}
      </div>
    </div>
  `);
}

function triggerFlash(type = "white") {
  const el = document.createElement("div");
  el.className = `flash-overlay ${type}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function triggerShake(big = false) {
  const target = document.getElementById("pack-mat") || document.body;
  target.classList.remove("shake-sm", "shake-lg");
  void target.offsetWidth;
  target.classList.add(big ? "shake-lg" : "shake-sm");
}

function spawnSparks(x, y, colors, count = 24) {
  for (let i = 0; i < count; i++) {
    const sp = document.createElement("div");
    sp.className = "spark-fx";
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 80 + Math.random() * 170;
    sp.style.left = x + "px";
    sp.style.top = y + "px";
    sp.style.background = colors[i % colors.length];
    sp.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    sp.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
    document.body.appendChild(sp);
    setTimeout(() => sp.remove(), 900);
  }
}

function renderPackSidebarHtml() {
  const xiCards = state.xi.map(uid => state.col.find(c => c.uid === uid)).filter(Boolean);
  const benchCards = state.col.filter(c => !state.xi.includes(c.uid));

  const rowItem = c => {
    const ovr = getEffectiveOVR(c.id, true);
    const val = getSellPrice(ovr, c.shiny);
    return `
      <div class="pack-mini-row">
        <div><b>${formatName(c.id, c.uid)}</b> ${c.shiny ? "✨" : ""} (${getPos(c.id)} · ${ovr})</div>
        <button class="red" data-action="pack-sell-existing" data-uid="${c.uid}">Vender +${formatCompactPrice(val)}</button>
      </div>
    `;
  };

  return `
    <div class="pack-sidebar" id="pack-sidebar">
      <div class="between" style="margin-bottom:6px">
        <b>Tu Club</b>
        <button class="sec pack-mini-btn" data-action="pack-go-squad">Ir a Plantilla</button>
      </div>
      <div style="margin-bottom:8px"><b>Once (${xiCards.length})</b>${xiCards.map(rowItem).join("") || "<small>Vacío</small>"}</div>
      <div><b>Suplentes (${benchCards.length}/${MAX_BENCH})</b>${benchCards.map(rowItem).join("") || "<small>Sin suplentes</small>"}</div>
    </div>
  `;
}

function refreshPackSidebarAndButtons() {
  const sb = document.getElementById("pack-sidebar");
  if (sb) sb.outerHTML = renderPackSidebarHtml();
  renderMatControls();
}

const RARITY_META = {
  bro: { txt: "BRONCE", col: "#fb923c", sparks: ["#fb923c", "#fdba74", "#fff"], count: 14 },
  pla: { txt: "PLATA", col: "#e2e8f0", sparks: ["#e2e8f0", "#94a3b8", "#fff"], count: 18 },
  oro: { txt: "ORO", col: "#ffd43b", sparks: ["#ffd43b", "#f59e0b", "#fff"], count: 24 },
  epi: { txt: "ÉPICA", col: "#c084fc", sparks: ["#c084fc", "#a855f7", "#fff"], count: 34 },
  leg: { txt: "LEGENDARIA", col: "#ffd43b", sparks: ["#ffd43b", "#ff4d4d", "#38bdf8", "#c084fc", "#fff"], count: 54 }
};

function triggerCardFlipFx(item, cardEl) {
  const rarity = getRarity(item.id);
  const meta = RARITY_META[rarity] || RARITY_META.bro;
  if (cardEl) {
    cardEl.classList.remove(`reveal-${rarity}`);
    void cardEl.offsetWidth;
    cardEl.classList.add(`reveal-${rarity}`);
    const rect = cardEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (rarity === "leg") { triggerFlash("leg"); triggerShake(true); }
    else if (rarity === "epi") { triggerFlash("epic"); triggerShake(false); }
    else if (rarity === "oro") { triggerFlash("gold"); }
    spawnSparks(cx, cy, item.shiny ? ["#38bdf8", "#ffd43b", "#f472b6", "#fff"] : meta.sparks, item.shiny ? meta.count + 12 : meta.count);
  }
}

function flipPackCardAt(idx) {
  const item = packItems[idx];
  if (!item || item.revealed) return;
  item.revealed = true;
  packActiveIdx = idx;
  renderTableclothBoard();
  const el = document.querySelector(`.mat-card-slot[data-mat-idx="${idx}"] .card`);
  triggerCardFlipFx(item, el);
}

function flipAllPackCards() {
  packItems.forEach((item, idx) => {
    if (!item.revealed) {
      item.revealed = true;
      packActiveIdx = idx;
    }
  });
  renderTableclothBoard();
  packItems.forEach((item, idx) => {
    const el = document.querySelector(`.mat-card-slot[data-mat-idx="${idx}"] .card`);
    triggerCardFlipFx(item, el);
  });
}

function renderMatControls() {
  const ctrl = document.getElementById("mat-controls");
  if (!ctrl || !packItems.length) return;

  const allRevealed = packItems.every(it => it.revealed);
  const allDecided = packItems.every(it => it.kept !== null);
  const current = packItems[packActiveIdx] || packItems[0];
  const benchFull = getBenchCount() >= MAX_BENCH;

  if (!allRevealed) {
    ctrl.innerHTML = `
      <p class="pack-stack-hint">Toca una carta boca abajo en el mantel para darle la vuelta, o destápalas todas de golpe.</p>
      <div class="row">
        <button class="blu" data-action="flip-all-cards">Dar la vuelta a todas</button>
      </div>
    `;
    return;
  }

  if (allDecided) {
    const keptCount = packItems.filter(d => d.kept).length;
    const totalSold = packItems.reduce((s, d) => s + (d.soldAmount || 0), 0);
    ctrl.innerHTML = `
      <p class="pack-summary-text">¡Listo! Fichadas: <b>${keptCount}</b> · Vendidas: <b>${formatMoney(totalSold)}</b></p>
      <div class="row">
        <button class="grn" data-action="pack-done">Continuar</button>
      </div>
    `;
    return;
  }

  const ovr = getEffectiveOVR(current.id, false);
  const sellVal = getSellPrice(ovr, current.shiny);
  const rarity = getRarity(current.id);
  const meta = RARITY_META[rarity] || RARITY_META.bro;
  const statusTxt = current.kept === true ? "FICHADA" : current.kept === false ? `VENDIDA (+${formatCompactPrice(current.soldAmount)})` : "PENDIENTE";

  ctrl.innerHTML = `
    <p class="rarity-callout" style="color:${meta.col}">
      Carta ${packActiveIdx + 1}/${packItems.length}: <b>${formatName(current.id)}</b> ${current.shiny ? "✨ SHINY" : ""} · ${meta.txt} (${statusTxt})
    </p>
    <div class="row" id="pack-decision-btns">
      <button class="grn" ${current.kept !== null || benchFull ? "disabled" : ""} data-action="pack-keep">${benchFull ? `Banquillo lleno (${MAX_BENCH})` : "Fichar al Club"}</button>
      <button class="red" ${current.kept !== null ? "disabled" : ""} data-action="pack-sell">Vender (+${formatMoney(sellVal)})</button>
      <button class="blu" data-action="flip-all-cards">Voltear todas</button>
    </div>
  `;
}

function renderTableclothBoard() {
  const board = document.getElementById("tablecloth-board");
  if (!board) return;

  board.innerHTML = packItems.map((item, idx) => {
    const isSelected = idx === packActiveIdx;
    const decBadge = item.kept === true
      ? `<div class="mat-badge kept">FICHADA</div>`
      : item.kept === false
        ? `<div class="mat-badge sold">VENDIDA</div>`
        : "";

    if (!item.revealed) {
      return `
        <div class="mat-card-slot ${isSelected ? "selected" : ""}" data-mat-idx="${idx}" data-action="flip-mat-card" data-idx="${idx}">
          <div class="card-back-face">
            <div class="card-back-inner">
              <div class="card-back-ball"></div>
              <span>VOLTEAR</span>
            </div>
          </div>
          ${decBadge}
        </div>
      `;
    }

    const extraClasses = [
      isSelected ? "selected" : "",
      item.kept === true ? "is-kept" : "",
      item.kept === false ? "is-sold" : ""
    ].filter(Boolean).join(" ");

    return `
      <div class="mat-card-slot revealed ${extraClasses}" data-mat-idx="${idx}" data-action="select-mat-card" data-idx="${idx}">
        ${renderCard(item.id, "", 0, true, null, null, item.shiny)}
        ${decBadge}
      </div>
    `;
  }).join("");

  renderMatControls();
}

function showPackReveal(items, title, tier, isGodPack, onDone) {
  afterPackCallback = onDone;
  packItems = items.map(it => ({
    id: it.id,
    shiny: Boolean(it.shiny),
    revealed: false,
    kept: null,
    soldAmount: 0
  }));
  packActiveIdx = 0;
  packBusy = false;

  const existing = document.getElementById("pack-overlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "pack-overlay";
  overlay.className = "pack-overlay";
  overlay.innerHTML = `
    <div class="pack-shell">
      <div class="pack-mat-border tablecloth-mat" id="pack-mat">
        <div class="between" style="width:100%;margin-bottom:8px">
          <h2 style="margin:0">${title} ${isGodPack ? "¡GODPACK!" : ""}</h2>
          <button class="sec" data-action="pack-go-squad">Ir a Plantilla</button>
        </div>
        <div id="pack-stage">
          ${renderBoosterHtml(tier, "TOCA PARA RASGAR", "lg", 'id="pack-opener" data-action="rip-pack"')}
          <p class="pack-hint">Pulsa el sobre para rasgarlo y desplegar las 5 cartas en el mantel</p>
        </div>
        <div id="mat-stage" style="display:none;width:100%">
          <div id="tablecloth-board" class="tablecloth-board"></div>
          <div id="mat-controls" class="mat-controls"></div>
        </div>
      </div>
      ${renderPackSidebarHtml()}
    </div>
  `;
  document.body.appendChild(overlay);
}

function advanceToNextUndecidedOrFinish() {
  const nextIdx = packItems.findIndex(it => it.kept === null);
  if (nextIdx >= 0) {
    packActiveIdx = nextIdx;
  }
  renderTableclothBoard();
}

async function animateMatch(homeName, awayName, gH, gA, xiIds, rivalIds = []) {
  const mySprites = {}, rivSprites = {};
  const activeIds = xiIds.filter(Boolean);
  const activeRivIds = (rivalIds.length ? rivalIds : [130, 149, 248, 376, 445]).filter(Boolean);
  activeIds.forEach(id => { const i = new Image(); i.src = spriteUrls(id, false)[0]; mySprites[id] = i; });
  activeRivIds.forEach(id => { const i = new Image(); i.src = spriteUrls(id, false)[0]; rivSprites[id] = i; });

  const events = [];
  for (let i = 0; i < gH; i++) { const pId = activeIds[Math.floor(Math.random() * activeIds.length)] || 6; events.push({ min: 8 + Math.floor(Math.random() * 76), type: "goal", side: 0, pId, atk: getAttackInfo(pId) }); }
  for (let i = 0; i < gA; i++) { const rId = activeRivIds[Math.floor(Math.random() * activeRivIds.length)] || 149; events.push({ min: 8 + Math.floor(Math.random() * 76), type: "goal", side: 1, pId: rId, atk: getAttackInfo(rId) }); }
  for (let i = 0; i < 3; i++) { const pId = activeIds[Math.floor(Math.random() * activeIds.length)] || 9; events.push({ min: 10 + Math.floor(Math.random() * 72), type: i % 2 === 0 ? "save" : "miss", side: 0, pId, atk: getAttackInfo(pId) }); }
  events.sort((a, b) => a.min - b.min);

  APP.innerHTML = `
    <h2>Partido en Directo</h2>
    <div class="panel" style="text-align:center">
      <div class="live-score-box" id="live-score">${homeName} 0 - 0 ${awayName} · 0'</div>
      <canvas id="match-cv" class="match-canvas" width="640" height="320"></canvas>
      <div id="live-log" class="chip fixed-comment-box">Rueda el balón en el estadio.</div>
    </div>
  `;
  applyTierClassesToDom();

  const cv = document.getElementById("match-cv"), ctx = cv.getContext("2d");
  const scoreEl = document.getElementById("live-score"), logEl = document.getElementById("live-log");
  let curA = 0, curB = 0, ballX = 320, ballY = 160, particles = [];

  for (let m = 0; m <= 90; m += 2) {
    const ev = events.find(e => e.min >= m - 1 && e.min <= m);
    let shake = 0, banner = null;

    if (ev) {
      if (ev.type === "goal" && ev.side === 0) {
        curA++; ballX = 602; ballY = 160; shake = 12;
        banner = { text: `GOL · ${ev.atk.name.toUpperCase()}`, color: ev.atk.color, pId: ev.pId, isRiv: false };
        logEl.textContent = `${m}' GOOOOOL de ${formatName(ev.pId)} con ${ev.atk.name}.`;
        for (let k = 0; k < 34; k++) particles.push({ x: 340 + Math.random() * 260, y: 150 + (Math.random() - 0.5) * 40, vx: 4 + Math.random() * 6, vy: (Math.random() - 0.5) * 5, r: 5 + Math.random() * 9, color: ev.atk.color, life: 1 });
      } else if (ev.type === "goal" && ev.side === 1) {
        curB++; ballX = 38; ballY = 160; shake = 10;
        banner = { text: "GOL RIVAL", color: "#ff4d4d", pId: ev.pId, isRiv: true };
        logEl.textContent = `${m}' Gol de ${awayName} (${formatName(ev.pId)}).`;
      } else if (ev.type === "save") {
        ballX = 560; ballY = 148; shake = 6;
        banner = { text: "PARADÓN", color: "#38bdf8", pId: ev.pId, isRiv: false };
        logEl.textContent = `${m}' Paradón ante ${ev.atk.name} de ${formatName(ev.pId)}.`;
      } else {
        ballX = 620; ballY = 60;
        banner = { text: "FUERA", color: "#ffd43b", pId: ev.pId, isRiv: false };
        logEl.textContent = `${m}' ${formatName(ev.pId)} chutó fuera.`;
      }
    } else {
      ballX = Math.max(50, Math.min(590, ballX + (Math.random() - 0.5) * 120));
      ballY = Math.max(45, Math.min(275, ballY + (Math.random() - 0.5) * 90));
    }

    scoreEl.textContent = `${homeName} ${curA} - ${curB} ${awayName} · ${m}'`;
    const frames = banner ? 16 : 2;
    for (let f = 0; f < frames; f++) {
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      ctx.imageSmoothingEnabled = false;
      for (let x = 0; x < 640; x += 64) { ctx.fillStyle = (x / 64) % 2 === 0 ? "#2fa851" : "#279446"; ctx.fillRect(x, 0, 64, 320); }
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
      ctx.strokeRect(12, 12, 616, 296); ctx.beginPath(); ctx.moveTo(320, 12); ctx.lineTo(320, 308); ctx.stroke();
      ctx.beginPath(); ctx.arc(320, 160, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeRect(12, 92, 60, 136); ctx.strokeRect(568, 92, 60, 136);

      activeIds.slice(0, 5).forEach((id, i) => {
        const px = 85 + i * 74 + Math.sin(m * 0.25 + i) * 16, py = 72 + (i % 3) * 82 + Math.cos(m * 0.2 + i) * 10;
        const img = mySprites[id]; if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, px - 22, py - 22, 44, 44);
      });
      activeRivIds.slice(0, 5).forEach((id, i) => {
        const px = 550 - i * 72 + Math.cos(m * 0.22 + i) * 15, py = 78 + (i % 3) * 78 + Math.sin(m * 0.18 + i) * 10;
        const img = rivSprites[id];
        if (img && img.complete && img.naturalWidth > 0) { ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); ctx.drawImage(img, -22, py - 22, 44, 44); ctx.restore(); }
      });

      particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= 0.08; if (p.life > 0) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.r, p.r); } });
      ctx.globalAlpha = 1; particles = particles.filter(p => p.life > 0);
      ctx.fillStyle = "#ffd43b"; ctx.beginPath(); ctx.arc(ballX, ballY, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#16102e"; ctx.lineWidth = 2; ctx.stroke();

      if (banner) {
        ctx.fillStyle = "rgba(22, 16, 46, 0.88)"; ctx.fillRect(60, 96, 520, 128);
        ctx.strokeStyle = banner.color; ctx.lineWidth = 5; ctx.strokeRect(60, 96, 520, 128);
        const bImg = banner.isRiv ? rivSprites[banner.pId] : mySprites[banner.pId];
        if (bImg && bImg.complete && bImg.naturalWidth > 0) ctx.drawImage(bImg, 80, 108, 104, 104);
        ctx.fillStyle = banner.color;
        ctx.font = '500 18px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(banner.text, 380, 168);
      }
      ctx.restore();
      await new Promise(r => setTimeout(r, 42));
    }
  }
}

function showPostMatchSummary(title, score, breakdown, drop) {
  const total = breakdown.reduce((s, x) => s + x.amount, 0);
  APP.innerHTML = `
    <h2>${title}</h2>
    <div class="panel" style="text-align:center">
      <div class="post-score">${score}</div>
      <table>
        ${breakdown.map(b => `<tr><td>${b.label}</td><td style="color:#15803d"><b>+${formatMoney(b.amount)}</b></td></tr>`).join("")}
        <tr><td><b>TOTAL GANADO</b></td><td><b>${formatMoney(total)}</b></td></tr>
      </table>
      ${drop ? `<p style="margin-top:10px">Botín extra: <b>${drop.name}</b></p>` : ""}
      <button class="grn" style="margin-top:12px" data-nav="li">Ver Clasificación</button>
    </div>
  `;
  applyTierClassesToDom();
}

export function initEvents() {
  document.addEventListener("change", e => {
    if (e.target.id === "club-fm-select") { state.formation = e.target.value; autoBestXI(); save(); renderClubXI(); }
  });
  document.addEventListener("dragstart", e => { const el = e.target.closest("[data-drag-uid]"); if (el) dragUid = +el.dataset.dragUid; });
  document.addEventListener("dragover", e => { if (e.target.closest("[data-drop-slot]")) e.preventDefault(); });
  document.addEventListener("drop", e => {
    const t = e.target.closest("[data-drop-slot]");
    if (!t || dragUid === null || Number.isNaN(dragUid)) return;
    e.preventDefault();
    const s = +t.dataset.dropSlot;
    const old = state.xi.indexOf(dragUid);
    const targetUid = state.xi[s];

    if (old === s || targetUid === dragUid) {
      dragUid = null;
      return;
    }

    if (old >= 0) {
      state.xi[old] = targetUid ?? null;
    }
    state.xi[s] = dragUid;
    dragUid = null;
    save();
    renderClubXI();
  });

  document.addEventListener("click", async e => {
    const navBtn = e.target.closest("[data-nav]");
    if (navBtn) {
      const routes = {
        inicio: renderClubHome, xi: renderClubXI, pl: renderSquadList,
        cantera: renderAcademy, mercado: renderMarket, correo: renderMailInbox,
        en: renderTraining, pa: renderMatchPreview, li: renderLeagueTable,
        copas: renderTournaments, shop: renderShop
      };
      (routes[navBtn.dataset.nav] || renderClubHome)();
      return;
    }
    const actBtn = e.target.closest("[data-action]"); if (!actBtn) return;
    const action = actBtn.dataset.action;

    if (action === "header-continue") {
      const L = state.league;
      if (L && L.round >= L.fix.length) {
        state.year++;
        state.fixtureRivals = {};
        startNewSeason();
        if (typeof refreshDynamicOffers === "function") refreshDynamicOffers();
        save();
        renderLeagueTable();
      } else {
        renderMatchPreview();
      }
    }
    else if (action === "menu") renderMenu();
    else if (action === "load-slot") { loadSavedState(+actBtn.dataset.slot); ensureState(); renderClubHome(); }
    else if (action === "del-slot") { if (confirm("¿Borrar ranura?")) { deleteSlot(+actBtn.dataset.slot); renderMenu(); } }
    else if (action === "new-game") {
      loadSavedState(+actBtn.dataset.slot); setState(createInitialState(actBtn.dataset.mode));
      for (let i = 0; i < 14; i++) addCardToClub(randomPokemonId(Math.random, false, "evolved"), rollShiny(Math.random, 0.5));
      autoBestXI(); ensureState(); refreshDynamicOffers(); save();
      renderClubHome();
    }
    else if (action === "select-mail") {
      selectedMailIdx = +actBtn.dataset.idx;
      renderMailInbox();
    }
    else if (action === "view-bio") { openBioModal(+actBtn.dataset.uid); }
    else if (action === "close-bio") { const ov = document.getElementById("bio-overlay"); if (ov) ov.remove(); }
    else if (action === "rip-pack") {
      const opener = document.getElementById("pack-opener");
      if (!opener || opener.classList.contains("ripped")) return;
      opener.classList.add("ripped"); triggerFlash("white"); triggerShake(false);
      setTimeout(() => {
        document.getElementById("pack-stage").style.display = "none";
        document.getElementById("mat-stage").style.display = "block";
        renderTableclothBoard();
      }, 580);
    }
    else if (action === "flip-mat-card") {
      const idx = +actBtn.dataset.idx;
      const item = packItems[idx];
      if (!item) return;
      if (!item.revealed) flipPackCardAt(idx);
      else { packActiveIdx = idx; renderTableclothBoard(); }
    }
    else if (action === "select-mat-card") {
      packActiveIdx = +actBtn.dataset.idx;
      renderTableclothBoard();
    }
    else if (action === "flip-all-cards") {
      flipAllPackCards();
    }
    else if (action === "pack-keep") { pdTriggerPackFx(actBtn, "keep");
      if (packBusy) return;
      const item = packItems[packActiveIdx];
      if (!item || item.kept !== null) return;
      if (getBenchCount() >= MAX_BENCH) { packBusy = false; return alert(`Máximo ${MAX_BENCH} suplentes. Vende alguno en el panel lateral.`); }
      packBusy = true;
      if (state.col.some(c => Number(c.id) === Number(item.id))) {
        return alert("Ya tienes este Pokémon en tu club (once o suplentes).");
      }
      item.kept = true;
      addCardToClub(item.id, item.shiny);
      save();
      refreshPackSidebarAndButtons();
      advanceToNextUndecidedOrFinish();
      packBusy = false;
    }
    else if (action === "pack-sell") { pdTriggerPackFx(actBtn, "sell");
      if (packBusy) return;
      const item = packItems[packActiveIdx];
      if (!item || item.kept !== null) return;
      packBusy = true;
      const val = getSellPrice(getEffectiveOVR(item.id, false), item.shiny);
      item.kept = false;
      item.soldAmount = val;
      if (typeof playSoldStampFx === "function") playSoldStampFx(actBtn, "VENDIDO");
      addMoney("Venta rápida " + formatName(item.id), val);
      save();
      advanceToNextUndecidedOrFinish();
      packBusy = false;
    }
    else if (action === "pack-sell-existing") { pdTriggerPackFx(actBtn, "sell");
      const uid = +actBtn.dataset.uid;
      const card = state.col.find(c => c.uid === uid);
      if (!card) return;
      const val = getSellPrice(getEffectiveOVR(card.id, true), card.shiny);
      addMoney("Venta " + formatName(card.id, uid), val);
      state.col = state.col.filter(c => c.uid !== uid);
      const xiIdx = state.xi.indexOf(uid);
      if (xiIdx >= 0) state.xi[xiIdx] = null;
      save();
      refreshPackSidebarAndButtons();
    }
    else if (action === "pack-go-squad") {
      const ov = document.getElementById("pack-overlay"); if (ov) ov.remove();
      renderSquadList();
    }
    else if (action === "pack-done") {
      const ov = document.getElementById("pack-overlay"); if (ov) ov.remove();
      if (afterPackCallback) afterPackCallback();
    }
    else if (action === "best-xi") { autoBestXI(); save(); renderClubXI(); }
    else if (action === "rename-club") { const n = prompt("Nuevo nombre:", state.club); if (n) { state.club = n.trim(); state.league.teams[0].name = state.club; save(); renderClubHome(); } }
    else if (action === "rename-poke") { const uid = +actBtn.dataset.uid, n = prompt("Nuevo nombre:", state.nicknames[uid] || ""); if (n !== null) { state.nicknames[uid] = n.trim(); save(); renderSquadList(); } }
    else if (action === "sell-card") {
      const uidCheck = +actBtn.dataset.uid;
      const cardCheck = state.col.find(c => c.uid === uidCheck);
      if (!cardCheck) return;
      if (typeof playSoldStampFx === "function") playSoldStampFx(actBtn, "VENDIDO");
      const uid = +actBtn.dataset.uid, card = state.col.find(c => c.uid === uid), val = getSellPrice(getEffectiveOVR(card.id, true), card.shiny);
      addMoney("Venta " + formatName(card.id, uid), val);
      state.col = state.col.filter(c => c.uid !== uid);
      const xiIdx = state.xi.indexOf(uid);
      if (xiIdx >= 0) state.xi[xiIdx] = null;
      save(); renderSquadList();
    }
    else if (action === "sign-kid") {
      const o = state.academyOffers[+actBtn.dataset.idx];
      if (Number(state.coins || 0) < Number(o.cost || 0)) return alert("Sin Pokédolares.");
      if (state.academy.length >= 6) return alert("Cantera llena.");
      if (o.cost > 0) addMoney("Cantera", -o.cost);
      state.academy.push({ id: o.id, matchesDone: 0, target: 4 }); state.academyOffers.splice(+actBtn.dataset.idx, 1); save(); renderAcademy();
    }
    else if (action === "promote-kid") {
      if (getBenchCount() >= MAX_BENCH) { packBusy = false; return alert(`Máximo ${MAX_BENCH} suplentes. Vende uno antes de subir al juvenil.`); }
      const kid = state.academy.splice(+actBtn.dataset.idx, 1)[0]; addCardToClub(kid.id, rollShiny(Math.random, 0.8)); save(); renderAcademy();
    }
    else if (action === "accept-offer") {
      const idx = +actBtn.dataset.idx;
      const o = state.incomingOffers.splice(idx, 1)[0];
      if (!o) return;
      addMoney("Traspaso " + formatName(o.id, o.uid), o.offer);
      state.col = state.col.filter(c => c.uid !== o.uid);
      const xiIdx = state.xi.indexOf(o.uid);
      if (xiIdx >= 0) state.xi[xiIdx] = null;
      save();
      renderMailInbox();
    }
    else if (action === "reject-offer") {
      const idx = +actBtn.dataset.idx;
      state.incomingOffers.splice(idx, 1);
      save();
      renderMailInbox();
    }
    else if (action === "make-offer") {
      if (getBenchCount() >= MAX_BENCH) { packBusy = false; return alert(`Máximo ${MAX_BENCH} suplentes.`); }
      const t = state.marketTargets[+actBtn.dataset.idx];
      const offer = +prompt(`Oferta por ${formatName(t.id)} (Piden ${formatMoney(t.ask)})`, t.ask);
      if (!offer || state.coins < offer) return;
      if (offer >= t.ask * 0.85) { addMoney("Fichaje " + formatName(t.id), -offer); addCardToClub(t.id, t.shiny); state.marketTargets.splice(+actBtn.dataset.idx, 1); alert("Fichado."); }
      else alert("Oferta rechazada.");
      save(); renderMarket();
    }
    else if (action === "buy-item") {
      const it = CONSUMABLES.find(x => x.key === actBtn.dataset.key);
      if (state.coins < it.cost) return alert("Sin Pokédolares.");
      addMoney(it.name, -it.cost); state.items[it.key] = (state.items[it.key] || 0) + 1; save(); renderShop();
    }
    else if (action === "use-item") {
      const id = +actBtn.dataset.id, key = actBtn.dataset.key, shiny = actBtn.dataset.shiny === "1";
      if (!state.items[key]) return alert("No tienes unidades.");
      const curStats = getStats(id, true);
      if ((curStats[key] || 0) >= 99) return alert("Esa estadística ya está al máximo (99).");
      const boost = getVitaminBoostAmount(id, shiny);
      state.items[key]--;
      state.statBonus[id] = state.statBonus[id] || {};
      state.statBonus[id][key] = (state.statBonus[id][key] || 0) + boost;
      const cardObj = (state.col || []).find(c => Number(c.id) === id);
      if (cardObj && checkAndEvolveCard(cardObj)) {
        alert(`¡Evolución! ${formatName(id)} ha evolucionado a ${formatName(cardObj.id)}.`);
      }
      save(); renderTraining();
    }
    else if (action === "buy-pack") {
      const pack = PACKS[+actBtn.dataset.idx];
      if (state.coins < pack.cost) return alert("Sin Pokédolares.");
      addMoney(pack.name, -pack.cost);

      const poolByTier = {
        bro: "bronze",
        oro: "gold",
        epi: "epic"
      };
      const poolType = poolByTier[pack.tier] || "evolved";
      const isGodPack = pack.tier === "epi" && Math.random() < (pack.godChance || 0.025);
      const shinyBoost = pack.tier === "epi" ? 1.8 : pack.tier === "oro" ? 1.2 : 0.85;

      const seenInPack = new Set();
      const packList = [];
      for (let i = 0; i < 5; i++) {
        const id = isGodPack
          ? randomPokemonId(Math.random, true, "epic", seenInPack)
          : randomPokemonId(Math.random, false, poolType, seenInPack);
        seenInPack.add(Number(id));
        const shiny = isGodPack ? rollShiny(Math.random, 2.5) : rollShiny(Math.random, shinyBoost);
        packList.push({ id, shiny });
      }
      save();
      showPackReveal(packList, pack.name, pack.tier, isGodPack, () => renderShop());
    }
    else if (action === "play-round") {
      const L = state.league; if (L.round >= L.fix.length) return;
      const myIds = getClubXIIds();
      L.teams[0].str = calcTeamRating(myIds, state.formation, null, false, true);
      let myMatch = null, rivalStr = 70;
      L.fix[L.round].forEach(([i, j]) => {
        const [a, b] = simMatch(L.teams[i].str, L.teams[j].str, 1);
        const tA = L.teams[i], tB = L.teams[j];
        tA.pj++; tB.pj++; tA.gf += a; tA.gc += b; tB.gf += b; tB.gc += a;
        if (a > b) tA.pt += 3; else if (b > a) tB.pt += 3; else { tA.pt++; tB.pt++; }
        if (i === 0 || j === 0) { rivalStr = i === 0 ? tB.str : tA.str; myMatch = { home: tA.name, away: tB.name, gH: a, gA: b, myG: i === 0 ? a : b, opG: i === 0 ? b : a }; }
      });
      const rivalIds = generateRivalXI(rivalStr, "4-3-3");
      state.academy.forEach(k => k.matchesDone++);
      state.xi.forEach(uid => {
        if (!uid) return; const c = state.col.find(x => x.uid === uid); if (!c) return;
        const cr = state.career[uid] = state.career[uid] || { goals: 0, saves: 0, steals: 0, matches: 0 };
        cr.matches++; if (getPos(c.id) === "POR") cr.saves += 2; else if ((getPos(c.id) === "DEL" || getPos(c.id) === "EI" || getPos(c.id) === "ED") && Math.random() < 0.45) cr.goals++; else cr.steals++;
        checkAndAssignMote(uid, c.id);
      });
      L.round++; refreshDynamicOffers(); save();
      await animateMatch(myMatch.home, myMatch.away, myMatch.gH, myMatch.gA, myIds, rivalIds);
      const won = myMatch.myG > myMatch.opG, draw = myMatch.myG === myMatch.opG;
      const breakdown = [
        { label: "Taquilla del estadio", amount: 220000 },
        { label: "Patrocinio TV", amount: 300000 },
        { label: won ? "Prima de Victoria" : draw ? "Prima de Empate" : "Participación", amount: won ? 550000 : draw ? 220000 : 95000 }
      ];
      breakdown.forEach(b => addMoney(b.label, b.amount));
      const drop = won ? CONSUMABLES[Math.floor(Math.random() * CONSUMABLES.length)] : null;
      if (drop) state.items[drop.key] = (state.items[drop.key] || 0) + 1;
      save();
      showPostMatchSummary(won ? "VICTORIA" : draw ? "EMPATE" : "DERROTA", `${myMatch.home} ${myMatch.gH} - ${myMatch.gA} ${myMatch.away}`, breakdown, drop);
    }
    else if (action === "play-cup") {
      const cup = TOURNAMENTS[+actBtn.dataset.idx];
      const myIds = getClubXIIds();
      const rivalIds = generateRivalXI(cup.rivalBase, "4-3-3");
      const myStr = calcTeamRating(myIds, state.formation, null, false, true);
      const [gH, gA] = simMatch(myStr, cup.rivalBase, 1);
      await animateMatch(state.club, "All-Stars", gH, gA, myIds, rivalIds);
      const won = gH >= gA;
      if (won) { state.trophies++; addMoney(cup.name, cup.prize); }
      save();
      showPostMatchSummary(won ? `CAMPEÓN ${cup.name}` : `Subcampeón ${cup.name}`, `${state.club} ${gH} - ${gA} All-Stars`, [{ label: won ? "Premio Campeón" : "Premio Finalista", amount: won ? cup.prize : Math.round(cup.prize * 0.25) }], null);
    }
    else if (action === "finish-season") {
      state.year++; startNewSeason(); save(); renderLeagueTable();
    }
  });
}




















