import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Bath, BedDouble, Building2, ChartNoAxesColumn, ChevronDown, Compass, Database, Download, ExternalLink, Globe2, MapPin, Maximize, Minimize, Minus, Move, Pause, Plane, Play, Plus, RotateCcw, ScanLine, X } from 'lucide-react';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import { compactVisitors, downloadCsv, periods, signed, sources, yearChange } from './data.js';
import './atlas.css';

const roomSource = 'https://armanihotels.com/en/hotels/armani-hotel-dubai/rooms-and-suites/armani-deluxe-room';
const sections = {
  city: { label: 'City', icon: Compass, title: 'Dubai in motion', area: 'Dubai, United Arab Emirates' },
  visitors: { label: 'Arrivals', icon: Plane, title: 'Arrivals terminal', area: 'International overnight visitors' },
  hotel: { label: 'Hotel', icon: Building2, title: 'Burj Khalifa', area: 'Armani Hotel Dubai · Illustrative room layout' },
  markets: { label: 'Markets', icon: Globe2, title: 'Source markets', area: 'International visitor origins · Schematic routes' },
};

const features = {
  bed: { icon: BedDouble, label: 'King bed', title: 'Bedroom', description: 'The official Deluxe Room listing specifies one king bed and a total room area of 45 m².' },
  bath: { icon: Bath, label: 'Bath & shower', title: 'Bathroom', description: 'Armani lists a separate shower and bathtub. Both are visible in this cutaway.' },
  window: { icon: ScanLine, label: 'City view', title: 'Window & workspace', description: 'The room listing includes a city view and a workstation. Select this marker to locate both in the model.' },
};

function Stage({ view, focus, pinItems, paused, onPause, detailsOpen, onToggleDetails }) {
  const frame = useRef(null);
  const pins = useRef(null);
  const engine = useRef(null);
  const previous = useRef(view);
  const latest = useRef({ view, focus, paused, detailsOpen });
  latest.current = { view, focus, paused, detailsOpen };
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let canceled=false;
    import('./atlasRenderer.js').then(({connectAtlas})=> {
      if(canceled) return;
      engine.current=connectAtlas(frame.current,pins.current,setStatus);
      const state=latest.current;
      previous.current=state.view;
      engine.current.setPaused(state.paused);
      engine.current.setDrawerOpen(state.detailsOpen);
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
  useEffect(()=>engine.current?.setDrawerOpen(detailsOpen),[detailsOpen]);

  return <section className={`stage stage-${view}`} aria-label={`${sections[view].area} 3D scene`}>
    <div className="stage-canvas" ref={frame} />
    <div className="stage-top">
      <h1>{sections[view].title}<span>.</span></h1>
      <p className="stage-location"><MapPin size={13} /> {sections[view].area}</p>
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
    {status!=='ready'&&<div className="scene-state" role="status">{status==='loading'?'Loading 3D scene…':'3D is unavailable in this browser. Open Analytics to explore the data.'}</div>}
    <div className="stage-bottom">
      {status==='ready'&&<span className="drag-hint"><Move size={13} /> Drag to orbit</span>}
      <div className="camera-tools" role="group" aria-label="3D camera controls">
        <button type="button" title="Zoom out" aria-label="Zoom out" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1/1.19)}><Minus size={18} /></button>
        <button type="button" title="Zoom in" aria-label="Zoom in" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1.19)}><Plus size={18} /></button>
        <button type="button" title="Reset camera" aria-label="Reset camera" disabled={status!=='ready'} onClick={()=>engine.current?.reset()}><RotateCcw size={15} /></button>
        <button type="button" title={paused?'Play scene motion':'Pause scene motion'} aria-label={paused?'Play scene motion':'Pause scene motion'} disabled={status!=='ready'} onClick={onPause}>{paused?<Play size={15} />:<Pause size={15} />}</button>
      </div>
      <button type="button" className="analytics-toggle" aria-expanded={detailsOpen} aria-controls="analytics-panel" onClick={onToggleDetails}><ChartNoAxesColumn size={16} /><span>Analytics</span></button>
    </div>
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

