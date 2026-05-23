/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · view-burden-bars.js
   Section 04 — Rent burden horizontal bar chart

   Each row is a Boston neighborhood, sorted by 30%+ burden rate.
   Two bars per row (nested):
     Outer bar (light blue)  = % of renters spending ≥30% of income on rent
     Inner bar (dark blue)   = % of renters spending ≥50% (severely burdened)
   A dashed vertical line marks the citywide weighted average.
   Hover shows both rates and total renter household count.
   ============================================================ */

function initBurdenBars() {

  const container = document.getElementById("burden-bars");
  if (!container) return;
  container.innerHTML = "";   // clear placeholder

  // ---- Prep ----
  const data = DATA.neighborhoods.features
    .map(f => f.properties)
    .filter(d => d.rent_burdened_30plus_2023 != null)
    .map(d => ({
      neighborhood: d.neighborhood,
      burden30:     d.rent_burdened_30plus_2023,
      burden50:     d.rent_burdened_50plus_2023 || 0,
      renterPop:    d.renter_occ_2023 || 0,
    }))
    .sort((a, b) => b.burden30 - a.burden30);

  // Citywide weighted average (weighted by renter households)
  const totalRenters = d3.sum(data, d => d.renterPop);
  const cityAvg = totalRenters > 0
    ? d3.sum(data, d => d.burden30 * d.renterPop) / totalRenters
    : d3.mean(data, d => d.burden30);

  // ---- Dimensions ----
  const margin = { top: 50, right: 100, bottom: 40, left: 160 };
  const W = container.clientWidth;
  const rowHeight = 26;
  const H = Math.max(container.clientHeight, margin.top + margin.bottom + data.length * rowHeight);
  const innerW = W - margin.left - margin.right;
  const innerH = H - margin.top - margin.bottom;

  // ---- SVG ----
  const svg = d3.select(container).append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("width", "100%").attr("height", "100%")
    .style("display", "block");

  const g = svg.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  // ---- Scales ----
  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.burden30) * 1.05])
                            .range([0, innerW]);
  const yBand = d3.scaleBand().domain(data.map(d => d.neighborhood))
                              .range([0, innerH])
                              .padding(0.25);

  // ---- Axes / grid ----
  const xAxis = d3.axisBottom(x)
    .ticks(6)
    .tickFormat(d => (d * 100).toFixed(0) + "%");

  g.append("g")
    .attr("transform", `translate(0,${innerH})`)
    .call(xAxis)
    .call(g => {
      g.selectAll("text").attr("fill","var(--ink-soft)")
        .attr("font-family","var(--font-mono)").attr("font-size",11);
      g.selectAll("line, path").attr("stroke","var(--rule)");
    });

  // Vertical grid lines for each tick
  g.append("g").selectAll("line").data(x.ticks(6)).join("line")
    .attr("x1", d => x(d)).attr("x2", d => x(d))
    .attr("y1", 0).attr("y2", innerH)
    .attr("stroke","var(--rule)").attr("stroke-dasharray","2 4");

  // ---- 30%+ cost-burdened renters: outer bar ----
  g.selectAll("rect.bar-30")
    .data(data)
    .join("rect")
    .attr("class", "bar-30")
    .attr("y", d => yBand(d.neighborhood))
    .attr("x", 0)
    .attr("height", yBand.bandwidth())
    .attr("width", d => x(d.burden30))
    .attr("fill", "#9CCBE6")
    .attr("fill-opacity", 0.75)
    .attr("rx", 2);

  // ---- 50%+ severely cost-burdened: inner bar, visually nested ----
  g.selectAll("rect.bar-50")
    .data(data)
    .join("rect")
    .attr("class", "bar-50")
    .attr("y", d => yBand(d.neighborhood) + yBand.bandwidth() * 0.22)
    .attr("x", 0)
    .attr("height", yBand.bandwidth() * 0.56)
    .attr("width", d => x(d.burden50))
    .attr("fill", "#123660")
    .attr("rx", 2);

  // ---- Neighborhood labels (left side) ----
  g.selectAll("text.nbhd").data(data).join("text")
    .attr("class","nbhd")
    .attr("x", -10)
    .attr("y", d => yBand(d.neighborhood) + yBand.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor","end")
    .attr("font-family","var(--font-body)")
    .attr("font-size", 12).attr("font-weight", 500)
    .attr("fill", "var(--ink)")
    .text(d => d.neighborhood);

  // ---- Value labels at the end of each 30%+ bar ----
  g.selectAll("text.value-30").data(data).join("text")
    .attr("class","value-30")
    .attr("x", d => x(d.burden30) + 6)
    .attr("y", d => yBand(d.neighborhood) + yBand.bandwidth()/2)
    .attr("dy", "0.35em")
    .attr("font-family","var(--font-mono)")
    .attr("font-size", 11)
    .attr("fill", "var(--cyan)")
    .text(d => (d.burden30 * 100).toFixed(0) + "%");

  // ---- Citywide-average reference line ----
  g.append("line")
    .attr("x1", x(cityAvg)).attr("x2", x(cityAvg))
    .attr("y1", -8).attr("y2", innerH + 8)
    .attr("stroke", "var(--burden-blue)")
    .attr("stroke-width", 2)
    .attr("stroke-dasharray", "4 4");
  g.append("text")
    .attr("x", x(cityAvg))
    .attr("y", -14)
    .attr("text-anchor","middle")
    .attr("font-family","var(--font-mono)")
    .attr("font-size", 10)
    .attr("letter-spacing", "0.08em")
    .attr("fill", "var(--burden-blue)")
    .text(`CITY AVG. ${(cityAvg*100).toFixed(0)}%`);

  // ---- Title + legend (top) ----
  const legendY = -32;
  const legendG = svg.append("g")
    .attr("transform", `translate(${margin.left},${margin.top + legendY})`);

  legendG.append("rect")
    .attr("x", 0)
    .attr("y", -8)
    .attr("width", 14)
    .attr("height", 14)
    .attr("fill", "#9CCBE6")
    .attr("fill-opacity", 0.75)
    .attr("rx", 2);
  legendG.append("text")
    .attr("x", 20)
    .attr("y", 3)
    .attr("font-family", "var(--font-mono)")
    .attr("font-size", 11)
    .attr("fill", "var(--ink-soft)")
    .text("30% or more of income on rent");

  legendG.append("rect")
    .attr("x", 310)
    .attr("y", -8)
    .attr("width", 14)
    .attr("height", 14)
    .attr("fill", "#123660")
    .attr("rx", 2);
  legendG.append("text")
    .attr("x", 330)
    .attr("y", 3)
    .attr("font-family", "var(--font-mono)")
    .attr("font-size", 11)
    .attr("fill", "var(--ink-soft)")
    .text("50% or more of income on rent");

  // ---- Hover interactions ----
  const overlays = g.selectAll("rect.bar-overlay").data(data).join("rect")
    .attr("class","bar-overlay")
    .attr("y", d => yBand(d.neighborhood) - 4)
    .attr("x", -margin.left + 10)
    .attr("width", innerW + margin.left)
    .attr("height", yBand.bandwidth() + 8)
    .attr("fill", "transparent")
    .style("cursor", "pointer");

  overlays
    .on("mouseover", function(event, d) {
      d3.selectAll("rect.bar-30, rect.bar-50")
        .filter(b => b.neighborhood === d.neighborhood)
        .classed("bar-hovered", true);
      showBurdenTooltip(d);
    })
    .on("mouseout", function(event, d) {
      d3.selectAll("rect.bar-30, rect.bar-50")
        .filter(b => b.neighborhood === d.neighborhood)
        .classed("bar-hovered", false);
      hideBurdenTooltip();
    })
    .on("mousemove", e => moveBurdenTooltip(e));

  window._burdenBars = { svg, data };
}


