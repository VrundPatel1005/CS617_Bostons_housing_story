/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · view-gent-scatter.js
   Section 03 — Neighborhood change scatter plot (Version A vs Version B)

   Plots:  x = gent_index_v1  (Version A: Demographic Change Score)
           y = gent_index_v2  (Version B: Class-Based Change Score)

   Each dot is a Boston neighborhood; dot size = total eviction filings.
   The identity diagonal (x == y) marks perfect agreement between scores.
   Dots above the diagonal score higher under Version B (class-based).
   Dots below the diagonal score higher under Version A (demographic).
   ============================================================ */

function initGentScatter() {

  const container = document.getElementById("gent-scatter");
  if (!container) return;
  container.innerHTML = "";   // clear placeholder

  // Filter: only neighborhoods with both v1 and v2 (Chinatown is NaN by design)
  const data = DATA.neighborhoods.features
    .map(f => f.properties)
    .filter(p => p.gent_index_v1 != null && p.gent_index_v2 != null);

  // ---- Dimensions ----
  const margin = { top: 40, right: 90, bottom: 60, left: 70 };
  const W = container.clientWidth;
  const H = container.clientHeight;
  const innerW = W - margin.left - margin.right;
  const innerH = H - margin.top  - margin.bottom;

  // ---- SVG scaffold ----
  const svg = d3.select(container).append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("width", "100%").attr("height", "100%")
    .style("background", "var(--bg)");

  const g = svg.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  // ---- Scales ----
  const x = d3.scaleLinear().domain([0, 1]).range([0, innerW]);
  const y = d3.scaleLinear().domain([0, 1]).range([innerH, 0]);
  // Dot size by total filings (population-weighted relevance)
  const r = d3.scaleSqrt()
    .domain([0, d3.max(data, d => d.filings_total)])
    .range([4, 18]);

  // ---- Background quadrant tints (shows the meaning of off-diagonal) ----
  // Upper-left half  = Version B score higher → lime tint
  // Lower-right half = Version A score higher → magenta tint
  const defs = svg.append("defs");
  defs.append("clipPath").attr("id","clipAboveDiag").append("polygon")
    .attr("points", `0,0 ${innerW},0 0,${innerH}`)
    .attr("transform", `translate(${margin.left},${margin.top})`);
  defs.append("clipPath").attr("id","clipBelowDiag").append("polygon")
    .attr("points", `${innerW},0 ${innerW},${innerH} 0,${innerH}`)
    .attr("transform", `translate(${margin.left},${margin.top})`);

  svg.append("rect")
    .attr("x", margin.left).attr("y", margin.top)
    .attr("width", innerW).attr("height", innerH)
    .attr("clip-path", "url(#clipAboveDiag)")
    .attr("fill", "var(--lime)").attr("opacity", 0.06)
    .style("pointer-events", "none");
  svg.append("rect")
    .attr("x", margin.left).attr("y", margin.top)
    .attr("width", innerW).attr("height", innerH)
    .attr("clip-path", "url(#clipBelowDiag)")
    .attr("fill", "var(--magenta)").attr("opacity", 0.06)
    .style("pointer-events", "none");

  // ---- Direction labels — placed in opposite corners so they don't overlap dots ----
  g.append("text")
    .attr("x", innerW * 0.04)
    .attr("y", innerH * 0.08)
    .attr("fill", "var(--shift-teal)")
    .attr("font-family", "var(--font-mono)")
    .attr("font-size", 11)
    .attr("opacity", 0.75)
    .text("Class-based score is higher →");
  g.append("text")
    .attr("x", innerW * 0.96)
    .attr("y", innerH * 0.94)
    .attr("text-anchor", "end")
    .attr("fill", "var(--rent-orange)")
    .attr("font-family", "var(--font-mono)")
    .attr("font-size", 11)
    .attr("opacity", 0.75)
    .text("← Demographic-change score is higher");

  // ---- Grid ----
  const gridLines = d3.range(0.2, 1.01, 0.2);
  g.append("g").attr("class", "gent-grid")
    .selectAll("line.v").data(gridLines).join("line")
      .attr("class","v")
      .attr("x1", d => x(d)).attr("x2", d => x(d))
      .attr("y1", 0).attr("y2", innerH)
      .attr("stroke", "var(--rule)").attr("stroke-dasharray", "2 4");
  g.append("g").attr("class", "gent-grid")
    .selectAll("line.h").data(gridLines).join("line")
      .attr("class","h")
      .attr("y1", d => y(d)).attr("y2", d => y(d))
      .attr("x1", 0).attr("x2", innerW)
      .attr("stroke", "var(--rule)").attr("stroke-dasharray", "2 4");

  // ---- Identity diagonal (where v1 == v2) ----
  g.append("line")
    .attr("x1", x(0)).attr("y1", y(0))
    .attr("x2", x(1)).attr("y2", y(1))
    .attr("stroke", "var(--ink-soft)")
    .attr("stroke-width", 1.5)
    .attr("stroke-dasharray", "5 5")
    .attr("opacity", 0.5);

  // ---- Axes ----
  g.append("g")
    .attr("transform", `translate(0,${innerH})`)
    .call(d3.axisBottom(x).ticks(5).tickFormat(d3.format(".1f")))
    .call(g => {
      g.selectAll("text").attr("fill", "var(--ink-soft)")
        .attr("font-family", "var(--font-mono)").attr("font-size", 11);
      g.selectAll("line, path").attr("stroke", "var(--rule)");
    });
  g.append("g")
    .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format(".1f")))
    .call(g => {
      g.selectAll("text").attr("fill", "var(--ink-soft)")
        .attr("font-family", "var(--font-mono)").attr("font-size", 11);
      g.selectAll("line, path").attr("stroke", "var(--rule)");
    });

  // ---- Axis titles ----
  g.append("text")
    .attr("x", innerW / 2)
    .attr("y", innerH + 45)
    .attr("text-anchor", "middle")
    .attr("fill", "var(--ink)")
    .attr("font-family", "var(--font-display)")
    .attr("font-size", 13)
    .attr("letter-spacing", "0.05em")
    .text("DEMOGRAPHIC CHANGE SCORE");

  g.append("text")
    .attr("transform", `rotate(-90)`)
    .attr("x", -innerH / 2)
    .attr("y", -48)
    .attr("text-anchor", "middle")
    .attr("fill", "var(--shift-teal)")
    .attr("font-family", "var(--font-display)")
    .attr("font-size", 13)
    .attr("letter-spacing", "0.05em")
    .text("CLASS-BASED CHANGE SCORE");

  // ---- Dots ----
  // teal  = Version B (class-based) score is higher
  // orange = Version A (demographic) score is higher
  const getIndexColor = d =>
    d.gent_index_v2 > d.gent_index_v1
      ? "var(--shift-teal)"
      : "var(--rent-orange)";

  const dots = g.append("g")
    .selectAll("circle")
    .data(data)
    .join("circle")
    .attr("cx", d => x(d.gent_index_v1))
    .attr("cy", d => y(d.gent_index_v2))
    .attr("r", d => r(d.filings_total))
    .attr("fill", getIndexColor)
    .attr("fill-opacity", 0.6)
    .attr("stroke", getIndexColor)
    .attr("stroke-width", 1.5)
    .style("cursor", "pointer");

  // ---- Interactivity ----
  dots
    .on("mouseover", function(event, d) {
      dots.attr("fill-opacity", 0.15).attr("stroke-opacity", 0.15);
      d3.select(this)
        .attr("fill-opacity", 1)
        .attr("stroke-opacity", 1)
        .attr("stroke-width", 3)
        .attr("r", rd => r(rd.filings_total) + 2);
      showGentTooltip(d);
    })
    .on("mouseout", function() {
      dots
        .attr("fill-opacity", 0.6)
        .attr("stroke-opacity", 1)
        .attr("stroke-width", 1.5)
        .attr("r", d => r(d.filings_total));
      hideGentTooltip();
    })
    .on("mousemove", e => moveGentTooltip(e));

  // ---- Legend in the corner ----
  const legend = svg.append("g")
    .attr("transform", `translate(${W - 80}, ${margin.top + 10})`);
  legend.append("text")
    .attr("x", 0).attr("y", 0)
    .attr("fill", "var(--ink-soft)").attr("font-family", "var(--font-mono)")
    .attr("font-size", 10).attr("letter-spacing", "0.08em")
    .text("DOT SIZE");
  legend.append("text")
    .attr("x", 0).attr("y", 16)
    .attr("fill", "var(--ink-faint)").attr("font-family", "var(--font-mono)")
    .attr("font-size", 10)
    .text("Filings total");
  // Sample circles — dynamic cy so large circles never overlap
  let cyCursor = 36;
  [50, 1500, 3000].forEach(v => {
    const radius = r(v);
    cyCursor += radius;
    legend.append("circle")
      .attr("cx", 20).attr("cy", cyCursor)
      .attr("r", radius)
      .attr("fill", "none").attr("stroke", "var(--ink-soft)")
      .attr("stroke-width", 1);
    legend.append("text")
      .attr("x", 42).attr("y", cyCursor + 4)
      .attr("fill", "var(--ink-soft)").attr("font-family", "var(--font-mono)")
      .attr("font-size", 10)
      .text(v.toLocaleString());
    cyCursor += radius + 8;
  });

  // Expose
  window._gentScatter = { svg, data };
}


