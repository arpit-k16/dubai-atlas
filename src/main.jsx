import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Bath, BedDouble, Building2, ChevronDown, Compass, Download, ExternalLink, Globe2, MapPin, Minus, Move, Pause, Plane, Play, Plus, RotateCcw, ScanLine } from 'lucide-react';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import { compactVisitors, downloadCsv, periods, signed, sources, yearChange } from './data.js';
import './atlas.css';

const roomSource = 'https://armanihotels.com/en/hotels/armani-hotel-dubai/rooms-and-suites/armani-deluxe-room';
const sections = {
  city: { label: 'City overview', icon: Compass, area: 'Dubai, United Arab Emirates' },
  visitors: { label: 'Visitor demand', icon: Plane, area: 'Arrivals terminal' },
  hotel: { label: 'Hotel performance', icon: Building2, area: 'Burj Khalifa · Armani Hotel Dubai' },
  markets: { label: 'Source markets', icon: Globe2, area: 'International visitor origins' },
};

const features = {
  bed: { icon: BedDouble, label: 'King bed', title: 'Bedroom', description: 'The official Deluxe Room listing specifies one king bed and a total room area of 45 m².' },
  bath: { icon: Bath, label: 'Bath & shower', title: 'Bathroom', description: 'Armani lists a separate shower and bathtub. Both are visible in this cutaway.' },
  window: { icon: ScanLine, label: 'City view', title: 'Window & workspace', description: 'The room listing includes a city view and a workstation. Select this marker to locate both in the model.' },
};

function Stage({ view, focus, pinItems, paused, onPause }) {
  const frame = useRef(null);
  const pins = useRef(null);
  const engine = useRef(null);
  const previous = useRef(view);
  const latest = useRef({ view, focus, paused });
  latest.current = { view, focus, paused };
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let canceled=false;
    import('./atlasRenderer.js').then(({connectAtlas})=> {
      if(canceled) return;
      engine.current=connectAtlas(frame.current,pins.current,setStatus);
      const state=latest.current;
      previous.current=state.view;
      engine.current.setPaused(state.paused);
      engine.current.show(state.view,state.focus);
    }).catch(()=> { if(!canceled) setStatus('unavailable'); });
    return ()=> { canceled=true; engine.current?.dispose(); engine.current=null; };
  },[]);

  useEffect(()=> {
    if(!engine.current) return;
    if(previous.current!==view) {
      previous.current=view;
      engine.current.show(view,focus);
    } else engine.current.focus(focus);
  },[view,focus]);
  useEffect(()=>engine.current?.setPaused(paused),[paused]);

  return <section className={`stage stage-${view}`} aria-label={`${sections[view].area} 3D scene`}>
    <div className="stage-canvas" ref={frame} />
    <div className="stage-top">
      <div className="stage-location"><MapPin size={14} /> {sections[view].area}</div>
      <span className="stage-type"><span /> {view==='hotel'?'Room cutaway':'3D scene'}</span>
    </div>
    <div className="pins" ref={pins}>
      {pinItems.map(({ id, icon:Icon, label, value, onClick, selected, compact, color })=>
        <button key={`${view}-${id}`} type="button" data-anchor={id} className={`scene-pin ${compact?'pin-compact':''} ${selected?'pin-selected':''} ${color??''}`}
          onClick={onClick} aria-label={value?`${label}, ${value}`:label} aria-pressed={view==='city'?undefined:selected} title={label}>
          <span className="pin-symbol"><Icon size={compact?11:15} /></span>
          <span className="pin-copy"><small>{label}</small>{value&&<strong>{value}</strong>}</span>
          {view==='city'&&<ArrowUpRight size={13} className="pin-arrow" />}
        </button>)}
    </div>
    {status!=='ready'&&<div className="scene-state" role="status">{status==='loading'?'Loading 3D scene…':'3D is unavailable in this browser. Explore the same data in the detail panel.'}</div>}
    <div className="stage-bottom">
      <span className="model-note">{view==='hotel'?'Illustrative room layout':view==='markets'?'Schematic routes · share by region':'Illustrative city model'}</span>
      <div className="camera-tools" role="group" aria-label="3D camera controls">
        <button type="button" title="Zoom out" aria-label="Zoom out" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1/1.19)}><Minus size={18} /></button>
        <button type="button" title="Zoom in" aria-label="Zoom in" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1.19)}><Plus size={18} /></button>
        <button type="button" title="Reset camera" aria-label="Reset camera" disabled={status!=='ready'} onClick={()=>engine.current?.reset()}><RotateCcw size={15} /></button>
        <button type="button" title={paused?'Play scene motion':'Pause scene motion'} aria-label={paused?'Play scene motion':'Pause scene motion'} disabled={status!=='ready'} onClick={onPause}>{paused?<Play size={15} />:<Pause size={15} />}</button>
      </div>
    </div>
    {status==='ready'&&<span className="drag-hint"><Move size={13} /> Drag to orbit</span>}
  </section>;
}

