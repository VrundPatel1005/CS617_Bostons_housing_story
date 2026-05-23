/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · main.js
   Entry point. Boots the project in order:
     1. Scroll engine + counters (no data needed)
     2. Parallel data load
     3. All four section views
   Any data-load failure is surfaced in the UI and console.
   ============================================================ */

(async function boot() {
  // 1. Wire up scroll engine + counters (independent of data)
  initScroll();
  initCounters();

  // 2. Load all datasets
  try {
    await loadAllData();
  } catch (err) {
    console.error("Data load failed:", err);
    showLoadError(err);
    return;
  }

  // 3. Diagnostic log
  logDataSummary();

  // 4. Initialize all four views
  initRentMap();
  initEvictionMap();
  initGentScatter();
  initBurdenBars();

  console.log(
    "%c✓ Boston housing story initialized.",
    "color: #2AA198; font-weight: bold"
  );
})();


/* ---------- Diagnostics ---------- */

function logDataSummary() {
  console.group(
    "%c✓ Boston housing data loaded",
    "color: #E07B39; font-weight: bold"
  );
  console.log(`Neighborhoods (GeoJSON):    ${DATA.neighborhoods.features.length}`);
  console.log(`Rent timeseries rows:       ${DATA.rentTimeseries.length}`);
  console.log(`Rent change rows:           ${DATA.rentChange.length}`);
  console.log(`Evictions (neighborhood):   ${DATA.evictionsNbhd.length}`);
  console.log(`Evictions (tract):          ${DATA.evictionsTract.length}`);
  console.log(`Land-use change rows:       ${DATA.landUseChange.length}`);
  console.log(`Slim neighborhood table:    ${DATA.neighborhoodsCSV.length}`);

  const geoNames = new Set(DATA.neighborhoods.features.map(f => f.properties.neighborhood));
  const csvNames = new Set(DATA.neighborhoodsCSV.map(d => d.neighborhood));
  const onlyInGeo = [...geoNames].filter(n => !csvNames.has(n));
  const onlyInCSV = [...csvNames].filter(n => !geoNames.has(n));
  if (onlyInGeo.length || onlyInCSV.length) {
    console.warn("Name mismatch geojson ↔ CSV:", { onlyInGeo, onlyInCSV });
  } else {
    console.log(
      "%c✓ Neighborhood names validated across files",
      "color: #2AA198; font-weight: bold"
    );
  }
  console.groupEnd();
}


function showLoadError(err) {
  document.querySelectorAll(".placeholder-note").forEach(p => {
    p.innerHTML = `
      <strong style="color: var(--eviction-red)">Data could not be loaded.</strong><br>
      Check that the required files are saved in the <code>data/</code> folder, then refresh the page.<br>
      <small style="color: var(--ink-faint)">Error: ${err.message}</small>
    `;
  });

  console.error(
    "%cBoston's Housing Landscape: data load failed.\n" +
    "%cExpected files in ./data/:\n" +
    "  neighborhoods.geojson\n" +
    "  neighborhoods_slim.csv\n" +
    "  rent_timeseries.csv\n" +
    "  rent_change_neighborhood.csv\n" +
    "  evictions_neighborhood.csv\n" +
    "  evictions_tract.csv\n" +
    "  land_use_change.csv\n\n" +
    "If you opened index.html directly in a browser, start a local server:\n" +
    "  python3 -m http.server 8000",
    "color: #C0392B; font-weight: bold; font-size: 14px",
    "color: #B5ABD0"
  );
}
