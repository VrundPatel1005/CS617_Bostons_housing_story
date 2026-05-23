/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · view-eviction-map.js
   Section 02 — Eviction filing choropleth with demographic overlay

   Features
   - Default view: eviction filings per 1,000 renter households
     using a 6-step pale-red → deep-crimson quantile ramp
   - Toggle view: % Black + Hispanic residents per neighborhood
     using a 6-step light → dark purple ramp (visually distinct)
   - Mode buttons update the map fill, legend, and correlation note
   - Hover tooltip: neighborhood, filings/1k renters, % minority,
     and ratio vs. pre-pandemic baseline
   ============================================================ */

function initEvictionMap() {

  // ---- 1. Compute thresholds + scales over the actual data ----
  const filingsValues = DATA.neighborhoods.features
    .map(f => f.properties.filings_per_1k_renters)
    .filter(Number.isFinite);

  // Color-blind safe sequential ramp for filings — YlOrRd derivative
  const filingsScale = d3.scaleQuantile()
    .domain(filingsValues)
    .range(CONFIG.ramps.evictions);

  // Demographic scale: combined share of Black and Hispanic residents, 2023.
  // Uses ColorBrewer Purples so this overlay reads as a visually distinct
  // variable from the eviction filings (orange-red) ramp.
  const demographicValues = DATA.neighborhoods.features.map(f =>
    f.properties.pct_black_2023 + f.properties.pct_hispanic_2023
  );
  const demographicScale = d3.scaleQuantile()
    .domain(demographicValues)
    .range(CONFIG.ramps.demographics);
  // Legacy alias used below
  const raceScale = demographicScale;

  // Mode state: "filings" or "race"
  let mode = "filings";

  function getColor(feature) {
    if (mode === "filings") {
      const v = feature.properties.filings_per_1k_renters;
      return v == null ? "#1A1530" : filingsScale(v);
    }
    if (mode === "race") {
      const v = (feature.properties.pct_black_2023 || 0)
              + (feature.properties.pct_hispanic_2023 || 0);
      return raceScale(v);
    }
  }

  // ---- 2. Create the map ----
  const out = createBaseMap("eviction-map", {
    style: feature => ({
      fillColor: getColor(feature),
      color: "#0E0B1A",
      weight: 1,
      fillOpacity: 0.92,
    }),
    onEachFeature: (feature, layer) => {
      layer.on({
        mouseover: e => {
          e.target.setStyle({ weight: 2.5, color: "#B91C1C" });
          e.target.bringToFront();
          showEvictionTooltip(feature.properties);
        },
        mouseout: e => {
          e.target.setStyle({ weight: 1, color: "#0E0B1A" });
          hideEvictionTooltip();
        },
        mousemove: e => moveEvictionTooltip(e.originalEvent),
      });
    }
  });
  if (!out) return;
  const { map, layer } = out;

  // ---- 3. Build controls ----
  const controls = document.getElementById("eviction-map-controls");
  controls.innerHTML = `
    <div class="ev-mode-switch" role="tablist" aria-label="Map view mode">
      <button class="ev-mode-btn is-active" data-mode="filings" role="tab" aria-selected="true">
        <span class="ev-dot" style="background:#FDA84B"></span>
        Filings per 1,000 renters
      </button>
      <button class="ev-mode-btn" data-mode="race" role="tab" aria-selected="false">
        <span class="ev-dot" style="background:#39998C"></span>
        % Black + Hispanic residents
      </button>
    </div>
    <div class="ev-correlation-note" id="ev-corr-note">
      <strong>The pattern:</strong> neighborhoods with higher eviction filing rates
      often overlap with areas that have higher shares of Black and Hispanic residents.
      Toggle the map view to compare the patterns.
    </div>
  `;

  document.querySelectorAll(".ev-mode-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      document.querySelectorAll(".ev-mode-btn").forEach(b => {
        const on = b.dataset.mode === mode;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on);
      });
      // Recolor all polygons
      layer.eachLayer(p => p.setStyle({ fillColor: getColor(p.feature) }));
      // Update the dynamic note
      updateCorrelationNote();
      // Swap legend
      renderEvictionLegend();
    });
  });

  // ---- 4. Inject legend ----
  renderEvictionLegend();

  function renderEvictionLegend() {
    const figure = document.getElementById("eviction-map").closest(".figure-frame");
    let legend = figure.querySelector(".eviction-legend");
    if (!legend) {
      legend = document.createElement("div");
      legend.className = "eviction-legend";
      figure.appendChild(legend);
    }

    const isFilings = mode === "filings";
    const scale = isFilings ? filingsScale : demographicScale;

    const breaks = scale.quantiles();

    const minV = isFilings ? d3.min(filingsValues) : d3.min(demographicValues);
    const maxV = isFilings ? d3.max(filingsValues) : d3.max(demographicValues);

    const stops = [minV, ...breaks, maxV];

    const formatStop = v => {
      if (isFilings) {
        return Math.round(v).toString();
      }
      return Math.round(v * 100) + "%";
    };

    const colors = scale.range();
    legend.innerHTML = `
      <div class="eviction-legend-label">
        ${isFilings
          ? "Eviction filings per 1,000 renter households"
          : "Black and Hispanic share of residents, 2023"}
      </div>
      <div class="eviction-legend-bar">
        ${colors.map(c => `<span class="eviction-legend-cell" style="background:${c}"></span>`).join("")}
      </div>
      <div class="eviction-legend-stops">
        ${stops.slice(0, colors.length).map(v => `<span>${formatStop(v)}</span>`).join("")}
      </div>
    `;
  }

  function updateCorrelationNote() {
    const note = document.getElementById("ev-corr-note");

    if (mode === "filings") {
      note.innerHTML = `
        <strong>The pattern:</strong> eviction filings are concentrated in
        Dorchester, Roxbury, and Mattapan, which together account for about
        46% of citywide filings. Switch to the demographic overlay to compare
        where these patterns overlap.
      `;
    } else {
      note.innerHTML = `
        <strong>The overlap:</strong> neighborhoods with the highest eviction
        filing rates also tend to have higher shares of Black and Hispanic
        residents. In the underlying tract-level data, predominantly Black
        census tracts show filing rates about 3.5× higher than predominantly
        white tracts.
      `;
    }
  }

  updateCorrelationNote();

  // Expose for debugging
  window._evictionMap = { map, layer, setMode: (m) => {
    document.querySelector(`.ev-mode-btn[data-mode="${m}"]`)?.click();
  }};
}


