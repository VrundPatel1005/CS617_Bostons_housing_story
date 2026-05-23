/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · config.js
   Shared constants: data file paths, Leaflet map defaults, and
   color ramps used by all four section views.
   ============================================================ */

// One accent color per section — muted civic palette, colorblind-safe.
// Used for nav highlights, hover strokes, and chart accents.
// Do NOT use these for choropleth intensity; use CONFIG.ramps instead.
const sectionThemes = {
  rents:          { color: "#D97706", name: "orange" },
  evictions:      { color: "#B91C1C", name: "red"    },
  gentrification: { color: "#2F8F83", name: "teal"   },
  burden:         { color: "#3B6EA8", name: "blue"   },
};

const CONFIG = {

  // ---------- Data file paths ----------
  data: {
    neighborhoods:    "data/neighborhoods.geojson",
    rentTimeseries:   "data/rent_timeseries.csv",
    rentChange:       "data/rent_change_neighborhood.csv",
    evictionsNbhd:    "data/evictions_neighborhood.csv",
    evictionsTract:   "data/evictions_tract.csv",
    landUseChange:    "data/land_use_change.csv",
    neighborhoodsCSV: "data/neighborhoods_slim.csv",
  },

  // Expose sectionThemes inside CONFIG for backward compatibility
  themes: sectionThemes,

  // ---------- Map setup ----------
  map: {
    center: [42.32, -71.07],
    zoom: 12,
    minZoom: 11,
    maxZoom: 16,

    // Dark basemap to match the dark aesthetic. Carto Dark Matter no-labels.
    tileURL: "https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png",
    tileAttribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://carto.com/attributions">CARTO</a>',

    // Default polygon style — views override with metric-based fills
    defaultStyle: {
      color: "#F9F6FF",
      weight: 0.5,
      opacity: 0.4,
      fillColor: "#252040",
      fillOpacity: 0.4,
    },
    hoverStyle: {
      weight: 2.5,
      color: "#D97706",
      fillOpacity: 0.85,
    },
  },

  // ---------- Color ramps for the four views ----------
  // These ramps use ColorBrewer-style palettes, widely used in cartography
  // and data visualization. The ramps progress from light to dark so higher
  // values feel visually stronger and remain readable in grayscale.
  ramps: {
    // Rent — warm cream to deep amber. Civic, readable.
    rent: ["#FEF3E2", "#FDDDB5", "#F9B97A", "#ED8C3D", "#D97706", "#7A3E00"],

    // Evictions — pale red to deep crimson.
    evictions: ["#FEF2F2", "#FECACA", "#F87171", "#DC2626", "#B91C1C", "#5C0F0F"],

    // Neighborhood change — diverging green-cream-teal (Version A low → neutral → Version B high).
    gent: ["#1E5631", "#5A9367", "#A8C8A0", "#F4ECC2", "#7BC4B6", "#2F8F83", "#143E3A"],

    // Rent burden — light to dark blue.
    burden: ["#EFF3FF", "#C6DBEF", "#9ECAE1", "#6BAED6", "#3B6EA8", "#1E3A6E"],

    // Demographic overlay — light to dark purple (eviction map).
    demographics: [
      "#F2F0F7", "#DADAEB", "#BCBDDC", "#9E9AC8", "#756BB1", "#54278F"
    ],
  },

  // ---------- Section IDs ----------
  sections: ["hero", "rents", "evictions", "gentrification", "burden", "close"],
};

// Alias: view-gent-scatter.js references CONFIG.ramps.shift for the neighborhood change ramp
CONFIG.ramps.shift = CONFIG.ramps.gent;