/* ============================================================
   Gentrification tooltip
   ============================================================ */

let _gentTooltipEl = null;
function ensureGentTooltip() {
  if (_gentTooltipEl) return _gentTooltipEl;
  _gentTooltipEl = document.createElement("div");
  _gentTooltipEl.className = "shift-tooltip";
  _gentTooltipEl.style.display = "none";
  document.body.appendChild(_gentTooltipEl);
  return _gentTooltipEl;
}

function showGentTooltip(d) {
  const t = ensureGentTooltip();

  const v1 = d.gent_index_v1;
  const v2 = d.gent_index_v2;
  const delta = v2 - v1;

  const interp = delta > 0.03
    ? "The class-based score is higher, suggesting stronger neighborhood change signals beyond demographics alone."
    : delta < -0.03
      ? "The demographic change score is higher than the class-based score for this neighborhood."
      : "Both scores give similar readings for this neighborhood.";

  const filingsRow = (d.filings_total != null && !Number.isNaN(d.filings_total))
    ? `<div class="tt-row">
        <span class="tt-label">Total eviction filings</span>
        <span class="tt-num">${d.filings_total.toLocaleString()}</span>
      </div>`
    : "";

  t.innerHTML = `
    <div class="tt-nbhd">${d.neighborhood}</div>

    <div class="tt-row">
      <span class="tt-label">Demographic Change Score</span>
      <span class="tt-num">${v1 != null && !Number.isNaN(v1) ? v1.toFixed(2) : "—"}</span>
    </div>

    <div class="tt-row">
      <span class="tt-label">Class-Based Change Score</span>
      <span class="tt-num tt-num-shift">${v2 != null && !Number.isNaN(v2) ? v2.toFixed(2) : "—"}</span>
    </div>

    <div class="tt-row tt-row-em">
      <span class="tt-label">Difference (B − A)</span>
      <span class="tt-num">${delta != null && !Number.isNaN(delta) ? `${delta > 0 ? "+" : ""}${delta.toFixed(2)}` : "—"}</span>
    </div>

    ${filingsRow}

    <div class="tt-interp">${interp}</div>
  `;

  t.style.display = "block";
}

function hideGentTooltip() { if (_gentTooltipEl) _gentTooltipEl.style.display = "none"; }

function moveGentTooltip(evt) {
  if (!_gentTooltipEl) return;
  _gentTooltipEl.style.left = (evt.clientX + 14) + "px";
  _gentTooltipEl.style.top  = (evt.clientY + 14) + "px";
}