function Sources({ period, dialogRef }) {
  const ids = new Set([period.monthly.source,period.markets[0].source,...period.occupancy.map((row)=>row.source),period.roomNights.source,...period.checkpoints.flatMap((row)=>row.sources)]);
  return <dialog id="sources" className="sources" ref={dialogRef} aria-labelledby="sources-title" onClick={(event)=>{if(event.target===event.currentTarget) dialogRef.current.close();}}>
    <div className="sources-inner">
    <div className="sources-heading"><div><p className="section-kicker">Methodology</p><h2 id="sources-title">Where the numbers come from</h2></div><button className="icon-button" type="button" aria-label="Close data sources" onClick={()=>dialogRef.current.close()}><X size={19} /></button></div>
    <p className="sources-copy">Visitor comparisons use matching cutoffs and published rounded values. Hotel and market figures carry their own reporting periods. Armani’s public room specifications describe the room, and the city model provides geographic context.</p>
    <div className="source-links">{[...ids].map((id)=>{const [name,date,url]=sources[id];return <a key={id} href={url} target="_blank" rel="noreferrer"><span>{name}<small>{date}</small></span><ExternalLink size={14} /></a>;})}<a href={roomSource} target="_blank" rel="noreferrer"><span>Armani Deluxe Room<small>Armani Hotel Dubai</small></span><ExternalLink size={14} /></a><a href="https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/" target="_blank" rel="noreferrer"><span>Natural Earth<small>Public-domain globe coastline</small></span><ExternalLink size={14} /></a></div>
    <a className="original-link" href="https://dubai-demand-monitor-arpit.craftyquail128.chatgpt.site/" target="_blank" rel="noreferrer">Original dashboard <ExternalLink size={13} /></a>
    </div>
  </dialog>;
}