function OverviewPanel({ period, periodKey, go }) {
  const latest=period.checkpoints.at(-1);
  const change=yearChange(latest.current,latest.previous);
  const occupancy=period.occupancy.at(-1);
  const leader=period.markets[0];
  const entries=[
    ['visitors','Visitor demand',`${compactVisitors(latest.current)} overnight visitors`,period.label],
    ['hotel','Hotel performance',`${occupancy.value}% hotel occupancy`,occupancy.label],
    ['markets','Source markets',`${leader.name} · ${leader.value}%`,period.marketPeriod],
  ];
  return <div className="panel-content">
    <p className="section-kicker">Dubai demand monitor</p>
    <h2>Market snapshot</h2>
    <div className="overview-number">{compactVisitors(latest.current)}</div>
    <p className="subline">International overnight visitors · {period.label}</p>
    <span className={`delta ${change<0?'negative':'positive'}`}>{change<0?<ArrowDownRight size={13} />:<ArrowUpRight size={13} />}{signed(change)}% year over year</span>
    <div className="panel-rule" />
    <h3 className="case-title">{periodKey==='oct-2026'?'October recovery in context':period.insightTitle}</h3>
    <p className="overview-insight">{period.insight}</p>
    <div className="explore-list">{entries.map(([id,label,value,dates])=> {
      const Icon=sections[id].icon;
      return <button key={id} type="button" onClick={()=>go(id)}><span className={`explore-icon ${id}`}><Icon size={17} /></span><span><strong>{label}</strong><small>{value}</small><span className="sr-only">{dates}</span></span><ArrowUpRight size={15} /></button>;
    })}</div>
  </div>;
}

function VisitorPanel({ period, selected, onSelect, metric, setMetric }) {
  const row=period.checkpoints[selected];
  const change=yearChange(row.current,row.previous);
  return <div className="panel-content">
    <p className="section-kicker">Emirate-wide visitor data</p>
    <h2>Visitor demand</h2>
    <p className="subline">International overnight visitors to Dubai</p>
    <div className="segment" role="group" aria-label="Visitor metric">
      <button type="button" aria-pressed={metric==='cumulative'} onClick={()=>setMetric('cumulative')}>Year to date</button>
      <button type="button" aria-pressed={metric==='month'} onClick={()=>setMetric('month')}>Monthly</button>
    </div>
    {metric==='cumulative'?<>
      <div className="overview-number">{compactVisitors(row.current)}</div>
      <div className="checkpoint-row" role="group" aria-label="Reporting checkpoint">{period.checkpoints.map((item,index)=><button key={item.month} type="button" aria-pressed={selected===index} onClick={()=>onSelect(index)}>{item.month}</button>)}</div>
      <div className="horizontal-bars">
        {[row.current,row.previous].map((value,index)=><div key={index} className="bar-row"><span>{period.years[index]}</span><i><b style={{width:`${value/20_000_000*100}%`,background:index?'#91a7ae':'#85dbc2'}} /></i><strong>{compactVisitors(value)}</strong></div>)}
      </div>
      <span className={`delta ${change<0?'negative':'positive'}`}>{signed(change)}% versus the same period</span>
    </>:<>
      <div className="overview-number">{period.monthly.approximate?'≈':''}{compactVisitors(period.monthly.value)}</div>
      <p className="subline">{period.monthly.label} arrivals</p>
      <div className="panel-rule" /><p className="overview-insight">{period.insight}</p>
    </>}
    <div className="data-link"><a href={sources[metric==='month'?period.monthly.source:row.sources[0]][2]} target="_blank" rel="noreferrer">View official Dubai report <ExternalLink size={13} /></a></div>
    <p className="context-note">The terminal illustrates the arrival journey. These totals cover the emirate.</p>
  </div>;
}

