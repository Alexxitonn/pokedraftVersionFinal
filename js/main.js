import { initStadiumBackground } from "./bg.js";
import { ensureState, loadDexFromCache, saveDexToCache, setPokedex } from "./state.js";
import { syncPokedexCache } from "./engine.js";
import { renderLoader, renderMenu, initEvents } from "./ui.js";

async function fetchPokedexSubset(limit = 784) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${limit}&offset=0`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const list = (data.results || []).map((item, idx) => {
    const match = item.url.match(/\/pokemon\/(\d+)\//);
    const id = match ? Number(match[1]) : idx + 1;
    return { id, name: item.name, types: null };
  }).filter(p => p.id > 0 && p.id <= limit);

  const batchSize = 40;
  for (let i = 0; i < list.length; i += batchSize) {
    const slice = list.slice(i, i + batchSize);
    await Promise.allSettled(
      slice.map(async entry => {
        try {
          const r = await fetch(`https://pokeapi.co/api/v2/pokemon/${entry.id}`);
          if (!r.ok) return;
          const json = await r.json();
          if (Array.isArray(json.types) && json.types.length) {
            entry.types = json.types.map(t => String(t.type.name).toLowerCase().trim());
          }
        } catch {}
      })
    );
    const pct = 52 + Math.round(((i + slice.length) / list.length) * 42);
    renderLoader(pct, `Sincronizando tipos reales (${Math.min(i + slice.length, list.length)}/${list.length})...`);
  }

  return list.filter(p => Array.isArray(p.types) && p.types.length);
}

async function boot() {
  initStadiumBackground();
  initEvents();
  ensureState();
  renderLoader(25, "Comprobando caché de la Pokédex...");

  const cached = loadDexFromCache();
  const validCached = Array.isArray(cached) && cached.length >= 784 && cached.every(p => Array.isArray(p.types) && p.types.length > 0 && p.types.every(t => typeof t === "string" && t.length > 0));

  if (validCached) {
    setPokedex(cached);
    syncPokedexCache(cached);
    renderLoader(90, "Cargando estadio...");
    setTimeout(() => renderMenu(), 120);
    return;
  }

  renderLoader(50, "Descargando datos reales de Pokémon...");
  try {
    const list = await fetchPokedexSubset(784);
    if (list && list.length) {
      setPokedex(list);
      saveDexToCache(list);
      syncPokedexCache(list);
    }
  } catch (err) {
    console.warn("Arrancando en modo offline/fallback:", err);
  }

  renderLoader(100, "¡Listo!");
  setTimeout(() => renderMenu(), 150);
}

boot();
