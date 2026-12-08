# Dubai Atlas

A React and Three.js analytics dashboard for Dubai’s tourism and hospitality sector. It compares published visitor totals at matching calendar cutoffs and connects visitor demand, hotel activity, and source markets to interactive 3D scenes. The default view uses the November 2026 release, with overnight arrivals through October and supporting hotel and market data through August.

## Run locally

Use Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev
```

`npm run build` creates the static website in `dist/`. `npm run preview` serves that build locally. The dashboard reads a bundled snapshot and runs without API credentials.

## Explore the atlas

- Switch among January–October 2026, January–August 2026, and full-year 2025.
- Orbit and zoom the animated city, then follow a hotspot, tab, or KPI to its detailed scene. The terminal has monthly and cumulative visitor metrics. The hotel cutaway has bedroom, bathroom, and city-view hotspots. The globe has all nine DET regions and rotates toward each selected origin.
- The 3D scene fills the browser viewport on every tab. Open Analytics to show the detail drawer, or use the fullscreen control to hide browser chrome where supported.
- Use the detail panel to explore the same metrics with a keyboard or without WebGL. The pause button stops ambient vehicle and route animations. Reduced-motion preferences are honored on entry.
- Export the active tourism snapshot as CSV with a source URL for every row.

## Data and calculations

The data in `src/data.js` was transcribed from official Dubai releases. Every value is linked to its report in the dashboard or the exported CSV.

- International overnight visitors are compared at matching year-to-date checkpoints. Year-over-year change is `(current / previous − 1) × 100` using the rounded published figures. Monthly arrivals are taken directly from the sources.
- Hotel occupancy comparisons are given in percentage points. The 2026 occupancy values are monthly and occupied room nights cover January–August. The historical view uses full-year hotel figures.
- Market shares are the rounded percentages published by DET. The visitor measure and the hotel occupancy measure cover populations defined separately in the DET reports.

Primary sources include the [November 2026 City Briefing](https://www.dubaidet.gov.ae/en/newsroom/press-releases/det-city-briefing-2026), [August 2026 Tourism Performance Report](https://www.dubaidet.gov.ae/en/research-and-insights/tourism-performance-report-august-2026), [September 2026 hotel briefing](https://www.dubaidet.gov.ae/en/newsroom/press-releases/dubai-tourism-sector-september-2026), and [2025 annual results](https://dmo.dof.gov.ae/en/news-and-publications/latest-press-releases/dubai-s-tourism-industry-achieves-third-successive-record-breaking-year).

The cutaway uses the public [Armani Deluxe Room listing](https://armanihotels.com/en/hotels/armani-hotel-dubai/rooms-and-suites/armani-deluxe-room) for its 45 m² area, king bed, separate shower and bathtub, workstation, and city view. The layout is illustrative. Occupancy and room nights cover Dubai hotels as a whole. The terminal illustrates the visitor journey while the corresponding data count international overnight visitors to Dubai. Globe routes use representative points for regions and the public-domain [Natural Earth land dataset](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).

The original [Dubai Demand Monitor](https://dubai-demand-monitor-arpit.craftyquail128.chatgpt.site/) is a separate Site.
