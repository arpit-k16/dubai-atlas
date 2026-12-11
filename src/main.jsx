import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Bath, BedDouble, Building2, ChartNoAxesColumn, ChevronDown, Compass, Database, Download, ExternalLink, FileDown, Globe2, Layers, MapPin, Maximize, Minimize, Minus, Move, Pause, Plane, Play, Plus, RotateCcw, ScanLine, X } from 'lucide-react';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import { compactVisitors, downloadCsv, periods, signed, sources, yearChange } from './data.js';
import { mapPlaces, photographs, satelliteSource } from './dubaiMap.js';
import './atlas.css';

const roomSource = 'https://armanihotels.com/en/hotels/armani-hotel-dubai/rooms-and-suites/armani-deluxe-room';
const footprintSource = 'https://www.openstreetmap.org/copyright';
const reportFilename = 'dubai-tourism-performance-brief.pdf';
const sections = {
  city: { label: 'Map', icon: Compass, title: 'Dubai from above', area: 'Dubai, United Arab Emirates' },
  airport: { label: 'Arrivals', icon: Plane, title: 'DXB Airport', area: 'Dubai International Airport · Terminal district' },
  visitors: { title: 'Arrivals terminal', area: 'DXB · Illustrative terminal cutaway' },
  tower: { label: 'Hotel', icon: Building2, title: 'Burj Khalifa', area: 'Downtown Dubai · 828 m' },
  hotel: { title: 'Armani Deluxe Room', area: 'Burj Khalifa · Illustrative room cutaway' },
  markets: { label: 'Markets', icon: Globe2, title: 'Source markets', area: 'International visitor origins · Schematic routes' },
};
const sceneFragments={city:'',airport:'#dxb',visitors:'#arrivals',tower:'#burj-khalifa',hotel:'#hotel',markets:'#markets'};
const readScene=()=>Object.keys(sceneFragments).find((scene)=>sceneFragments[scene]===window.location.hash)??'city';
const tabs=[['city'],['airport','visitors'],['tower','hotel'],['markets']];
const routes={
  airport:{back:'city',backLabel:'Dubai map',next:'visitors',nextLabel:'Enter arrivals terminal'},
  visitors:{back:'airport',backLabel:'Airport exterior'},
  tower:{back:'city',backLabel:'Dubai map',next:'hotel',nextLabel:'Enter hotel room'},
  hotel:{back:'tower',backLabel:'Tower exterior'},
  markets:{back:'city',backLabel:'Dubai map'},
};

const features = {
  bed: { icon: BedDouble, label: 'King bed', title: 'Bedroom', description: 'The official Deluxe Room listing specifies one king bed and a total room area of 45 m².' },
  bath: { icon: Bath, label: 'Bath & shower', title: 'Bathroom', description: 'Armani lists a separate shower and bathtub. Both are visible in this cutaway.' },
  window: { icon: ScanLine, label: 'City view', title: 'Window & workspace', description: 'The room listing includes a city view and a workstation. Select this marker to locate both in the model.' },
};

function ReportDownload() {
  return <a className="report-download" href={`${import.meta.env.BASE_URL}reports/${reportFilename}`} download={reportFilename} data-pin-obstacle>
    <FileDown size={17} aria-hidden="true" />
    <span>Download report <small>PDF</small></span>
  </a>;
}