function App() {
  const [periodKey,setPeriodKey]=useState('oct-2026');
  const period=periods[periodKey];
  const [view,setView]=useState('city');
  const [detailsOpen,setDetailsOpen]=useState(false);
  const [fullscreen,setFullscreen]=useState(false);
  const sourceDialog=useRef(null);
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

  useEffect(()=> {
    const onFullscreenChange=()=>setFullscreen(Boolean(document.fullscreenElement));
    const onEscape=(event)=> { if(event.key==='Escape'&&!sourceDialog.current?.open) setDetailsOpen(false); };
    document.addEventListener('fullscreenchange',onFullscreenChange);
    document.addEventListener('keydown',onEscape);
    return ()=> {
      document.removeEventListener('fullscreenchange',onFullscreenChange);
      document.removeEventListener('keydown',onEscape);
    };
  },[]);

  async function toggleFullscreen() {
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setExportStatus('Browser fullscreen is unavailable. The scene fills the page.');
    }
  }

  function onPeriodChange(key) {
    setPeriodKey(key);
    setSelectedCheckpoint(periods[key].checkpoints.length-1);
    setExportStatus('');
  }

  function go(destination,metric,showDetails=true) {
    if(destination==='visitors') setVisitorMetric(metric??'cumulative');
    if(destination==='hotel') setHotelMetric(metric??'occupancy');
    setView(destination);
    setDetailsOpen(showDetails);
  }

  function showDetail(setter,value) {
    setter(value);
    setDetailsOpen(true);
  }

  const pins = {
    city: [
      {id:'hotel',icon:Building2,label:'Burj Khalifa room',value:`${hotel.value}% city occupancy`,color:'gold-pin',onClick:()=>go('hotel')},
      {id:'visitors',icon:Plane,label:'Visitor demand',value:compactVisitors(latest.current),onClick:()=>go('visitors')},
      {id:'markets',icon:Globe2,label:'Source markets',value:`${period.markets[0].value}% · ${period.markets[0].name}`,onClick:()=>go('markets')},
    ],
    visitors: [
      {id:'cumulative',icon:Plane,label:'Year-to-date visitors',value:compactVisitors(visitor.current),selected:visitorMetric==='cumulative',onClick:()=>showDetail(setVisitorMetric,'cumulative')},
      {id:'month',icon:Plane,label:period.monthly.label,value:`${period.monthly.approximate?'≈':''}${compactVisitors(period.monthly.value)}`,selected:visitorMetric==='month',onClick:()=>showDetail(setVisitorMetric,'month')},
    ],
    hotel: Object.entries(features).map(([id,{icon,label}])=>({id,icon,label,selected:roomFeature===id,onClick:()=>showDetail(setRoomFeature,id)})),
    markets: period.markets.map(({name,value})=>({id:name,icon:MapPin,label:name,value:`${value}%`,selected:market===name,compact:market!==name,onClick:()=>showDetail(setMarket,name)})),
  };

  const kpis=[
    [Plane,'Overnight visitors',compactVisitors(latest.current),period.label,'visitors','cumulative'],
    [MapPin,'Monthly arrivals',`${period.monthly.approximate?'≈':''}${compactVisitors(period.monthly.value)}`,period.monthly.label,'visitors','month'],
    [Building2,'Hotel occupancy',`${hotel.value}%`,hotel.label,'hotel','occupancy'],
    [BedDouble,'Occupied room nights',compactVisitors(period.roomNights.value),period.roomNights.label,'hotel','nights'],
  ];

  return <>
    <a className="skip-link" href="#atlas">Skip to 3D scene</a>
    <header className="masthead">
        <a href="#atlas" onClick={()=>go('city',undefined,false)} className="brand" aria-label="Dubai Atlas overview"><span className="brand-icon"><Compass size={22} strokeWidth={1.7} /></span><strong>Dubai Atlas</strong></a>
        <nav className="scene-tabs" aria-label="3D destinations">
          {Object.entries(sections).map(([id,{label,icon:Icon}])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>go(id,undefined,false)}><Icon size={16} />{label}</button>)}
        </nav>
        <div className="header-tools">
          <button className="icon-button" type="button" title="Data sources" aria-label="Data sources" onClick={()=>sourceDialog.current?.showModal()}><Database size={17} /></button>
          <label className="period-control"><span className="sr-only">Reporting period</span><select value={periodKey} onChange={(event)=>onPeriodChange(event.target.value)}>{Object.entries(periods).map(([key,item])=><option value={key} key={key}>{item.label}</option>)}</select><ChevronDown size={15} /></label>
          <button type="button" className="icon-button export-button" aria-label="Export CSV" title="Export CSV" onClick={()=>{downloadCsv(period,periodKey);setExportStatus(`CSV exported for ${period.label}`);}}><Download size={17} /></button>
          {document.fullscreenEnabled&&<button className="icon-button" type="button" title={fullscreen?'Exit browser fullscreen':'Enter browser fullscreen'} aria-label={fullscreen?'Exit browser fullscreen':'Enter browser fullscreen'} onClick={toggleFullscreen}>{fullscreen?<Minimize size={17} />:<Maximize size={17} />}</button>}
        </div>
    </header>
    <span className="sr-only" role="status">{exportStatus}</span>
    <main className="atlas-experience" id="atlas" tabIndex={-1}>
        <Stage view={view} focus={activeFocus} pinItems={pins[view]} paused={paused} onPause={()=>setPaused(!paused)} detailsOpen={detailsOpen} onToggleDetails={()=>setDetailsOpen(!detailsOpen)} />
        <aside id="analytics-panel" className="information-panel" aria-label="Analytics details" hidden={!detailsOpen}>
          <div className="drawer-toolbar">
            {view!=='city'&&<button type="button" className="back-button" onClick={()=>go('city',undefined,false)}><ArrowLeft size={15} /> City overview</button>}
            <button type="button" className="icon-button drawer-close" aria-label="Close analytics" onClick={()=>setDetailsOpen(false)}><X size={18} /></button>
          </div>
          {view==='city'&&<OverviewPanel period={period} periodKey={periodKey} go={go} />}
          {view==='visitors'&&<VisitorPanel period={period} selected={selectedCheckpoint} onSelect={setSelectedCheckpoint} metric={visitorMetric} setMetric={setVisitorMetric} />}
          {view==='hotel'&&<HotelPanel period={period} feature={roomFeature} onFeature={setRoomFeature} metric={hotelMetric} setMetric={setHotelMetric} />}
          {view==='markets'&&<MarketPanel period={period} selected={market} onSelect={setMarket} />}
        </aside>
      <section className="kpi-grid" aria-label="Explore key indicators">{kpis.map(([Icon,label,value,note,destination,metric])=><button type="button" key={label} onClick={()=>go(destination,metric)}><span className="kpi-label"><Icon size={14} /> {label}</span><strong>{value}</strong><small>{note}</small></button>)}</section>
      <Sources period={period} dialogRef={sourceDialog} />
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
