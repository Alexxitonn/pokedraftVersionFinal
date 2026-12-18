// Fondo animado estilo pixel-art con cielo, colinas, gradas y Pokémon en el campo
const FIELD_POKEMON = [
  { id: 150, xRatio: 0.37, yRatio: 0.77, vx: 0.16, vy: 0.06, flip: false },
  { id: 9,   xRatio: 0.53, yRatio: 0.74, vx: -0.14, vy: 0.05, flip: true },
  { id: 94,  xRatio: 0.58, yRatio: 0.85, vx: -0.12, vy: -0.05, flip: true },
  { id: 133, xRatio: 0.73, yRatio: 0.78, vx: 0.18, vy: -0.04, flip: false },
  { id: 143, xRatio: 0.88, yRatio: 0.85, vx: -0.08, vy: 0.03, flip: true },
  { id: 6,   xRatio: 0.91, yRatio: 0.81, vx: -0.15, vy: -0.05, flip: true },
  { id: 3,   xRatio: 0.93, yRatio: 0.72, vx: -0.11, vy: 0.04, flip: true }
];

const CROWD_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#3b82f6", "#a855f7", "#ec4899", "#f8fafc", "#38bdf8"
];

let initialized = false;

export function initStadiumBackground() {
  if (initialized) return;
  initialized = true;

  const canvas = document.createElement("canvas");
  canvas.id = "stadium-bg";
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.zIndex = "0";
  canvas.style.pointerEvents = "none";
  document.body.prepend(canvas);

  const ctx = canvas.getContext("2d");
  const sprites = new Map();

  FIELD_POKEMON.forEach(p => {
    const img = new Image();
    img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`;
    sprites.set(p.id, img);
  });

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resize();
  window.addEventListener("resize", resize);

  let tick = 0;

  function drawFrame() {
    tick++;
    const w = canvas.width;
    const h = canvas.height;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Cielo pixelado con franjas suaves
    const skyBands = 10;
    const skyHeight = Math.floor(h * 0.44);
    for (let i = 0; i < skyBands; i++) {
      const ratio = i / skyBands;
      const r = Math.round(92 + ratio * 55);
      const g = Math.round(146 + ratio * 52);
      const b = Math.round(212 - ratio * 24);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      const y0 = Math.floor((skyHeight * i) / skyBands);
      const y1 = Math.floor((skyHeight * (i + 1)) / skyBands);
      ctx.fillRect(0, y0, w, y1 - y0 + 1);
    }

    // Sol suave en el cielo
    const sunX = Math.round(w * 0.78);
    const sunY = Math.round(h * 0.14);
    ctx.fillStyle = "rgba(253, 224, 71, 0.72)";
    ctx.fillRect(sunX - 18, sunY - 18, 36, 36);

    // Nubes pixeladas
    const clouds = [
      { x: 0.12, y: 0.08, s: 1.0 },
      { x: 0.34, y: 0.05, s: 1.15 },
      { x: 0.62, y: 0.10, s: 0.9 },
      { x: 0.88, y: 0.16, s: 1.05 }
    ];
    ctx.fillStyle = "rgba(226, 232, 240, 0.78)";
    clouds.forEach((c, idx) => {
      const drift = Math.sin(tick * 0.004 + idx) * 14;
      const cx = Math.round(w * c.x + drift);
      const cy = Math.round(h * c.y);
      const bw = Math.round(74 * c.s);
      const bh = Math.round(18 * c.s);
      ctx.fillRect(cx, cy, bw, bh);
      ctx.fillRect(cx + Math.round(bw * 0.2), cy - Math.round(bh * 0.45), Math.round(bw * 0.55), Math.round(bh * 0.5));
    });

    // 2. Colinas verdes al fondo
    const hillTop = Math.round(h * 0.36);
    ctx.fillStyle = "#569c5a";
    ctx.beginPath();
    ctx.moveTo(0, hillTop + 26);
    for (let x = 0; x <= w; x += 24) {
      const hy = hillTop + Math.sin(x * 0.0055) * 14 - Math.cos(x * 0.0025) * 8;
      ctx.lineTo(x, hy);
    }
    ctx.lineTo(w, hillTop + 60);
    ctx.lineTo(0, hillTop + 60);
    ctx.closePath();
    ctx.fill();

    // Torres de iluminación en los laterales
    const towers = [Math.round(w * 0.02), Math.round(w * 0.96)];
    towers.forEach(tx => {
      ctx.fillStyle = "#334155";
      ctx.fillRect(tx, Math.round(h * 0.24), 8, Math.round(h * 0.18));
      ctx.fillStyle = "#475569";
      ctx.fillRect(tx - 6, Math.round(h * 0.22), 20, 10);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(tx - 4, Math.round(h * 0.235), 16, 5);
    });

    // 3. Gradas con público pixelado
    const standsTop = Math.round(h * 0.41);
    const standsHeight = Math.round(h * 0.23);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, standsTop, w, standsHeight);

    const cellW = 10;
    const cellH = 9;
    for (let r = 0; r < Math.floor(standsHeight / cellH); r++) {
      for (let c = 0; c < Math.ceil(w / cellW); c++) {
        const seed = (r * 97 + c * 31) % 19;
        if (seed < 12) {
          ctx.fillStyle = CROWD_COLORS[(r * 7 + c * 13) % CROWD_COLORS.length];
          ctx.fillRect(c * cellW + 1, standsTop + r * cellH + 1, cellW - 2, cellH - 2);
        }
      }
    }

    // Valla publicitaria / borde inferior de gradas
    const fenceY = standsTop + standsHeight;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, fenceY, w, 12);
    const bannerColors = ["#eab308", "#2563eb", "#dc2626", "#16a34a"];
    for (let x = 0; x < w; x += 48) {
      ctx.fillStyle = bannerColors[(x / 48) % bannerColors.length];
      ctx.fillRect(x + 4, fenceY + 2, 40, 8);
    }

    // 4. Campo de fútbol a franjas verdes
    const pitchTop = fenceY + 12;
    const pitchHeight = Math.max(80, h - pitchTop);
    const stripes = 10;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#47b85c" : "#3da651";
      const y0 = pitchTop + Math.floor((pitchHeight * i) / stripes);
      const y1 = pitchTop + Math.floor((pitchHeight * (i + 1)) / stripes);
      ctx.fillRect(0, y0, w, y1 - y0 + 1);
    }

    // Líneas del campo y círculo central
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 3;
    const centerX = Math.round(w * 0.5);
    const centerY = pitchTop + Math.round(pitchHeight * 0.34);
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, Math.min(130, w * 0.11), Math.min(48, pitchHeight * 0.18), 0, 0, Math.PI * 2);
    ctx.stroke();

    // 5. Pokémon moviéndose por el campo
    FIELD_POKEMON.forEach((p, idx) => {
      p.xRatio += p.vx * 0.002;
      p.yRatio += p.vy * 0.0015;
      if (p.xRatio < 0.25 || p.xRatio > 0.95) { p.vx *= -1; p.flip = !p.flip; }
      if (p.yRatio < 0.69 || p.yRatio > 0.90) { p.vy *= -1; }

      const px = Math.round(w * p.xRatio);
      const py = Math.round(h * p.yRatio + Math.sin(tick * 0.06 + idx) * 3);
      const size = 56;

      // Sombra bajo el Pokémon
      ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
      ctx.beginPath();
      ctx.ellipse(px, py + size * 0.36, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const img = sprites.get(p.id);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.translate(px, py);
        if (p.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    });

    ctx.restore();
    requestAnimationFrame(drawFrame);
  }

  requestAnimationFrame(drawFrame);
}