function Stage({ view, focus, focusRevision, pinItems, paused, onPause, detailsOpen, onToggleDetails, onNavigate, toggleRef }) {
  const frame = useRef(null);
  const pins = useRef(null);
  const engine = useRef(null);
  const previous = useRef(view);
  const latest = useRef({ view, focus, paused, detailsOpen });
  latest.current = { view, focus, paused, detailsOpen };
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [mapFlat, setMapFlat] = useState(false);
  const route=routes[view];
  const exterior=view==='tower'||view==='airport';
  const flatRef=useRef(mapFlat);
  flatRef.current=mapFlat;

  useEffect(() => {
    let canceled=false;
    import('./atlasRenderer.js').then(({connectAtlas})=> {
      if(canceled) return;
      engine.current=connectAtlas(frame.current,pins.current,setStatus);
      const state=latest.current;
      previous.current=state.view;
      engine.current.setPaused(state.paused);
      engine.current.setDrawerOpen(state.detailsOpen);
      if(flatRef.current) engine.current.setMapFlat(true);
      engine.current.show(state.view,state.focus);
    }).catch(()=> { if(!canceled) setStatus('unavailable'); });
    return ()=> { canceled=true; engine.current?.dispose(); engine.current=null; };
  },[attempt]);

  useEffect(()=> {
    if(!engine.current) return;
    if(previous.current!==view) {
      previous.current=view;
      engine.current.show(view,focus);
    } else engine.current.focus(focus);
  },[view,focus,focusRevision]);
  useEffect(()=>engine.current?.setPaused(paused),[paused]);
  useEffect(()=>engine.current?.setDrawerOpen(detailsOpen),[detailsOpen]);
  useEffect(()=>engine.current?.refreshPins(),[pinItems]);

  function retry() {
    setStatus('loading');
    setAttempt((count)=>count+1);
  }

  function toggleMapView() {
    engine.current?.setMapFlat(!mapFlat);
    setMapFlat(!mapFlat);
  }

  return <section className={`stage stage-${view}`} aria-label={`${sections[view].area} 3D scene`}>
    <div className="stage-canvas" ref={frame} />
    <div className="stage-top">
      <h1 data-pin-obstacle>{sections[view].title}<span>.</span></h1>
      <p className="stage-location" data-pin-obstacle><MapPin size={13} /> {sections[view].area}</p>
      {view==='city'&&<ReportDownload />}
      {route&&<nav className="stage-route" aria-label="Scene levels">
        <button type="button" data-pin-obstacle onClick={()=>onNavigate(route.back,undefined,false)}><ArrowLeft size={14} />{route.backLabel}</button>
        {route.next&&<button type="button" className="route-next" data-pin-obstacle onClick={()=>onNavigate(route.next,undefined,detailsOpen)}>{route.nextLabel}<ArrowUpRight size={15} /></button>}
      </nav>}
      {(view==='city'||exterior)&&<div className="stage-credits">
        <a className="imagery-credit" href={satelliteSource.url} target="_blank" rel="noreferrer" data-pin-obstacle>Copernicus Sentinel-2{view==='city'&&` · ${satelliteSource.date}`} <ExternalLink size={11} /></a>
        <a className="imagery-credit" href={footprintSource} target="_blank" rel="noreferrer" data-pin-obstacle>© OpenStreetMap contributors <ExternalLink size={11} /></a>
      </div>}
    </div>
    <div className="pins" ref={pins}>
      {pinItems.map(({ id, icon:Icon, label, value, onClick, selected, compact, color })=>
        <button key={`${view}-${id}`} type="button" data-anchor={id} className={`scene-pin ${compact?'pin-compact':''} ${selected?'pin-selected':''} ${color??''}`}
          onClick={onClick} aria-label={value?`${label}, ${value}`:label} aria-pressed={selected} title={label}>
          <span className="pin-symbol"><Icon size={compact?11:15} /></span>
          <span className="pin-copy"><small>{label}</small>{value&&<strong>{value}</strong>}</span>
          {(view==='city'||exterior)&&<ArrowUpRight size={13} className="pin-arrow" />}
        </button>)}
      {view==='city'&&mapPlaces.map(({id,name})=><span key={id} className="scene-pin map-place" data-anchor={id}><span />{name}</span>)}
    </div>
    {status!=='ready'&&<div className="scene-state"><p role="status">{status==='loading'?'Loading 3D scene…':'The 3D scene couldn’t load. The data is available in Analytics.'}</p>{status==='unavailable'&&<button type="button" onClick={retry}><RotateCcw size={15} /> Retry 3D</button>}</div>}
    <div className="stage-bottom" data-pin-obstacle>
      {status==='ready'&&<span className="drag-hint"><Move size={13} /> {view==='city'&&mapFlat?'Drag to pan':'Drag to orbit'}</span>}
      <div className="camera-tools" role="group" aria-label="3D camera controls">
        {view==='city'&&<button type="button" title={mapFlat?'Tilt the map':'Show north-up map'} aria-label="North-up map" aria-pressed={mapFlat} disabled={status!=='ready'} onClick={toggleMapView}><Layers size={16} /></button>}
        <button type="button" title="Zoom out" aria-label="Zoom out" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1/1.19)}><Minus size={18} /></button>
        <button type="button" title="Zoom in" aria-label="Zoom in" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1.19)}><Plus size={18} /></button>
        <button type="button" title="Reset camera" aria-label="Reset camera" disabled={status!=='ready'} onClick={()=>engine.current?.reset()}><RotateCcw size={15} /></button>
        <button type="button" title={paused?'Play scene motion':'Pause scene motion'} aria-label={paused?'Play scene motion':'Pause scene motion'} disabled={status!=='ready'} onClick={onPause}>{paused?<Play size={15} />:<Pause size={15} />}</button>
      </div>
      <button type="button" className="analytics-toggle" ref={toggleRef} aria-expanded={detailsOpen} aria-controls="analytics-panel" onClick={onToggleDetails}><ChartNoAxesColumn size={16} /><span>Analytics</span></button>
    </div>
  </section>;
}

