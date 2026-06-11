# Boston's Housing Landscape

An interactive, scroll-driven data story examining how **rent growth, eviction
filings, rent burden, and neighborhood change** vary across Boston neighborhoods
from roughly 2014 to 2026. As you scroll, four linked visualizations animate in
to build the argument — two choropleth maps, a scatter plot, and a bar chart —
each backed by cleaned public housing data. Built for the CS617 data
visualization course.

## The four sections

| Section | Visualization | Question it answers |
| --- | --- | --- |
| Rents | Leaflet choropleth (`view-rent-map.js`) | Where has rent risen the most? |
| Evictions | Leaflet choropleth (`view-eviction-map.js`) | Where are eviction filings concentrated? |
| Gentrification | D3 scatter plot (`view-gent-scatter.js`) | How do rent change and neighborhood change relate? |
| Rent burden | D3 bar chart (`view-burden-bars.js`) | Where do renters spend the largest share of income on rent? |

Supporting interaction lives in `scroll.js` (scrollytelling triggers),
`counters.js` (animated stat counters), `map-base.js` (shared Leaflet setup),
and `main.js` (wiring). Shared constants — data paths, map defaults, and color
ramps — are centralized in `config.js`.

## Tech stack

- **Vanilla JavaScript** (no framework, no build step) — ~1,560 lines across
  modular `js/` files, one per view.
- **[D3.js v7](https://d3js.org/)** — the scatter plot, bar chart, scales, and color ramps.
- **[Leaflet 1.9.4](https://leafletjs.com/)** — the choropleth maps, over a CARTO
  dark basemap.
- **HTML/CSS** — layout and the scroll narrative.
- Data prepared in a **Jupyter notebook** (`notebooks/data_pipeline.ipynb`).

## Data

Cleaned datasets live in [`data/`](data/) and are loaded at runtime (paths are
defined in `js/config.js`):

| File | Contents |
| --- | --- |
| `neighborhoods.geojson` | Boston neighborhood boundaries (map geometry) |
| `rent_timeseries.csv` | Rent over time by neighborhood |
| `rent_change_neighborhood.csv` | Rent change per neighborhood |
| `evictions_neighborhood.csv` | Eviction filings by neighborhood |
| `evictions_tract.csv` | Eviction filings at census-tract level |
| `land_use_change.csv` | Neighborhood land-use change |
| `neighborhoods_slim.csv` / `neighborhoods_master.csv` | Per-neighborhood attribute tables |

The data wrangling that produced these files is in
`notebooks/data_pipeline.ipynb`. The written analysis and proposal are in
[`docs/`](docs/) (`CS617_Report_Vrund_Patel.pdf`, `CS617_Proposal_Vrund_Patel.pdf`).

## Running it

The page fetches CSV and GeoJSON files at runtime, so serve the folder over HTTP
rather than opening `index.html` from disk (a `file://` page is blocked from
reading the data):

```bash
cd CS617_Bostons_housing_story
python3 -m http.server
```

Then open <http://localhost:8000> in your browser. Leaflet and D3 load from CDNs,
so an internet connection is needed on first load.

## Project structure

```text
CS617_Bostons_housing_story/
├── index.html      # The scroll narrative and section markup
├── css/styles.css  # Layout and visual design
├── js/             # config + one module per view + scroll/counters/map helpers
├── data/           # Cleaned CSV and GeoJSON datasets
├── docs/           # Course proposal and final report (PDF)
└── notebooks/      # Jupyter data-preparation pipeline
```

## Status

Complete — a finished CS617 course project, including the written report.
