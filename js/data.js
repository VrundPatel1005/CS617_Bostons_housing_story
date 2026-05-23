/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · data.js
   Loads all project datasets in parallel using Promise.all and
   stores them in the global DATA object for use by all views.

   Call loadAllData() once at startup (main.js) before initializing
   any view. All views read from DATA.* synchronously after that.
   ============================================================ */

const DATA = {
  neighborhoods:    null,
  rentTimeseries:   null,
  rentChange:       null,
  evictionsNbhd:    null,
  evictionsTract:   null,
  landUseChange:    null,
  neighborhoodsCSV: null,
};

async function loadAllData() {
  const [geo, rentTS, rentChg, evNbhd, evTract, luChange, nbhdCSV] =
    await Promise.all([
      d3.json(CONFIG.data.neighborhoods),
      d3.csv(CONFIG.data.rentTimeseries, d => ({
        neighborhood: d.neighborhood,
        month: new Date(d.month),
        zori: +d.zori,
      })),
      d3.csv(CONFIG.data.rentChange, parseRentChange),
      d3.csv(CONFIG.data.evictionsNbhd, autoTypeNumbers),
      d3.csv(CONFIG.data.evictionsTract, autoTypeNumbers),
      d3.csv(CONFIG.data.landUseChange, autoTypeNumbers),
      d3.csv(CONFIG.data.neighborhoodsCSV, autoTypeNumbers),
    ]);

  DATA.neighborhoods    = geo;
  DATA.rentTimeseries   = rentTS;
  DATA.rentChange       = rentChg;
  DATA.evictionsNbhd    = evNbhd;
  DATA.evictionsTract   = evTract;
  DATA.landUseChange    = luChange;
  DATA.neighborhoodsCSV = nbhdCSV;
}

/** Parse rent_change CSV — first column is an unnamed index. */
function parseRentChange(d) {
  const out = { neighborhood: d[""] || d.neighborhood };
  for (const key of Object.keys(d)) {
    if (key === "" || key === "neighborhood") continue;
    out[key] = +d[key];
  }
  return out;
}

/** Generic: cast numeric-looking columns to numbers. */
function autoTypeNumbers(d) {
  const out = {};
  for (const [k, v] of Object.entries(d)) {
    if (v === "" || v == null) { out[k] = null; continue; }
    const trimmed = String(v).trim();
    if (trimmed.match(/^-?[\d.]+$/)) {
      out[k] = +trimmed;
    } else {
      out[k] = v;
    }
  }
  return out;
}