function LocationPhoto({ place }) {
  const photo=photographs[place];
  return <figure className="location-photo">
    <img src={`${import.meta.env.BASE_URL}${photo.asset}`} alt={photo.alt} loading="lazy" decoding="async" />
    <figcaption><strong>{photo.title}</strong><span><a href={photo.url} target="_blank" rel="noreferrer">{photo.credit}</a>{photo.license&&<> · <a href={photo.license} target="_blank" rel="noreferrer">License</a></>}</span></figcaption>
  </figure>;
}

function OverviewPanel({ period, periodKey, go }) {
  const latest=period.checkpoints.at(-1);
  const change=yearChange(latest.current,latest.previous);
  const occupancy=period.occupancy.at(-1);
  const leader=period.markets[0];
  const entries=[
    ['airport','Visitor demand',`${compactVisitors(latest.current)} overnight visitors`,period.label],
    ['tower','Hotel performance',`${occupancy.value}% hotel occupancy`,occupancy.label],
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
      return <button key={id} type="button" onClick={()=>go(id,undefined,id==='markets')}><span className={`explore-icon ${id}`}><Icon size={17} /></span><span><strong>{label}</strong><small>{value}</small><span className="sr-only">{dates}</span></span><ArrowUpRight size={15} /></button>;
    })}</div>
  </div>;
}

