// ---------- Config ----------
const DEFAULT_CONFIG = {
  scheme: "SME",               // SME | CMF | SYMB
  theme: "classic",            // classic | cool | green | gray
  opacity: 1,                  // 0..1
  badgePosition: "top-right"   // fallback para el badge flotante si no puede anclarse
};

function loadCfg(){
  try {
    const raw = localStorage.getItem("ytAdBadgeConfig");
    return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : { ...DEFAULT_CONFIG };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}
function saveCfg(c){ localStorage.setItem("ytAdBadgeConfig", JSON.stringify(c)); }

function themeColors(t){
  switch(t){
    case "cool":  return { pre:"#00BCD4", mid:"#2962FF", post:"#7C4DFF" };
    case "green": return { pre:"#C6FF00", mid:"#00C853", post:"#009688" };
    case "gray":  return { pre:"#BDBDBD", mid:"#757575", post:"#9E9E9E" };
    default:      return { pre:"#FFCC00", mid:"#FF4444", post:"#B266FF" }; // classic
  }
}
function label(type, scheme){
  if (scheme === "CMF")  return type==="pre" ? "C" : (type==="mid" ? "M" : "F");
  if (scheme === "SYMB") return type==="pre" ? "<" : (type==="mid" ? "∇" : ">");
  return type==="pre" ? "S" : (type==="mid" ? "M" : "E"); // SME
}

const cfg = loadCfg();

// ---------- UI Elements ----------
// Botón compacto al lado del buscador (solo visible durante anuncios)
const anchorBtn = document.createElement("button");
anchorBtn.className = "ytad-compact-btn";
anchorBtn.type = "button";
anchorBtn.style.display = "none";
anchorBtn.setAttribute("aria-label", "Avisos Pro");
anchorBtn.innerHTML = `<span class="ytad-badge-text">S</span><span class="ytad-ellipsis">⋮</span>`;

// Panel (se abre al hacer clic en el botón)
const panel = document.createElement("div");
panel.className = "ytad-panel";
panel.style.display = "none";
panel.innerHTML = `
  <div class="ytad-panel-header">Avisos Pro</div>
  <div class="ytad-panel-body">
    <div class="ytad-field">
      <label>Texto</label>
      <select id="ytad-sel-scheme">
        <option value="SME">S / M / E</option>
        <option value="CMF">C / M / F</option>
        <option value="SYMB">< / ∇ / ></option>
      </select>
    </div>
    <div class="ytad-field">
      <label>Color</label>
      <select id="ytad-sel-theme">
        <option value="classic">Clásico (Amarillo/Rojo/Violeta)</option>
        <option value="cool">Frío (Cyan/Azul/Púrpura)</option>
        <option value="green">Verde (Lima/Verde/Teal)</option>
        <option value="gray">Gris (claros/medios/oscuros)</option>
      </select>
    </div>
    <div class="ytad-field">
      <label>Transparencia</label>
      <input id="ytad-rng-opacity" type="range" min="30" max="100" step="5">
      <small id="ytad-lbl-opacity"></small>
    </div>
    <div class="ytad-field">
      <label>Posición fallback</label>
      <select id="ytad-sel-badgepos">
        <option value="top-right">Arriba derecha</option>
        <option value="top-left">Arriba izquierda</option>
        <option value="bottom-right">Abajo derecha</option>
        <option value="bottom-left">Abajo izquierda</option>
      </select>
    </div>
  </div>
`;

// Badge flotante de respaldo (si no logra anclarse junto al buscador)
const overlayBadge = document.createElement("div");
overlayBadge.className = "ytad-overlay-badge pos-tr";
overlayBadge.style.opacity = String(cfg.opacity);
overlayBadge.style.display = "none";

function applyOverlayPos(){
  overlayBadge.classList.remove("pos-tr","pos-tl","pos-br","pos-bl");
  const m = { "top-right":"pos-tr", "top-left":"pos-tl", "bottom-right":"pos-br", "bottom-left":"pos-bl" };
  overlayBadge.classList.add(m[cfg.badgePosition] || "pos-tr");
}
applyOverlayPos();

document.body.appendChild(overlayBadge);
document.body.appendChild(panel);

// ---------- Intentar anclar al lado del buscador ----------
function anchorNearSearch(){
  const voice = document.querySelector("#voice-search-button") || document.querySelector("ytd-masthead #voice-search-button");
  const searchbox = document.querySelector("ytd-searchbox") || document.querySelector("#search-form");
  if (voice && voice.parentElement) {
    if (!anchorBtn.isConnected) voice.parentElement.insertBefore(anchorBtn, voice.nextSibling);
    return true;
  }
  if (searchbox && searchbox.parentElement) {
    if (!anchorBtn.isConnected) searchbox.parentElement.insertBefore(anchorBtn, searchbox.nextSibling);
    return true;
  }
  return false;
}
const tryAnchor = setInterval(() => {
  if (anchorNearSearch()) clearInterval(tryAnchor);
}, 500);

// Toggle panel al hacer clic en el botón
anchorBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (panel.style.display === "none") {
    panel.style.display = "block";
    const r = anchorBtn.getBoundingClientRect();
    panel.style.left = (window.scrollX + r.left) + "px";
    panel.style.top  = (window.scrollY + r.bottom + 6) + "px";
  } else {
    panel.style.display = "none";
  }
});
document.addEventListener("click", (e) => {
  if (!panel.contains(e.target) && e.target !== anchorBtn) {
    panel.style.display = "none";
  }
});

