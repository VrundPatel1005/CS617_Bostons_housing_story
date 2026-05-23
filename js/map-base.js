/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · map-base.js
   Shared Leaflet map factory used by the rent map (Section 01)
   and eviction map (Section 02).

   createBaseMap() mounts a Leaflet map into a given container,
   adds the dark basemap tile layer, and draws the neighborhood
   GeoJSON polygons. Each view passes its own style and hover
   callbacks via the options object.
   ============================================================ */

/**
 * Create a Leaflet map with neighborhood polygons.
 * @param {string} containerId — id of the div to mount into
 * @param {object} options — { style, onEachFeature, center, zoom }
 * @returns {{ map: L.Map, layer: L.GeoJSON } | null}
 */
function createBaseMap(containerId, options = {}) {
  const el = document.getElementById(containerId);
  if (!el) {
    console.error(`createBaseMap: no element #${containerId}`);
    return null;
  }
  el.innerHTML = "";   // clear placeholder

  const map = L.map(containerId, {
    center: options.center || CONFIG.map.center,
    zoom:   options.zoom   || CONFIG.map.zoom,
    minZoom: CONFIG.map.minZoom,
    maxZoom: CONFIG.map.maxZoom,
    zoomControl: true,
    scrollWheelZoom: false,   // disabled by default; enabled on focus
    attributionControl: true,
  });

  // Enable scroll-zoom only when the map is interacted with
  map.on("focus", () => map.scrollWheelZoom.enable());
  map.on("blur",  () => map.scrollWheelZoom.disable());
  // A click on the map counts as focus for keyboard users too
  el.addEventListener("mouseenter", () => map.scrollWheelZoom.enable());
  el.addEventListener("mouseleave", () => map.scrollWheelZoom.disable());

  L.tileLayer(CONFIG.map.tileURL, {
    attribution: CONFIG.map.tileAttribution,
    maxZoom: 18,
  }).addTo(map);

  const layer = L.geoJSON(DATA.neighborhoods, {
    style: options.style || CONFIG.map.defaultStyle,
    onEachFeature: options.onEachFeature || defaultOnEachFeature,
  }).addTo(map);

  map.fitBounds(layer.getBounds(), { padding: [20, 20] });

  return { map, layer };
}


function defaultOnEachFeature(feature, polygon) {
  polygon.bindTooltip(feature.properties.neighborhood, {
    sticky: true,
    direction: "top",
    className: "nbhd-tooltip",
  });
  polygon.on({
    mouseover: e => {
      e.target.setStyle(CONFIG.map.hoverStyle);
      e.target.bringToFront();
    },
    mouseout: e => {
      e.target.setStyle({
        weight:      CONFIG.map.defaultStyle.weight,
        color:       CONFIG.map.defaultStyle.color,
        fillOpacity: CONFIG.map.defaultStyle.fillOpacity,
      });
    },
  });
}