function LandmarkPanel({ view, go }) {
  const tower=view==='tower';
  const {next,nextLabel}=routes[view];
  const Icon=sections[view].icon;
  return <div className="panel-content">
    <h2>{sections[view].title}</h2>
    <p className="subline">{tower?'The exterior uses mapped outlines and heights for the tower’s stepped wings and 828 m spire.':'Six mapped terminal and concourse footprints sit over satellite imagery of Dubai International Airport.'}</p>
    <div className="explore-list"><button type="button" onClick={()=>go(next)}><span className={`explore-icon ${view}`}><Icon size={17} /></span><strong>{nextLabel}</strong><ArrowUpRight size={15} /></button></div>
    <LocationPhoto place={tower?'hotel':'visitors'} />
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
    <LocationPhoto place="visitors" />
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
    <LocationPhoto place="hotel" />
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
  const geographySources=[
    ['Armani Deluxe Room','Armani Hotel Dubai',roomSource],
    ['OpenStreetMap','Tower and airport building geometry · Open Database License',footprintSource],
    ['Dubai satellite imagery','Contains modified Copernicus Sentinel data, 2026',satelliteSource.url],
    ['Natural Earth','Public-domain globe coastline','https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/'],
    [photographs.hotel.title,`${photographs.hotel.credit} · resized`,photographs.hotel.url],
  ];
  return <dialog id="sources" className="sources" ref={dialogRef} aria-labelledby="sources-title" onClick={(event)=>{if(event.target===event.currentTarget) dialogRef.current.close();}}>
    <div className="sources-inner">
    <div className="sources-heading"><div><p className="section-kicker">Methodology</p><h2 id="sources-title">Where the numbers come from</h2></div><button className="icon-button" type="button" aria-label="Close data sources" onClick={()=>dialogRef.current.close()}><X size={19} /></button></div>
    <p className="sources-copy">Visitor comparisons use matching cutoffs and published rounded values. Hotel and market figures carry their own reporting periods. Armani’s public room specifications describe the room, and the city model provides geographic context.</p>
    <p className="sources-report"><ReportDownload /></p>
    <div className="source-links">{[...[...ids].map((id)=>sources[id]),...geographySources].map(([name,credit,url])=><a key={url} href={url} target="_blank" rel="noreferrer"><span>{name}<small>{credit}</small></span><ExternalLink size={14} /></a>)}</div>
    <a className="original-link" href="https://dubai-demand-monitor-arpit.craftyquail128.chatgpt.site/" target="_blank" rel="noreferrer">Original dashboard <ExternalLink size={13} /></a>
    </div>
  </dialog>;
}