function HotelPanel({ period, feature, onFeature, metric, setMetric }) {
  const detail=features[feature];
  return <div className="panel-content">
    <p className="section-kicker">Burj Khalifa · 3D room</p>
    <h2>Armani Deluxe Room</h2>
    <p className="subline">Armani Hotel Dubai</p>
    <div className="room-facts"><span><strong>45 m²</strong><small>Room area</small></span><span><strong>1 king</strong><small>Bed type</small></span></div>
    <div className="room-features" role="group" aria-label="Room details">{Object.entries(features).map(([id,{icon:Icon,label}])=><button key={id} type="button" aria-pressed={feature===id} onClick={()=>onFeature(id)}><Icon size={14} />{label}</button>)}</div>
    <div className="room-story" aria-live="polite"><strong>{detail.title}</strong><p>{detail.description}</p><a href={roomSource} target="_blank" rel="noreferrer">Official room listing <ExternalLink size={12} /></a></div>
    <div className="panel-rule" />
    <h3 className="case-title">Dubai-wide hotel activity</h3>
    <div className="segment" role="group" aria-label="Hotel metric"><button type="button" aria-pressed={metric==='occupancy'} onClick={()=>setMetric('occupancy')}>Occupancy</button><button type="button" aria-pressed={metric==='nights'} onClick={()=>setMetric('nights')}>Room nights</button></div>
    {metric==='occupancy'?<div className="horizontal-bars occupancy">{period.occupancy.map((item,index)=><div className="bar-row" key={item.label}><span>{item.label}</span><i><b style={{width:`${item.value}%`,background:index?'#83dec5':'#a5a58c'}} /></i><strong>{item.value}%</strong></div>)}</div>:
    <p className="room-night"><strong>{compactVisitors(period.roomNights.value)}</strong> occupied room nights · {period.roomNights.label}</p>}
    <p className="context-note">Hotel activity covers all reporting hotels in Dubai.</p>
  </div>;
}

function MarketPanel({ period, selected, onSelect }) {
  const item=period.markets.find(({name})=>name===selected);
  return <div className="panel-content">
    <p className="section-kicker">{period.marketPeriod}</p>
    <h2>Source markets</h2>
    <div className="overview-number">{item.value}%</div>
    <p className="subline">{item.name} · share of overnight visitors</p>
    <div className="market-list" role="group" aria-label="Visitor origin regions">
      {period.markets.map(({name,value})=><button type="button" key={name} aria-pressed={name===selected} onClick={()=>onSelect(name)}><span>{name}</span><i><b style={{width:`${value*4}%`}} /></i><strong>{value}%</strong></button>)}
    </div>
    <div className="data-link"><a href={sources[item.source][2]} target="_blank" rel="noreferrer">View official source-market report <ExternalLink size={13} /></a></div>
    <p className="context-note">Arcs connect representative points to Dubai. Shares refer to regions.</p>
  </div>;
}

function Sources({ period }) {
  const ids = new Set([period.monthly.source,period.markets[0].source,...period.occupancy.map((row)=>row.source),period.roomNights.source,...period.checkpoints.flatMap((row)=>row.sources)]);
  return <section id="sources" className="sources" aria-labelledby="sources-title">
    <div><p className="section-kicker">Methodology</p><h2 id="sources-title">Where the numbers come from</h2><p>Visitor comparisons use matching cutoffs and published rounded values. Hotel and market figures carry their own reporting periods. Armani’s public room specifications describe the room, and the city model provides geographic context.</p></div>
    <div className="source-links">{[...ids].map((id)=>{const [name,date,url]=sources[id];return <a key={id} href={url} target="_blank" rel="noreferrer"><span>{name}<small>{date}</small></span><ExternalLink size={14} /></a>;})}<a href={roomSource} target="_blank" rel="noreferrer"><span>Armani Deluxe Room<small>Armani Hotel Dubai</small></span><ExternalLink size={14} /></a><a href="https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/" target="_blank" rel="noreferrer"><span>Natural Earth<small>Public-domain globe coastline</small></span><ExternalLink size={14} /></a></div>
  </section>;
}

