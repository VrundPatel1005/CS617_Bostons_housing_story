/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · view-rent-map.js
   Section 01 — Animated choropleth rent map

   Features
   - Month-by-month animation: Jan 2015 → most recent ZORI month
   - 6-step quantile color ramp (light cream → deep amber)
   - Play/pause button + drag scrubber + live date label
   - Citywide median rent readout updates with each frame
   - Hover tooltip: neighborhood name + asking rent for current month
   - "Boost contrast" toggle: swaps to a 6-band warm-red palette
     for users with severe color-vision deficiency; legend updates too
   - Reduced-motion: auto-play is skipped, scrubber still works
   ============================================================ */

/**
 * Initialize the rent map view. Replaces the placeholder in #rent-map
 * with a full Leaflet map + scrubber UI.
 */
function initRentMap() {

  // ---- 1. Reshape timeseries into a fast lookup: month string → {nbhd: zori} ----
  const monthKey = d => d.toISOString().slice(0, 7);   // "2015-01"
  const months = [];                                    // sorted list of Date objects
  const seenMonths = new Set();
  const byMonth = new Map();                            // "2015-01" → {Allston: 1541, ...}

  for (const row of DATA.rentTimeseries) {
    const key = monthKey(row.month);
    if (!seenMonths.has(key)) {
      seenMonths.add(key);
      months.push(row.month);
    }
    if (!byMonth.has(key)) byMonth.set(key, {});
    byMonth.get(key)[row.neighborhood] = row.zori;
  }
  months.sort((a, b) => a - b);

  // ---- 2. Build the color scale over the full data range ----
  //
  // Why quantile breaks instead of linear: rents are right-skewed (a few very
  // expensive neighborhoods pull the linear scale's high end up, leaving most
  // of the city in the bottom 2 buckets). Quantile breaks distribute the
  // 24 neighborhoods more evenly across the 6 color steps.
  const allValues = DATA.rentTimeseries.map(d => d.zori).filter(Number.isFinite);
  const colorScale = d3.scaleQuantile()
    .domain(allValues)
    .range(CONFIG.ramps.rent);

  // High-contrast 6-band scale for accessibility toggle.
  // Uses the same quantile breaks as the default scale so legend labels stay identical.
  const contrastScale = d3.scaleQuantile()
    .domain(allValues)
    .range(CONTRAST_RAMP);

  let useContrast = false;
  const getColor = (v) => v == null
    ? "#1A1530"
    : (useContrast ? contrastScale(v) : colorScale(v));

  // ---- 3. Create the Leaflet map ----
  const out = createBaseMap("rent-map", {
    style: () => ({
      color: "#0E0B1A", weight: 1, fillOpacity: 0.92,
    }),
    onEachFeature: (feature, layer) => {
      // Hover behavior — store current month's value in tooltip
      layer.on({
        mouseover: e => {
          e.target.setStyle({ weight: 2.5, color: "#D97706" });
          e.target.bringToFront();
          updateTooltipForFeature(feature.properties.neighborhood);
        },
        mouseout: e => {
          e.target.setStyle({ weight: 1, color: "#0E0B1A" });
          hideTooltip();
        },
        mousemove: e => moveTooltip(e.originalEvent),
      });
    }
  });
  if (!out) return;
  const { map, layer } = out;

  // ---- 4. State + setters ----
  let currentMonthIdx = 0;
  let playing = false;
  let playInterval = null;

  function setMonth(idx) {
    currentMonthIdx = Math.max(0, Math.min(idx, months.length - 1));
    const key = monthKey(months[currentMonthIdx]);
    const valuesThisMonth = byMonth.get(key) || {};

    // Recolor every polygon
    layer.eachLayer(polygonLayer => {
      const nbhd = polygonLayer.feature.properties.neighborhood;
      const value = valuesThisMonth[nbhd];
      polygonLayer.setStyle({ fillColor: getColor(value) });
      polygonLayer.feature.properties._currentRent = value;
    });

    // Update UI: scrubber position, date label, citywide median
    scrubber.value = currentMonthIdx;
    dateLabel.textContent = formatMonthLabel(months[currentMonthIdx]);
    const cityMedian = d3.median(Object.values(valuesThisMonth));
    medianValue.textContent = cityMedian
      ? `$${Math.round(cityMedian).toLocaleString()}`
      : "—";
  }

  function play() {
    if (playing) return;
    playing = true;
    playBtn.innerHTML = pauseSVG;
    playBtn.setAttribute("aria-label", "Pause animation");

    playInterval = setInterval(() => {
      if (currentMonthIdx >= months.length - 1) {
        // Loop back to start
        setMonth(0);
      } else {
        setMonth(currentMonthIdx + 1);
      }
    }, 130);   // ~7.5 fps — fast enough to feel animated, slow enough to read
  }

  function pause() {
    if (!playing) return;
    playing = false;
    clearInterval(playInterval);
    playBtn.innerHTML = playSVG;
    playBtn.setAttribute("aria-label", "Play animation");
  }

  // ---- 5. Build the control UI ----
  const controls = document.getElementById("rent-map-controls");
  controls.innerHTML = `
    <button id="rent-play" class="ctrl-btn" aria-label="Play animation">${playSVG}</button>
    <div class="ctrl-scrub-wrap">
      <input id="rent-scrubber" type="range" class="ctrl-scrubber"
             min="0" max="${months.length - 1}" value="0" step="1"
             aria-label="Month slider"/>
      <div class="ctrl-scrub-ticks">
        ${[2015, 2018, 2021, 2024, 2026].map(y => `<span>${y}</span>`).join("")}
      </div>
    </div>
    <div class="ctrl-readout">
      <div class="ctrl-month" id="rent-month-label">—</div>
      <div class="ctrl-median">
        Boston median monthly rent: <strong id="rent-median-value">—</strong>
      </div>
    </div>
    <button id="rent-contrast" class="ctrl-toggle" aria-pressed="false"
            title="High-contrast mode for color-vision accessibility">
      <span class="toggle-dot"></span>Boost contrast
    </button>
  `;

  const playBtn      = document.getElementById("rent-play");
  const scrubber     = document.getElementById("rent-scrubber");
  const dateLabel    = document.getElementById("rent-month-label");
  const medianValue  = document.getElementById("rent-median-value");
  const contrastBtn  = document.getElementById("rent-contrast");

  // ---- 6. Wire up controls ----
  playBtn.addEventListener("click", () => playing ? pause() : play());
  scrubber.addEventListener("input", () => {
    pause();
    setMonth(+scrubber.value);
  });
  contrastBtn.addEventListener("click", () => {
    useContrast = !useContrast;
    contrastBtn.setAttribute("aria-pressed", useContrast);
    contrastBtn.classList.toggle("is-on", useContrast);
    setMonth(currentMonthIdx);
    updateRentLegendSwatches(useContrast ? CONTRAST_RAMP : CONFIG.ramps.rent);
  });

  // ---- 7. Add a discrete color legend BELOW the map ----
  injectRentLegend();

  // ---- 8. Custom tooltip overlay (Leaflet's built-in is too restrictive
  //         for the rich hover content we want) ----
  function updateTooltipForFeature(nbhd) {
    const key = monthKey(months[currentMonthIdx]);
    const value = byMonth.get(key)?.[nbhd];
    showTooltip(nbhd, value);
  }

  // ---- 9. Initial state + auto-play when section enters view ----
  setMonth(0);
  let hasAutoPlayed = false;
  window.addEventListener("section-enter", e => {
    if (e.detail.id === "rents" && !hasAutoPlayed) {
      hasAutoPlayed = true;
      // Respect reduced-motion: don't auto-play
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setTimeout(play, 600);
      }
    }
  });

  // Expose for debugging
  window._rentMap = { map, layer, setMonth, play, pause };
}