function App() {
  const [periodKey,setPeriodKey]=useState('oct-2026');
  const period=periods[periodKey];
  const [view,setView]=useState(readScene);
  const [detailsOpen,setDetailsOpen]=useState(false);
  const [fullscreen,setFullscreen]=useState(false);
  const sourceDialog=useRef(null);
  const analyticsDrawer=useRef(null);
  const analyticsToggle=useRef(null);
  const [paused,setPaused]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [selectedCheckpoint,setSelectedCheckpoint]=useState(period.checkpoints.length-1);
  const [visitorMetric,setVisitorMetric]=useState('cumulative');
  const [hotelMetric,setHotelMetric]=useState('occupancy');
  const [roomFeature,setRoomFeature]=useState('bed');
  const [market,setMarket]=useState('Western Europe');
  const [focusRevision,setFocusRevision]=useState(0);
  const [notice,setNotice]=useState(null);
  const latest=period.checkpoints.at(-1);
  const hotel=period.occupancy.at(-1);
  const visitor=period.checkpoints[selectedCheckpoint];
  const activeFocus={visitors:visitorMetric,hotel:roomFeature,markets:market}[view]??'';

  useEffect(()=> {
    const onFullscreenChange=()=>setFullscreen(Boolean(document.fullscreenElement));
    const onEscape=(event)=> { if(event.key==='Escape'&&!sourceDialog.current?.open) closeAnalytics(); };
    const onLocationChange=()=>{
      setView(readScene());
      closeAnalytics();
    };
    document.addEventListener('fullscreenchange',onFullscreenChange);
    document.addEventListener('keydown',onEscape);
    window.addEventListener('popstate',onLocationChange);
    window.addEventListener('hashchange',onLocationChange);
    return ()=> {
      document.removeEventListener('fullscreenchange',onFullscreenChange);
      document.removeEventListener('keydown',onEscape);
      window.removeEventListener('popstate',onLocationChange);
      window.removeEventListener('hashchange',onLocationChange);
    };
  },[]);

  useEffect(()=> {
    if(!notice) return;
    const timer=window.setTimeout(()=>setNotice(null),4500);
    return ()=>window.clearTimeout(timer);
  },[notice]);

  function closeAnalytics() {
    if(analyticsDrawer.current?.contains(document.activeElement)) analyticsToggle.current?.focus({preventScroll:true});
    setDetailsOpen(false);
  }

  async function toggleFullscreen() {
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setNotice({text:'Browser fullscreen is unavailable. The scene fills the page.'});
    }
  }

  function onPeriodChange(key) {
    setPeriodKey(key);
    setSelectedCheckpoint(periods[key].checkpoints.length-1);
    setNotice(null);
  }

  function go(destination,metric,showDetails=true) {
    if(metric&&(destination==='airport'||destination==='visitors')) setVisitorMetric(metric);
    if(metric&&(destination==='tower'||destination==='hotel')) setHotelMetric(metric);
    if(destination!==view) {
      const url=new URL(window.location.href);
      url.hash=sceneFragments[destination];
      window.history.pushState(null,'',url);
      setView(destination);
    }
    if(showDetails) setDetailsOpen(true);
    else closeAnalytics();
  }

  function showDetail(setter,value) {
    setter(value);
    setFocusRevision((revision)=>revision+1);
    setDetailsOpen(true);
  }

  function exportData() {
    try {
      downloadCsv(period,periodKey);
      setNotice({text:`CSV export started · ${period.label}`});
    } catch {
      setNotice({text:'The CSV export couldn’t start.'});
    }
  }

  const pins = {
    city: [
      {id:'tower',icon:Building2,label:'Burj Khalifa',value:`${hotel.value}% city occupancy`,color:'gold-pin',onClick:()=>go('tower',undefined,false)},
      {id:'airport',icon:Plane,label:'DXB Airport',value:`${compactVisitors(latest.current)} city visitors`,onClick:()=>go('airport',undefined,false)},
    ],
    tower: [{id:'hotel',icon:Building2,label:'Armani Hotel',value:'Deluxe room',color:'gold-pin',onClick:()=>go('hotel',undefined,detailsOpen)}],
    airport: [{id:'visitors',icon:Plane,label:'DXB Terminal 3',value:'Arrivals cutaway',onClick:()=>go('visitors',undefined,detailsOpen)}],
    visitors: [
      {id:'cumulative',icon:Plane,label:'Year-to-date visitors',value:compactVisitors(visitor.current),selected:visitorMetric==='cumulative',onClick:()=>showDetail(setVisitorMetric,'cumulative')},
      {id:'month',icon:Plane,label:period.monthly.label,value:`${period.monthly.approximate?'≈':''}${compactVisitors(period.monthly.value)}`,selected:visitorMetric==='month',onClick:()=>showDetail(setVisitorMetric,'month')},
    ],
    hotel: Object.entries(features).map(([id,{icon,label}])=>({id,icon,label,selected:roomFeature===id,onClick:()=>showDetail(setRoomFeature,id)})),
    markets: period.markets.map(({name,value})=>({id:name,icon:MapPin,label:name,value:`${value}%`,selected:market===name,compact:market!==name,onClick:()=>showDetail(setMarket,name)})),
  };

  const kpis=[
    [Plane,'Overnight visitors',compactVisitors(latest.current),period.label,'airport','visitors','cumulative'],
    [MapPin,'Monthly arrivals',`${period.monthly.approximate?'≈':''}${compactVisitors(period.monthly.value)}`,period.monthly.label,'airport','visitors','month'],
    [Building2,'Hotel occupancy',`${hotel.value}%`,hotel.label,'tower','hotel','occupancy'],
    [BedDouble,'Occupied room nights',compactVisitors(period.roomNights.value),period.roomNights.label,'tower','hotel','nights'],
  ];

  return <>
    <a className="skip-link" href="#atlas" onClick={(event)=>{event.preventDefault();document.getElementById('atlas').focus({preventScroll:true});}}>Skip to 3D scene</a>
    <header className="masthead">
        <a href="./" onClick={(event)=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;event.preventDefault();go('city',undefined,false);}} className="brand" aria-label="Dubai Atlas overview" data-pin-obstacle>
          <img className="brand-icon" src={`${import.meta.env.BASE_URL}atlas-mark.svg`} width="42" height="42" alt="" />
          <strong>Dubai <span>Atlas</span></strong>
        </a>
        <nav className="scene-tabs" aria-label="3D destinations" data-pin-obstacle>
          {tabs.map(([id,child])=>{const {label,icon:Icon}=sections[id];return <button key={id} type="button" aria-pressed={view===id||view===child} onClick={()=>go(id,undefined,false)}><Icon size={16} />{label}</button>;})}
        </nav>
        <div className="header-tools" data-pin-obstacle>
          <button className="icon-button" type="button" title="Data sources" aria-label="Data sources" onClick={()=>sourceDialog.current?.showModal()}><Database size={17} /></button>
          <label className="period-control"><span className="sr-only">Reporting period</span><select value={periodKey} onChange={(event)=>onPeriodChange(event.target.value)}>{Object.entries(periods).map(([key,item])=><option value={key} key={key}>{item.label}</option>)}</select><ChevronDown size={15} /></label>
          <button type="button" className="icon-button export-button" aria-label="Export CSV" title="Export CSV" onClick={exportData}><Download size={17} /></button>
          {document.fullscreenEnabled&&<button className="icon-button" type="button" title={fullscreen?'Exit browser fullscreen':'Enter browser fullscreen'} aria-label={fullscreen?'Exit browser fullscreen':'Enter browser fullscreen'} onClick={toggleFullscreen}>{fullscreen?<Minimize size={17} />:<Maximize size={17} />}</button>}
        </div>
    </header>
    <span className="sr-only" role="status">{notice?.text}</span>
    {notice&&<div className="toast" aria-hidden="true" data-pin-obstacle>{notice.text}</div>}
    <main className="atlas-experience" id="atlas" tabIndex={-1}>
        <Stage view={view} focus={activeFocus} focusRevision={focusRevision} pinItems={pins[view]} paused={paused} onPause={()=>setPaused(!paused)} detailsOpen={detailsOpen} onToggleDetails={()=>setDetailsOpen(!detailsOpen)} onNavigate={go} toggleRef={analyticsToggle} />
        <aside id="analytics-panel" className="information-panel" ref={analyticsDrawer} aria-label="Analytics details" hidden={!detailsOpen} data-pin-obstacle>
          <div className="drawer-toolbar">
            <button type="button" className="icon-button drawer-close" aria-label="Close analytics" onClick={closeAnalytics}><X size={18} /></button>
          </div>
          {view==='city'&&<OverviewPanel period={period} periodKey={periodKey} go={go} />}
          {(view==='tower'||view==='airport')&&<LandmarkPanel view={view} go={go} />}
          {view==='visitors'&&<VisitorPanel period={period} selected={selectedCheckpoint} onSelect={setSelectedCheckpoint} metric={visitorMetric} setMetric={setVisitorMetric} />}
          {view==='hotel'&&<HotelPanel period={period} feature={roomFeature} onFeature={(feature)=>showDetail(setRoomFeature,feature)} metric={hotelMetric} setMetric={setHotelMetric} />}
          {view==='markets'&&<MarketPanel period={period} selected={market} onSelect={(region)=>showDetail(setMarket,region)} />}
        </aside>
      <section className="kpi-grid" aria-label="Explore key indicators" data-pin-obstacle>{kpis.map(([Icon,label,value,note,exterior,interior,metric])=><button type="button" key={label} onClick={()=>view===interior?go(interior,metric):go(exterior,metric,false)}><span className="kpi-label"><Icon size={14} /> {label}</span><strong>{value}</strong><small>{note}</small></button>)}</section>
      <Sources period={period} dialogRef={sourceDialog} />
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
