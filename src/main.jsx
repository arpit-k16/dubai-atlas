import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BedDouble, Building2, CalendarDays, ChartColumnIncreasing, ChevronDown, Database, Download, Globe2, LayoutGrid, Lightbulb, MapPin, PlaneLanding, TrendingUp, UsersRound } from 'lucide-react';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import VisitorChart from './VisitorChart.jsx';
import { compactVisitors, downloadCsv, periods, signed, sources, yearChange } from './data.js';
import './styles.css';

const sections = [
  ['overview', 'Overview', LayoutGrid],
  ['visitor-demand', 'Visitor demand', ChartColumnIncreasing],
  ['source-markets', 'Source markets', Globe2],
  ['hospitality', 'Hospitality', Building2],
  ['data-sources', 'Data sources', Database],
];

function Navigation() {
  const currentAnchor = () => window.location.hash.slice(1) || 'overview';
  const [active, setActive] = useState(currentAnchor);

  useEffect(() => {
    const onHashChange = () => setActive(currentAnchor());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return <aside className="sidebar">
    <a className="brand" href="#overview">
      <span className="brand-symbol"><ChartColumnIncreasing size={21} strokeWidth={2.7} /></span>
      <span><strong>DXB Insight</strong><small>Tourism analytics</small></span>
    </a>
    <div className="navigation">
      <p className="nav-label">Dashboard</p>
      <nav aria-label="Dashboard sections">
        {sections.map(([id, label, Icon]) => <a href={`#${id}`} key={id} aria-current={active === id ? 'location' : undefined}>
          <Icon size={18} strokeWidth={1.7} /><span>{label}</span>
        </a>)}
      </nav>
    </div>
    <a href="#data-sources" className="sidebar-source">
      <span className="source-indicator" aria-hidden="true" />
      <span><strong>Official Dubai data</strong><small>Sources and methodology</small></span>
    </a>
  </aside>;
}

function Header({ periodKey, onPeriodChange, onExport }) {
  return <header className="topbar">
    <p>Dubai Demand Monitor</p>
    <div className="header-actions">
      <label className="period-select">
        <CalendarDays size={17} aria-hidden="true" />
        <span className="sr-only">Reporting period</span>
        <select value={periodKey} onChange={(event) => onPeriodChange(event.target.value)}>
          {Object.entries(periods).map(([key, period]) => <option value={key} key={key}>{period.label}</option>)}
        </select>
        <ChevronDown size={15} className="chevron" aria-hidden="true" />
      </label>
      <button className="export-button" type="button" onClick={onExport}><Download size={17} aria-hidden="true" /> Export CSV</button>
    </div>
  </header>;
}

function Hero() {
  return <section className="hero" aria-labelledby="dashboard-title">
    <div className="hero-copy">
      <p className="hero-eyebrow"><MapPin size={15} /> Dubai, United Arab Emirates</p>
      <h1 id="dashboard-title">Dubai tourism <em>outlook</em></h1>
      <p className="hero-description">Visitor demand, hotel performance and the markets driving travel to Dubai.</p>
    </div>
    <p className="hero-caption"><span /> DET data · November 2026 snapshot</p>
  </section>;
}

function Metrics({ period }) {
  const checkpoint = period.checkpoints.at(-1);
  const change = yearChange(checkpoint.current, checkpoint.previous);
  const occupancy = period.occupancy.at(-1);
  const occupancyDiff = occupancy.value - period.occupancy[0].value;
  const cards = [
    { icon: UsersRound, color: 'mint', label: 'Overnight visitors', value: compactVisitors(checkpoint.current), note: period.label, delta: `${signed(change)}% YoY`, negative: change < 0 },
    { icon: PlaneLanding, color: 'violet', label: 'Monthly arrivals', value: `${period.monthly.approximate ? '≈' : ''}${compactVisitors(period.monthly.value)}`, note: period.monthly.label },
    { icon: Building2, color: 'blue', label: 'Hotel occupancy', value: `${occupancy.value}%`, note: occupancy.label, delta: `${signed(occupancyDiff)} pp` },
    { icon: BedDouble, color: 'amber', label: 'Occupied room nights', value: compactVisitors(period.roomNights.value), note: period.roomNights.label },
  ];

  return <section className="market-section" aria-labelledby="market-title">
    <div className="section-heading"><h2 id="market-title">Market overview</h2><span>{period.label}</span></div>
    <div className="metric-grid">
      {cards.map(({ icon: Icon, color, label, value, note, delta, negative }) => <article className="metric" key={label}>
        <div className="metric-top"><span className={`tile-icon ${color}`}><Icon size={18} strokeWidth={1.8} /></span><h3>{label}</h3></div>
        <p className="metric-value">{value}</p>
        <div className="metric-foot"><span>{note}</span>{delta && <span className={`metric-delta ${negative ? 'negative-text down' : 'positive-text up'}`}>{delta}</span>}</div>
      </article>)}
    </div>
  </section>;
}

function SourceMarkets({ period }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? period.markets : period.markets.slice(0, 5);
  const topThree = period.markets.slice(0, 3).reduce((total, item) => total + item.value, 0);

  return <section className="panel market-panel" id="source-markets" aria-labelledby="source-market-title">
    <div className="panel-heading">
      <div><h3 id="source-market-title">Source markets</h3><p>Share of international overnight visitors</p></div>
      <span className="panel-icon"><Globe2 size={20} strokeWidth={1.6} /></span>
    </div>
    <p className="market-period"><CalendarDays size={14} /> {period.marketPeriod}</p>
    <ul className="region-list" id="market-share-list">
      {visible.map((item, index) => <li key={item.name}>
        <div><span>{item.name}</span><strong>{item.value}%</strong></div>
        <div className="region-track" aria-hidden="true"><span style={{ width: `${item.value / 25 * 100}%`, '--market-opacity': Math.max(0.46, 1 - 0.11 * index) }} /></div>
      </li>)}
    </ul>
    <div className="region-footer">
      <span>Top 3 markets <strong>{topThree}%</strong></span>
      <button type="button" aria-expanded={expanded} aria-controls="market-share-list" onClick={() => setExpanded(!expanded)}>{expanded ? 'Show fewer' : 'All 9 markets'} <ChevronDown size={15} /></button>
    </div>
  </section>;
}

function Hospitality({ period }) {
  return <section className="panel hospitality-panel" id="hospitality" aria-labelledby="hotel-title">
    <div className="panel-heading">
      <div><h3 id="hotel-title">Hotel occupancy</h3><p>Share of available hotel rooms occupied</p></div>
      <span className="panel-icon"><Building2 size={20} strokeWidth={1.6} /></span>
    </div>
    <div className="occupancy-rows">
      {period.occupancy.map((point) => <div className="occupancy-row" key={point.label}>
        <span>{point.label}</span><div aria-hidden="true"><i style={{ width: `${point.value}%` }} /></div><strong>{point.value}%</strong>
      </div>)}
    </div>
  </section>;
}

function Sources({ period }) {
  const reportIds = new Set([
    period.monthly.source, period.markets[0].source, ...period.occupancy.map((row) => row.source), period.roomNights.source,
    ...period.checkpoints.flatMap((checkpoint) => checkpoint.sources),
  ]);

  return <section id="data-sources" className="panel sources-panel" aria-labelledby="sources-title">
    <div className="panel-heading"><div><h3 id="sources-title">Data sources & methodology</h3><p>Official government releases for {period.label}</p></div>
      <span className="panel-icon"><Database size={19} strokeWidth={1.6} /></span>
    </div>
    <div className="source-grid">
      {[...reportIds].map((id) => {
        const [name, date, url] = sources[id];
        return <a key={id} href={url} target="_blank" rel="noreferrer"><span>{name}</span>{date && <small>{date}</small>}</a>;
      })}
    </div>
    <ul className="methodology">
      <li>Visitor comparisons use matching calendar cutoffs. Each checkpoint shows a published cumulative total.</li>
      <li>Year-over-year change uses the published rounded counts. Occupancy changes are in percentage points (pp).</li>
      <li>Visitor share, hotel figures, and visitor totals each display their published reporting period. Market shares are rounded.</li>
    </ul>
  </section>;
}

function App() {
  const [periodKey, setPeriodKey] = useState('oct-2026');
  const [mode, setMode] = useState('3D');
  const [webgl, setWebgl] = useState(true);
  const [status, setStatus] = useState('');
  const period = periods[periodKey];
  const [selected, setSelected] = useState(period.checkpoints.length - 1);
  const disableWebgl = useCallback(() => setWebgl(false), []);

  function changePeriod(key) {
    setPeriodKey(key);
    setSelected(periods[key].checkpoints.length - 1);
    setStatus('');
  }

  function exportData() {
    downloadCsv(period, periodKey);
    setStatus(`CSV exported for ${period.label}`);
  }

  return <>
    <a href="#overview" className="skip-link">Skip to dashboard</a>
    <Navigation />
    <div className="workspace">
      <Header periodKey={periodKey} onPeriodChange={changePeriod} onExport={exportData} />
      <span className="sr-only" role="status">{status}</span>
      <main className="main-content" id="overview">
        <Hero />
        <Metrics period={period} />
        <div className="analysis-grid">
          <VisitorChart period={period} mode={mode} setMode={setMode} selected={selected} setSelected={setSelected} webgl={webgl} disableWebgl={disableWebgl} />
          <SourceMarkets period={period} />
          <Hospitality period={period} />
          <section className="panel insight-panel" aria-labelledby="insight-title">
            <div className="panel-heading"><div className="insight-label"><Lightbulb size={17} /> <h3 id="insight-title">Market insight</h3></div><TrendingUp size={20} strokeWidth={1.6} /></div>
            <p className="insight-title">{period.insightTitle}</p><p className="insight-copy">{period.insight}</p>
          </section>
        </div>
        <Sources period={period} />
        <footer className="footer"><span>DXB Insight · Independent portfolio project</span><span>Dubai, United Arab Emirates</span></footer>
      </main>
    </div>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