// Inicializar controles del panel
function initPanelControls(){
  panel.querySelector("#ytad-sel-scheme").value = cfg.scheme;
  panel.querySelector("#ytad-sel-theme").value = cfg.theme;
  panel.querySelector("#ytad-sel-badgepos").value = cfg.badgePosition;

  const rng = panel.querySelector("#ytad-rng-opacity");
  const lbl = panel.querySelector("#ytad-lbl-opacity");
  rng.value = Math.round(cfg.opacity * 100);
  lbl.textContent = rng.value + "%";

  panel.querySelector("#ytad-sel-scheme").addEventListener("change", e => {
    cfg.scheme = e.target.value; saveCfg(cfg);
  });
  panel.querySelector("#ytad-sel-theme").addEventListener("change", e => {
    cfg.theme = e.target.value; saveCfg(cfg);
  });
  rng.addEventListener("input", e => {
    const v = Number(e.target.value);
    cfg.opacity = Math.max(0.3, Math.min(1, v/100));
    overlayBadge.style.opacity = String(cfg.opacity);
    saveCfg(cfg);
    lbl.textContent = v + "%";
  });
  panel.querySelector("#ytad-sel-badgepos").addEventListener("change", e => {
    cfg.badgePosition = e.target.value; saveCfg(cfg); applyOverlayPos();
  });
}
initPanelControls();

// ---------- Detección de anuncios ----------
let volumenOriginal = null;

function detectarAnuncio(){
  const player = document.querySelector(".html5-video-player");
  const video  = document.querySelector("video");
  if (!player || !video) return;

  const colors = themeColors(cfg.theme);

  if (player.classList.contains("ad-showing")) {
    if (volumenOriginal === null) volumenOriginal = video.volume;
    video.muted = true;

    const t = video.currentTime || 0;
    const d = video.duration || 0;
    let type = "mid";
    if (t < 5) type = "pre";
    else if (d && t > d - 1) type = "post";

    const txt = label(type, cfg.scheme);
    const bg  = (type === "pre") ? colors.pre : (type === "mid" ? colors.mid : colors.post);

    // Actualizar botón compacto
    anchorBtn.querySelector(".ytad-badge-text").textContent = txt;
    anchorBtn.style.setProperty("--ytad-bg", bg);

    // Mostrar botón anclado si pudo anclarse; si no, fallback overlay
    if (anchorBtn.isConnected) {
      if (!anchorBtn.parentElement.contains(panel)) document.body.appendChild(panel); // panel va en body pos abs
      if (!anchorBtn.isConnected) anchorNearSearch();
      anchorBtn.style.display = "inline-flex";
      overlayBadge.style.display = "none";
    } else {
      overlayBadge.textContent = txt;
      overlayBadge.style.backgroundColor = bg;
      overlayBadge.style.display = "block";
    }
  } else {
    if (volumenOriginal !== null) {
      video.muted = false;
      video.volume = volumenOriginal;
      volumenOriginal = null;
    }
    anchorBtn.style.display = "none";
    overlayBadge.style.display = "none";
    panel.style.display = "none";
  }
}

setInterval(detectarAnuncio, 150);