/* ============================================================
   Burden tooltip
   ============================================================ */

let _burdenTooltipEl = null;
function ensureBurdenTooltip() {
  if (_burdenTooltipEl) return _burdenTooltipEl;
  _burdenTooltipEl = document.createElement("div");
  _burdenTooltipEl.className = "burden-tooltip";
  _burdenTooltipEl.style.display = "none";
  document.body.appendChild(_burdenTooltipEl);
  return _burdenTooltipEl;
}

function showBurdenTooltip(d) {
  const t = ensureBurdenTooltip();
  t.innerHTML = `
    <div class="tt-nbhd">${d.neighborhood}</div>

    <div class="tt-row">
      <span class="tt-label">Cost burdened: 30% or more on rent</span>
      <span class="tt-num tt-num-burden">${(d.burden30 * 100).toFixed(0)}%</span>
    </div>

    <div class="tt-row">
      <span class="tt-label">Severely cost burdened: 50% or more on rent</span>
      <span class="tt-num">${(d.burden50 * 100).toFixed(0)}%</span>
    </div>

    <div class="tt-row">
      <span class="tt-label">Total renter households</span>
      <span class="tt-num">${d.renterPop.toLocaleString()}</span>
    </div>
  `;
  t.style.display = "block";
}

function hideBurdenTooltip() { if (_burdenTooltipEl) _burdenTooltipEl.style.display = "none"; }

function moveBurdenTooltip(evt) {
  if (!_burdenTooltipEl) return;
  _burdenTooltipEl.style.left = (evt.clientX + 14) + "px";
  _burdenTooltipEl.style.top  = (evt.clientY + 14) + "px";
}
