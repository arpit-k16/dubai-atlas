import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { disposeModel, latLon, makeCity, makeGlobe, makeRoom, makeTerminal, marketCoordinates } from './models.js';
import { makeAirportExterior, makeBurjExterior } from './landmarks.js';
import { placePin } from './pinLayout.js';

const presets = {
  city: { factory: makeCity, camera: [3, 48, 13], portraitCamera: [-27, 45, 26], target: [0, 0, 0], width: 44, portraitWidth: 26, height: 28 },
  tower: { factory: makeBurjExterior, camera: [9, 11.8, 18], portraitCamera: [8.5, 10.2, 17], target: [-0.35, 5.9, 0], width: 23, portraitWidth: 11.7, height: 16.8 },
  airport: { factory: makeAirportExterior, camera: [6, 38, 24], portraitCamera: [-13, 34, 20], target: [-2.1, 0.55, 0], width: 36, portraitWidth: 24, height: 24.5 },
  visitors: { factory: makeTerminal, camera: [11, 11, 15], portraitCamera: [14, 14, 8], target: [0, 0.45, -0.65], width: 16.5, portraitWidth: 14, height: 9.7 },
  hotel: { factory: makeRoom, camera: [8.6, 8.0, 13], portraitCamera: [10, 11, 10], target: [0, 0.75, -0.1], width: 12.7, portraitWidth: 11.5, height: 8.0 },
  markets: { factory: makeGlobe, camera: [9, 6, -12], target: [0, 0, 0], width: 8.7, portraitWidth: 7.25, height: 7.65 },
};