/* ============================================================
   Helpers — formatting, legend, tooltip
   ============================================================ */

const playSVG  = `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
const pauseSVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>`;

// Boost-contrast palette — warm cream → orange → burgundy, 6 bands matching normal scale breaks.
const CONTRAST_RAMP = ["#FFF7EC", "#FDD49E", "#FC8D59", "#E34A33", "#B30000", "#7F0000"];

function formatMonthLabel(date) {
  return date.toLocaleString("en-US", { month: "long", year: "numeric" });
}


/**
 * Inject a discrete color legend below the rent map. Uses the same quantile
 * breaks as the live color scale so the user can read the choropleth.
 */
function injectRentLegend() {
  // Use a deterministic sample of breakpoints to show on the legend.
  // d3.scaleQuantile.quantiles() gives the 5 breakpoint values that split into 6 buckets.
  const allValues = DATA.rentTimeseries.map(d => d.zori).filter(Number.isFinite);
  const scale = d3.scaleQuantile().domain(allValues).range(CONFIG.ramps.rent);
  const breaks = scale.quantiles();   // 5 values

  // Build 6 labels — one per band start — so labels match the 6-column grid exactly.
  const minV = d3.min(allValues), maxV = d3.max(allValues);
  const stops = [minV, ...breaks, maxV];
  const labels = stops.slice(0, CONFIG.ramps.rent.length)
    .map(v => `$${Math.round(v).toLocaleString()}`);

  // Mount the legend after the figure-caption
  const figure = document.getElementById("rent-map").closest(".figure-frame");
  if (!figure || figure.querySelector(".rent-legend")) return;

  const legend = document.createElement("div");
  legend.className = "rent-legend";
  legend.innerHTML = `
    <div class="rent-legend-label">Median monthly rent by neighborhood (Zillow ZORI, USD)</div>
    <div class="rent-legend-bar">
      ${CONFIG.ramps.rent.map(c => `<span class="rent-legend-cell" style="background:${c}"></span>`).join("")}
    </div>
    <div class="rent-legend-stops">
      ${labels.map(l => `<span>${l}</span>`).join("")}
    </div>
  `;
  figure.appendChild(legend);
}


/**
 * Swap the legend swatch colors without rebuilding the legend.
 * Called whenever boost-contrast mode is toggled.
 */
function updateRentLegendSwatches(colors) {
  const cells = document.querySelectorAll(".rent-legend-bar .rent-legend-cell");
  cells.forEach((cell, i) => { cell.style.background = colors[i] || ""; });
}


/* ============================================================
   Custom hover tooltip — floats with the cursor, shows current-month value
   ============================================================ */

let _tooltipEl = null;
function ensureTooltip() {
  if (_tooltipEl) return _tooltipEl;
  _tooltipEl = document.createElement("div");
  _tooltipEl.className = "rent-tooltip";
  _tooltipEl.style.display = "none";
  document.body.appendChild(_tooltipEl);
  return _tooltipEl;
}

function showTooltip(nbhd, value) {
  const t = ensureTooltip();
  t.innerHTML = value == null
    ? `<div class="tt-nbhd">${nbhd}</div><div class="tt-value">no data</div>`
    : `<div class="tt-nbhd">${nbhd}</div>
       <div class="tt-value">$${Math.round(value).toLocaleString()}<span class="tt-unit">/mo</span></div>`;
  t.style.display = "block";
}

function hideTooltip() {
  if (_tooltipEl) _tooltipEl.style.display = "none";
}

function moveTooltip(evt) {
  if (!_tooltipEl) return;
  _tooltipEl.style.left = (evt.clientX + 14) + "px";
  _tooltipEl.style.top  = (evt.clientY + 14) + "px";
}