/* ============================================================
   Eviction tooltip
   ============================================================ */

let _evTooltipEl = null;
function ensureEvictionTooltip() {
  if (_evTooltipEl) return _evTooltipEl;
  _evTooltipEl = document.createElement("div");
  _evTooltipEl.className = "eviction-tooltip";
  _evTooltipEl.style.display = "none";
  document.body.appendChild(_evTooltipEl);
  return _evTooltipEl;
}

function showEvictionTooltip(props) {
  const t = ensureEvictionTooltip();
  const filings = props.filings_per_1k_renters;
  const minority = (props.pct_black_2023 || 0) + (props.pct_hispanic_2023 || 0);
  const ratio = props.pandemic_vs_baseline;
  t.innerHTML = `
    <div class="tt-nbhd">${props.neighborhood}</div>

    <div class="tt-row">
      <span class="tt-label">Filings per 1,000 renters</span>
      <span class="tt-num">${filings != null ? filings.toFixed(1) : "—"}</span>
    </div>

    <div class="tt-row">
      <span class="tt-label">Black and Hispanic share</span>
      <span class="tt-num">
        ${minority != null && !Number.isNaN(minority) ? (minority * 100).toFixed(0) + "%" : "—"}
      </span>
    </div>

    <div class="tt-row">
      <span class="tt-label">Compared with pre-pandemic baseline</span>
      <span class="tt-num ${ratio > 1 ? "tt-num-warn" : ""}">
        ${ratio != null && !Number.isNaN(ratio) ? ratio.toFixed(2) + "×" : "—"}
      </span>
    </div>
  `;
  t.style.display = "block";
}

function hideEvictionTooltip() {
  if (_evTooltipEl) _evTooltipEl.style.display = "none";
}

function moveEvictionTooltip(evt) {
  if (!_evTooltipEl) return;
  _evTooltipEl.style.left = (evt.clientX + 14) + "px";
  _evTooltipEl.style.top  = (evt.clientY + 14) + "px";
}
