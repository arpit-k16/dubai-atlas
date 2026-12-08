# Dubai Demand Monitor

A React analytics dashboard for Dubai’s tourism and hospitality sector. It compares published visitor totals at matching calendar cutoffs and shows how hotel occupancy and source markets changed. The default view uses the November 2026 release, with overnight arrivals through October and supporting hotel and market data through August.

## Run locally

Use Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev
```

`npm run build` creates the static website in `dist/`. `npm run preview` serves that build locally. The dashboard reads a bundled snapshot and runs without API credentials.

## Explore the dashboard

- Switch among January–October 2026, January–August 2026, and full-year 2025.
- Drag the Three.js chart to rotate it or select 2D for a flat view. Use the month buttons below the chart for keyboard access to each reported comparison.
- Expand source markets to see all nine regions. Export the active snapshot as CSV with a source URL for every row.

## Data and calculations

The data in `src/data.js` was transcribed from official Dubai releases. Every value is linked to its report in the dashboard or the exported CSV.

- International overnight visitors are compared at matching year-to-date checkpoints. Year-over-year change is `(current / previous − 1) × 100` using the rounded published figures. Monthly arrivals are taken directly from the sources.
- Hotel occupancy comparisons are given in percentage points. The 2026 occupancy values are monthly and occupied room nights cover January–August. The historical view uses full-year hotel figures.
- Market shares are the rounded percentages published by DET. The visitor measure and the hotel occupancy measure cover populations defined separately in the DET reports.

Primary sources include the [November 2026 City Briefing](https://www.dubaidet.gov.ae/en/newsroom/press-releases/det-city-briefing-2026), [August 2026 Tourism Performance Report](https://www.dubaidet.gov.ae/en/research-and-insights/tourism-performance-report-august-2026), [September 2026 hotel briefing](https://www.dubaidet.gov.ae/en/newsroom/press-releases/dubai-tourism-sector-september-2026), and [2025 annual results](https://dmo.dof.gov.ae/en/news-and-publications/latest-press-releases/dubai-s-tourism-industry-achieves-third-successive-record-breaking-year).

The decorative skyline was made with built-in ImageGen and is stored at `public/dubai-skyline.webp`.
