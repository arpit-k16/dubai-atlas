const det = 'https://www.dubaidet.gov.ae/en';
const report = (month) => `${det}/research-and-insights/tourism-performance-report-${month}`;

export const sources = {
  city: ['DET City Briefing', '24 Nov 2026', `${det}/newsroom/press-releases/det-city-briefing-2026`],
  august: ['DET tourism report · August 2026', '9 Sep 2026', report('august-2026')],
  atm: ['DET tourism and hotel performance briefing', '14 Sep 2026', `${det}/newsroom/press-releases/dubai-tourism-sector-september-2026`],
  jan26: ['DET tourism report · January 2026', '9 Feb 2026', report('january-2026')],
  jan25: ['DET tourism report · January 2025', '21 Feb 2025', report('january-2025')],
  aug25: ['DET tourism report · August 2025', '11 Sep 2025', report('august-2025')],
  oct25: ['DET tourism report · October 2025', '17 Nov 2025', report('october-2025')],
  annual: ['DET tourism report · Full-year 2025', '7 Jan 2026', report('december-2025')],
  hotels: ['Dubai Public Debt Management Office · 2025 annual results', '9 Feb 2026', 'https://dmo.dof.gov.ae/en/news-and-publications/latest-press-releases/dubai-s-tourism-industry-achieves-third-successive-record-breaking-year'],
};

const recentCheckpoints = [
  { month: 'Jan', current: 2_000_000, previous: 1_940_000, sources: ['jan26', 'jan26'] },
  { month: 'Aug', current: 6_970_000, previous: 12_540_000, sources: ['august', 'aug25'] },
  { month: 'Oct', current: 9_680_000, previous: 15_700_000, sources: ['city', 'oct25'] },
];

const regions = ['Western Europe', 'South Asia', 'GCC', 'CIS & Eastern Europe', 'MENA', 'Northeast & Southeast Asia', 'Americas', 'Africa', 'Australasia'];
const marketShares = (shares, source) => regions.map((name, index) => ({ name, value: shares[index], source }))
  .sort((a, b) => b.value - a.value);

const markets2026 = marketShares([20, 17, 16, 14, 10, 9, 7, 5, 2], 'august');
const markets2025 = marketShares([21, 15, 15, 15, 11, 9, 7, 5, 2], 'annual');
const recentOccupancy = [
  { label: 'March 2026', value: 36, source: 'atm' },
  { label: 'August 2026', value: 66, source: 'atm' },
];

export const periods = {
  'oct-2026': {
    label: 'Jan–Oct 2026', years: [2026, 2025], checkpoints: recentCheckpoints,
    monthly: { label: 'October 2026', value: 1_150_000, source: 'city' },
    marketPeriod: 'Jan–Aug 2026', markets: markets2026,
    occupancy: recentOccupancy,
    roomNights: { label: 'Jan–Aug 2026', value: 21_610_000, source: 'atm' },
    insightTitle: 'Demand improved, but the gap remained',
    insight: 'October reached 1.15M overnight visitors, the highest monthly total since February. Jan–Oct arrivals were still 38.3% below the same period in 2025. Hotels can use both signals when planning staffing and room inventory.',
  },
  'aug-2026': {
    label: 'Jan–Aug 2026', years: [2026, 2025], checkpoints: recentCheckpoints.slice(0, 2),
    monthly: { label: 'August 2026', value: 869_000, source: 'atm', approximate: true },
    marketPeriod: 'Jan–Aug 2026', markets: markets2026,
    occupancy: recentOccupancy,
    roomNights: { label: 'Jan–Aug 2026', value: 21_610_000, source: 'atm' },
    insightTitle: 'Hotel occupancy rose 30 percentage points',
    insight: 'Occupancy climbed from 36% in March to 66% in August. Western Europe, South Asia and the GCC accounted for 53% of arrivals through August, giving travel marketers three sizeable source regions to track.',
  },
  'fy-2025': {
    label: 'Full-year 2025', years: [2025, 2024],
    checkpoints: [
      { month: 'Jan', current: 1_940_000, previous: 1_770_000, sources: ['jan25', 'jan25'] },
      { month: 'Aug', current: 12_540_000, previous: 11_930_000, sources: ['aug25', 'aug25'] },
      { month: 'Oct', current: 15_700_000, previous: 14_960_000, sources: ['oct25', 'oct25'] },
      { month: 'Dec', current: 19_590_000, previous: 18_720_000, sources: ['annual', 'annual'] },
    ],
    monthly: { label: 'December 2025', value: 2_040_000, source: 'hotels' },
    marketPeriod: 'Jan–Dec 2025', markets: markets2025,
    occupancy: [
      { label: 'Full-year 2024', value: 78.2, source: 'hotels' },
      { label: 'Full-year 2025', value: 80.7, source: 'hotels' },
    ],
    roomNights: { label: 'Jan–Dec 2025', value: 44_850_000, source: 'hotels' },
    insightTitle: 'A record year for arrivals and room demand',
    insight: 'Dubai ended 2025 with 19.59M overnight visitors and 80.7% average hotel occupancy. December alone drew 2.04M visitors, a useful peak-season benchmark for hotel operators.',
  },
};

export function compactVisitors(value) {
  return value >= 1_000_000 ? `${(value / 1_000_000).toFixed(2)}M` : `${Math.round(value / 1_000)}K`;
}

export function signed(value, decimals = 1) {
  const sign = value < 0 ? '−' : '+';
  return `${sign}${Math.abs(value).toFixed(decimals).replace(/\.0$/, '')}`;
}

export function yearChange(current, previous) {
  return (current / previous - 1) * 100;
}

export function exportRows(period) {
  const [year, previous] = period.years;
  const rows = period.checkpoints.flatMap((row) => ['current', 'previous'].map((key, index) => [
    'Cumulative international overnight visitors', `${row.month === 'Jan' ? 'Jan' : `Jan–${row.month}`} ${index ? previous : year}`, '', row[key], 'visitors', 'Published rounded total', row.sources[index],
  ]));
  rows.push(['Monthly international overnight visitors', period.monthly.label, '', period.monthly.value, 'visitors', period.monthly.approximate ? 'Published approximate count' : 'Published rounded total', period.monthly.source]);
  period.occupancy.forEach((row) => rows.push(['Hotel occupancy', row.label, '', row.value, 'percent', '', row.source]));
  rows.push(['Occupied room nights', period.roomNights.label, '', period.roomNights.value, 'room nights', 'Published rounded total', period.roomNights.source]);
  period.markets.forEach((row) => rows.push(['Visitor source market share', period.marketPeriod, row.name, row.value, 'percent', 'Rounded to whole percent', row.source]));
  return rows.map((row) => {
    const [name, , url] = sources[row.at(-1)];
    return [...row.slice(0, -1), name, url];
  });
}

export function downloadCsv(period, periodKey) {
  const header = ['metric', 'period', 'region', 'value', 'unit', 'note', 'publisher_report', 'source_url'];
  const csv = [header, ...exportRows(period)].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `dubai-demand-${periodKey}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