function App() {
  const [periodKey,setPeriodKey]=useState('oct-2026');
  const period=periods[periodKey];
  const [view,setView]=useState('city');
  const [paused,setPaused]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [selectedCheckpoint,setSelectedCheckpoint]=useState(period.checkpoints.length-1);
  const [visitorMetric,setVisitorMetric]=useState('cumulative');
  const [hotelMetric,setHotelMetric]=useState('occupancy');
  const [roomFeature,setRoomFeature]=useState('bed');
  const [market,setMarket]=useState('Western Europe');
  const [exportStatus,setExportStatus]=useState('');
  const latest=period.checkpoints.at(-1);
  const hotel=period.occupancy.at(-1);
  const visitor=period.checkpoints[selectedCheckpoint];
  const activeFocus={city:'',visitors:visitorMetric,hotel:roomFeature,markets:market}[view];

  function onPeriodChange(key) {
    setPeriodKey(key);
    setSelectedCheckpoint(periods[key].checkpoints.length-1);
    setExportStatus('');
  }

  function go(destination,metric) {
    if(destination==='visitors') setVisitorMetric(metric??'cumulative');
    if(destination==='hotel') setHotelMetric(metric??'occupancy');
    setView(destination);
  }

  const pins = {
    city: [
      {id:'hotel',icon:Building2,label:'Burj Khalifa room',value:`${hotel.value}% city occupancy`,color:'gold-pin',onClick:()=>go('hotel')},
      {id:'visitors',icon:Plane,label:'Visitor demand',value:compactVisitors(latest.current),onClick:()=>go('visitors')},
      {id:'markets',icon:Globe2,label:'Source markets',value:`${period.markets[0].value}% · ${period.markets[0].name}`,onClick:()=>go('markets')},
    ],
    visitors: [
      {id:'cumulative',icon:Plane,label:'Year-to-date visitors',value:compactVisitors(visitor.current),selected:visitorMetric==='cumulative',onClick:()=>setVisitorMetric('cumulative')},
      {id:'month',icon:Plane,label:period.monthly.label,value:compactVisitors(period.monthly.value),selected:visitorMetric==='month',onClick:()=>setVisitorMetric('month')},
    ],
    hotel: Object.entries(features).map(([id,{icon,label}])=>({id,icon,label,selected:roomFeature===id,onClick:()=>setRoomFeature(id)})),
    markets: period.markets.map(({name,value})=>({id:name,icon:MapPin,label:name,value:`${value}%`,selected:market===name,compact:market!==name,onClick:()=>setMarket(name)})),
  };

  const kpis=[
    [Plane,'Overnight visitors',compactVisitors(latest.current),period.label,'visitors','cumulative'],
    [MapPin,'Monthly arrivals',`${period.monthly.approximate?'≈':''}${compactVisitors(period.monthly.value)}`,period.monthly.label,'visitors','month'],
    [Building2,'Hotel occupancy',`${hotel.value}%`,hotel.label,'hotel','occupancy'],
    [BedDouble,'Occupied room nights',compactVisitors(period.roomNights.value),period.roomNights.label,'hotel','nights'],
  ];

  return <>
    <a className="skip-link" href="#atlas">Skip to dashboard</a>
    <header className="masthead">
      <div className="site-shell mast-inner">
        <a href="#atlas" onClick={()=>go('city')} className="brand" aria-label="Dubai Atlas overview"><span className="brand-icon"><Compass size={23} strokeWidth={1.7} /></span><span><strong>Dubai Atlas</strong><small>Tourism intelligence</small></span></a>
        <div className="header-tools">
          <a className="sources-nav" href="#sources">Data sources</a>
          <label className="period-control"><span className="sr-only">Reporting period</span><select value={periodKey} onChange={(event)=>onPeriodChange(event.target.value)}>{Object.entries(periods).map(([key,item])=><option value={key} key={key}>{item.label}</option>)}</select><ChevronDown size={15} /></label>
          <button type="button" className="export-button" onClick={()=>{downloadCsv(period,periodKey);setExportStatus(`CSV exported for ${period.label}`);}}><Download size={16} /> <span>Export CSV</span></button>
        </div>
      </div>
    </header>
    <span className="sr-only" role="status">{exportStatus}</span>
    <main className="site-shell" id="atlas">
      <div className="intro">
        <div><p className="section-kicker">Dubai tourism & hospitality</p><h1>Dubai in motion<span>.</span></h1><p className="intro-copy">Explore visitor trends, source markets, and a hotel room inside Burj Khalifa.</p></div>
        <span className="snapshot"><span /> Official data snapshot · Nov 2026</span>
      </div>
      <nav className="scene-tabs" id="destinations" aria-label="3D destinations">
        {Object.entries(sections).map(([id,{label,icon:Icon}])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>go(id)}><Icon size={16} />{label}</button>)}
      </nav>
      <div className="atlas-layout">
        <Stage view={view} focus={activeFocus} pinItems={pins[view]} paused={paused} onPause={()=>setPaused(!paused)} />
        <aside className="information-panel" aria-label="Analytics details">
          {view!=='city'&&<button type="button" className="back-button" onClick={()=>go('city')}><ArrowLeft size={15} /> City overview</button>}
          {view==='city'&&<OverviewPanel period={period} periodKey={periodKey} go={go} />}
          {view==='visitors'&&<VisitorPanel period={period} selected={selectedCheckpoint} onSelect={setSelectedCheckpoint} metric={visitorMetric} setMetric={setVisitorMetric} />}
          {view==='hotel'&&<HotelPanel period={period} feature={roomFeature} onFeature={setRoomFeature} metric={hotelMetric} setMetric={setHotelMetric} />}
          {view==='markets'&&<MarketPanel period={period} selected={market} onSelect={setMarket} />}
        </aside>
      </div>
      <section className="kpi-grid" aria-label="Explore key indicators">{kpis.map(([Icon,label,value,note,destination,metric])=><button type="button" key={label} onClick={()=>{go(destination,metric);document.getElementById('destinations').scrollIntoView({block:'start'});}}><span className="kpi-label"><Icon size={16} /> {label} <ArrowUpRight size={14} className="kpi-arrow" /></span><strong>{value}</strong><small>{note}</small></button>)}</section>
      <Sources period={period} />
      <footer><span>Dubai Atlas · Independent portfolio project</span><a href="https://dubai-demand-monitor-arpit.craftyquail128.chatgpt.site/">Original dashboard</a></footer>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