export function connectAtlas(frame, pins, onStatus) {
  const renderer = new T.WebGLRenderer({ alpha:true,antialias:true,powerPreference:'high-performance' });
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  frame.prepend(canvas);
  const snapshot=document.createElement('canvas');
  snapshot.className='scene-dissolve';
  snapshot.setAttribute('aria-hidden','true');
  snapshot.hidden=true;
  frame.append(snapshot);

  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-14,14,10,-10,0.1,125);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;
  controls.dampingFactor=0.12;
  controls.enablePan=false;
  controls.minZoom=0.73;
  controls.maxZoom=2.65;
  controls.minPolarAngle=0.22;
  controls.maxPolarAngle=Math.PI*0.485;

  scene.add(new T.HemisphereLight('#e2f3ff','#819581',1.72));
  const sun=new T.DirectionalLight('#fff1cf',2.85);
  sun.position.set(-13,24,15);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-21,right:21,top:20,bottom:-20,near:0.5,far:63});
  sun.shadow.normalBias=0.04;
  sun.shadow.bias=-0.0002;
  scene.add(sun,sun.target);
  const fill=new T.DirectionalLight('#a6d9ee',0.58);
  fill.position.set(12,11,-13);
  scene.add(fill);

  const models=new Map();
  const point=new T.Vector3();
  const worldPoint=new T.Vector3();
  const turn=new T.Quaternion();
  const overlayRoot=frame.closest('#root');
  let selection='';
  let view='city';
  let requestedView='city';
  let model;
  let disposed=false;
  let contextLost=false;
  let paused=false;
  let drawerOpen=false;
  let mapFlat=false;
  let lastTime=performance.now();
  let time=0;
  let cameraMove;
  let request=0;
  let animation;
  let needsFrame=true;
  let dissolve;

  function moveCamera(to, target, zoom, duration=480) {
    if(paused) {
      camera.position.copy(to);
      controls.target.copy(target);
      camera.zoom=zoom;
      camera.updateProjectionMatrix();
      controls.update();
      needsFrame=true;
      return;
    }
    const from=camera.position.clone();
    const orbit=view==='markets' ? new T.Quaternion().setFromUnitVectors(from.clone().normalize(),to.clone().normalize()) : null;
    cameraMove={from,to,orbit,fromTarget:controls.target.clone(),target,fromZoom:camera.zoom,zoom,start:performance.now(),duration};
  }

  function frameCamera(width,height) {
    const aspect=width/height;
    const preset=presets[view];
    const footprint=aspect<0.85?preset.portraitWidth:preset.width;
    const vertical=Math.max(preset.height,footprint/aspect);
    const horizontal=vertical*aspect;
    const sideShift=drawerOpen&&view!=='city'&&width>760?Math.min(125,width*0.11)*horizontal/width:0;
    const mobileShift=drawerOpen?0.13:width<=500&&view==='tower'?-0.012:0.045;
    const upperShift=vertical*(width<=760?mobileShift:view==='city'?0.018:0);
    camera.left=-horizontal/2+sideShift;
    camera.right=horizontal/2+sideShift;
    camera.top=vertical/2-upperShift;
    camera.bottom=-vertical/2-upperShift;
    camera.updateProjectionMatrix();
    needsFrame=true;
  }

  function resize() {
    const {clientWidth:width,clientHeight:height}=frame;
    if(!width||!height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65,Math.sqrt(2_800_000/(width*height))));
    renderer.setSize(width,height,false);
    frameCamera(width,height);
  }

  function marketView(name) {
    const region=marketCoordinates[name];
    if(!region) return null;
    const [lat,lon]=region;
    return latLon(T.MathUtils.clamp(lat+8,-65,65),lon+10,15.7);
  }

  function defaultCamera() {
    const preset=presets[view];
    const portrait=frame.clientWidth/frame.clientHeight<0.85;
    if(view==='city'&&mapFlat) return [0,42,0.75];
    return (portrait&&preset.portraitCamera)||preset.camera;
  }

  function configureControls() {
    const map=view==='city';
    const overhead=map&&mapFlat;
    controls.enablePan=map;
    controls.enableRotate=!overhead;
    controls.maxTargetRadius=map?15:Infinity;
    controls.mouseButtons.LEFT=overhead?T.MOUSE.PAN:T.MOUSE.ROTATE;
    controls.touches.ONE=overhead?T.TOUCH.PAN:T.TOUCH.ROTATE;
    controls.minPolarAngle=map?0.01:0.19;
    controls.maxPolarAngle=map?0.86:view==='markets'?Math.PI*0.87:Math.PI*0.485;
  }

  function reset(keepSelection=true) {
    const preset=presets[view];
    cameraMove=undefined;
    camera.position.fromArray(defaultCamera());
    const market=keepSelection&&view==='markets' ? marketView(selection) : null;
    if(market) camera.position.copy(market);
    controls.target.fromArray(preset.target);
    camera.zoom=1;
    camera.updateProjectionMatrix();
    controls.update();
    needsFrame=true;
  }

  function focus(next) {
    selection=next;
    needsFrame=true;
    const aim=view==='markets' ? marketView(next) : null;
    if(aim) {
      moveCamera(aim,new T.Vector3(),Math.max(camera.zoom,1.18),650);
    } else if(view==='hotel' && model?.anchors[next]) {
      const area=new T.Vector3().fromArray(model.anchors[next]);
      const destination=new T.Vector3().fromArray(presets.hotel.target).lerp(area,0.46);
      const aim=camera.position.clone().sub(controls.target).add(destination);
      moveCamera(aim,destination,Math.max(1.15,camera.zoom));
    }
  }

  function projectPins() {
    const {clientWidth:width,clientHeight:height}=frame;
    const viewport={width,height};
    const origin=frame.getBoundingClientRect();
    const obstacles=Array.from(overlayRoot.querySelectorAll('[data-pin-obstacle]'),(overlay)=>overlay.getBoundingClientRect())
      .filter((rect)=>rect.width>0&&rect.height>0)
      .map((rect)=>({left:rect.left-origin.left,right:rect.right-origin.left,top:rect.top-origin.top,bottom:rect.bottom-origin.top}));
    const buttons=Array.from(pins.querySelectorAll('[data-anchor]'));
    const priority=(pin)=>pin.classList.contains('pin-selected')?2:pin.classList.contains('pin-compact')||pin.classList.contains('map-place')?0:1;
    buttons.sort((a,b)=>priority(b)-priority(a));
    const placed=[];
    for(const pin of buttons) {
      const anchor=model?.anchors[pin.dataset.anchor];
      const size={width:pin.offsetWidth,height:pin.offsetHeight};
      if(!anchor||!size.width||!size.height) { pin.dataset.visible='false'; continue; }
      worldPoint.fromArray(anchor);
      model.world.localToWorld(worldPoint);
      const front = view!=='markets' || worldPoint.dot(camera.position)>0.35;
      point.copy(worldPoint).project(camera);
      const screen={x:(point.x+1)*0.5*width,y:(1-point.y)*0.5*height};
      const compact=pin.classList.contains('pin-compact')||pin.classList.contains('map-place');
      const placement=front && placePin(screen,size,viewport,obstacles,placed,compact);
      pin.dataset.visible=String(Boolean(placement));
      if(!placement) continue;

      placed.push(placement.box);
      pin.style.translate=`${placement.box.left}px ${placement.box.top}px`;
      if(compact) continue;
      pin.style.setProperty('--anchor-x',`${placement.anchorX}px`);
      pin.style.setProperty('--anchor-y',`${placement.anchorY}px`);
      pin.style.setProperty('--stem-length',`${placement.stemLength}px`);
      pin.style.setProperty('--stem-angle',`${placement.stemAngle}rad`);
    }
  }

  function blendFromCurrentFrame() {
    if(typeof snapshot.animate!=='function'||!frame.clientWidth||!frame.clientHeight) return false;
    const pixelScale=Math.min(1,1440/canvas.width);
    snapshot.width=Math.max(1,Math.round(canvas.width*pixelScale));
    snapshot.height=Math.max(1,Math.round(canvas.height*pixelScale));
    const context=snapshot.getContext('2d');
    if(!context) return false;
    renderer.render(scene,camera);
    context.drawImage(canvas,0,0,snapshot.width,snapshot.height);
    dissolve?.cancel();
    snapshot.hidden=false;
    dissolve=snapshot.animate([
      { opacity:1,transform:'scale(1)' },
      { opacity:0,transform:'scale(1.035)' },
    ],{duration:660,easing:'cubic-bezier(.25,.6,.25,1)'});
    dissolve.onfinish=()=>{snapshot.hidden=true;};
    return true;
  }

  async function show(next,selected,animate=true) {
    const ticket=++request;
    requestedView=next;
    selection=selected;
    cameraMove=undefined;
    if(contextLost) return;
    if(!model) onStatus('loading');
    try {
      if(!models.has(next)) {
        const pending=Promise.resolve().then(()=>presets[next].factory());
        models.set(next,pending);
        pending.catch(()=>models.delete(next));
      }
      const loaded=await models.get(next);
      if(disposed||ticket!==request) return;
      const departing=animate&&!paused&&model&&view!==next;
      if(departing&&model.anchors[next]) {
        const destination=new T.Vector3().fromArray(model.anchors[next]);
        const aim=camera.position.clone().sub(controls.target).add(destination);
        const duration=view==='city'?730:560;
        moveCamera(aim,destination,Math.max(view==='city'?2.28:1.66,camera.zoom),duration);
        await new Promise((resolve)=>setTimeout(resolve,duration));
        if(disposed||ticket!==request) return;
      }
      const blending=departing&&!paused&&blendFromCurrentFrame();
      if(model) scene.remove(model.world);
      view=next;
      model=loaded;
      scene.add(loaded.world);
      loaded.world.traverse((object)=> {
        if(!object.isMesh || object.isInstancedMesh || next==='markets' || object.material.transparent) return;
        object.receiveShadow=true;
        object.castShadow=object.castShadow||(object.scale.y>0.22&&object.position.y>0.16);
      });
      configureControls();
      reset();
      resize();
      renderer.shadowMap.needsUpdate=true;
      if(blending) {
        camera.zoom=0.87;
        moveCamera(camera.position.clone(),controls.target.clone(),1,690);
      }
      onStatus('ready');
    } catch {
      if(!disposed&&ticket===request) onStatus('unavailable');
    }
  }

  function tick(now) {
    animation=requestAnimationFrame(tick);
    const step=Math.min((now-lastTime) / 1000,0.05);
    lastTime=now;
    if(!paused) time+=step;
    const moving=Boolean(cameraMove);
    if(cameraMove) {
      const progress=T.MathUtils.clamp((now-cameraMove.start)/cameraMove.duration,0,1);
      const ease=progress*progress*(3-2*progress);
      if(cameraMove.orbit) {
        turn.identity().slerp(cameraMove.orbit,ease);
        camera.position.copy(cameraMove.from).applyQuaternion(turn)
          .setLength(T.MathUtils.lerp(cameraMove.from.length(),cameraMove.to.length(),ease));
      } else camera.position.lerpVectors(cameraMove.from,cameraMove.to,ease);
      controls.target.lerpVectors(cameraMove.fromTarget,cameraMove.target,ease);
      camera.zoom=T.MathUtils.lerp(cameraMove.fromZoom,cameraMove.zoom,ease);
      camera.updateProjectionMatrix();
      if(progress===1) cameraMove=undefined;
    }
    const cameraChanged=controls.update();
    if(paused&&!needsFrame&&!cameraChanged) return;
    model?.update?.(time,selection);
    renderer.render(scene,camera);
    if(needsFrame||moving||cameraChanged) projectPins();
    needsFrame=false;
  }

  function zoom(delta) {
    camera.zoom=T.MathUtils.clamp(camera.zoom*delta,controls.minZoom,controls.maxZoom);
    camera.updateProjectionMatrix();
    controls.update();
    needsFrame=true;
  }

  const onLost=(event)=>{
    event.preventDefault();
    contextLost=true;
    request++;
    cancelAnimationFrame(animation);
    dissolve?.cancel();
    snapshot.hidden=true;
    if(model) scene.remove(model.world);
    model=undefined;
    projectPins();
    onStatus('unavailable');
  };
  const onRestored=()=>{
    contextLost=false;
    lastTime=performance.now();
    animation=requestAnimationFrame(tick);
    show(requestedView,selection,false);
  };
  const endMove=()=>{cameraMove=undefined;};
  const markFrame=()=>{needsFrame=true;};
  canvas.addEventListener('webglcontextlost',onLost);
  canvas.addEventListener('webglcontextrestored',onRestored);
  controls.addEventListener('start',endMove);
  controls.addEventListener('change',markFrame);
  const observer=new ResizeObserver(resize);
  observer.observe(frame);
  resize();
  reset();
  animation=requestAnimationFrame(tick);

  return {
    show,focus,reset,zoom,
    setMapFlat(value){
      mapFlat=value;
      if(view!=='city') return;
      configureControls();
      frameCamera(frame.clientWidth,frame.clientHeight);
      moveCamera(new T.Vector3().fromArray(defaultCamera()),new T.Vector3(),1,620);
    },
    refreshPins(){ needsFrame=true; },
    setDrawerOpen(value){ drawerOpen=value; if(frame.clientWidth&&frame.clientHeight) frameCamera(frame.clientWidth,frame.clientHeight); },
    setPaused(value){
      paused=value;
      if(!value) return;
      cameraMove=undefined;
      dissolve?.cancel();
      snapshot.hidden=true;
    },
    dispose(){
      disposed=true;
      cancelAnimationFrame(animation);
      dissolve?.cancel();
      observer.disconnect();
      controls.removeEventListener('start',endMove);
      controls.removeEventListener('change',markFrame);
      controls.dispose();
      canvas.removeEventListener('webglcontextlost',onLost);
      canvas.removeEventListener('webglcontextrestored',onRestored);
      models.forEach((loaded)=>loaded.then(({world})=>disposeModel(world)).catch(()=>{}));
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      snapshot.remove();
    },
  };
}
