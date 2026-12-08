import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { disposeModel, latLon, makeCity, makeGlobe, makeRoom, makeTerminal, marketCoordinates } from './models.js';

const presets = {
  city: { factory: makeCity, camera: [24, 23, 29], portraitCamera: [30, 33, 12], target: [0, 1.75, -0.2], width: 34, portraitWidth: 29, height: 20 },
  visitors: { factory: makeTerminal, camera: [11, 11, 15], portraitCamera: [14, 14, 8], target: [0, 0.45, -0.65], width: 16.5, portraitWidth: 14, height: 9.7 },
  hotel: { factory: makeRoom, camera: [8.6, 8.0, 13], portraitCamera: [10, 11, 10], target: [0, 0.75, -0.1], width: 12.7, portraitWidth: 11.5, height: 8.0 },
  markets: { factory: makeGlobe, camera: [9, 6, -12], target: [0, 0, 0], width: 8.7, portraitWidth: 7.25, height: 7.65 },
};

export function connectAtlas(frame, pins, onStatus) {
  const renderer = new T.WebGLRenderer({ alpha:true,antialias:true,powerPreference:'high-performance' });
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.25;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  frame.prepend(canvas);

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

  scene.add(new T.HemisphereLight('#e6f8ff','#819581',2.05));
  const sun=new T.DirectionalLight('#fff2cd',2.5);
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
  let selection='';
  let view='city';
  let model;
  let disposed=false;
  let paused=false;
  let drawerOpen=false;
  let lastTime=performance.now();
  let time=0;
  let cameraMove;
  let request=0;
  let animation;
  let needsFrame=true;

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
    cameraMove={from:camera.position.clone(),to,fromTarget:controls.target.clone(),target,fromZoom:camera.zoom,zoom,start:performance.now(),duration};
  }

  function frameCamera(width,height) {
    const aspect=width/height;
    const preset=presets[view];
    const footprint=aspect<0.85?preset.portraitWidth:preset.width;
    const vertical=Math.max(preset.height,footprint/aspect);
    const horizontal=vertical*aspect;
    const sideShift=drawerOpen&&view!=='city'&&width>760?Math.min(125,width*0.11)*horizontal/width:0;
    const upperShift=vertical*(width<=760?(drawerOpen?0.13:0.045):view==='city'?0.018:0);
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

  function reset() {
    const preset=presets[view];
    cameraMove=undefined;
    const portrait=frame.clientWidth/frame.clientHeight<0.85;
    camera.position.fromArray((portrait&&preset.portraitCamera)||preset.camera);
    controls.target.fromArray(preset.target);
    camera.zoom=1;
    camera.updateProjectionMatrix();
    controls.update();
    needsFrame=true;
  }

  function focus(next) {
    selection=next;
    needsFrame=true;
    if(view==='markets' && marketCoordinates[next]) {
      const [lat,lon]=marketCoordinates[next];
      const aim=latLon(T.MathUtils.clamp(lat+8,-65,65),lon+10,15.7);
      moveCamera(aim,new T.Vector3(),camera.zoom,540);
    } else if(view==='hotel' && model?.anchors[next]) {
      const area=new T.Vector3().fromArray(model.anchors[next]);
      const destination=new T.Vector3().fromArray(presets.hotel.target).lerp(area,0.46);
      const aim=camera.position.clone().sub(controls.target).add(destination);
      moveCamera(aim,destination,Math.max(1.15,camera.zoom));
    }
  }

  function projectPins() {
    const {clientWidth:width,clientHeight:height}=frame;
    for(const pin of pins.querySelectorAll('[data-anchor]')) {
      const anchor=model?.anchors[pin.dataset.anchor];
      if(!anchor) { pin.dataset.visible='false'; continue; }
      worldPoint.fromArray(anchor);
      model.world.localToWorld(worldPoint);
      const front = view!=='markets' || worldPoint.dot(camera.position)>0.35;
      point.copy(worldPoint).project(camera);
      pin.dataset.visible=String(front&&Math.abs(point.x)<0.93&&Math.abs(point.y)<0.94);
      pin.style.translate=`${(point.x+1)*0.5*width}px ${(1-point.y)*0.5*height}px`;
    }
  }

  async function show(next,selected) {
    const ticket=++request;
    selection=selected;
    cameraMove=undefined;
    if(view==='city'&&next!=='city'&&model?.anchors[next]&&!paused) {
      const destination=new T.Vector3().fromArray(model.anchors[next]);
      destination.y=next==='hotel'?3.4:0.9;
      const aim=camera.position.clone().sub(controls.target).add(destination);
      moveCamera(aim,destination,1.7,340);
      await new Promise((resolve)=>setTimeout(resolve,350));
      if(disposed||ticket!==request) return;
    }
    view=next;
    cameraMove=undefined;
    if(model) scene.remove(model.world);
    model=undefined;
    onStatus('loading');
    try {
      if(!models.has(next)) {
        const pending=Promise.resolve().then(()=>presets[next].factory());
        models.set(next,pending);
        pending.catch(()=>models.delete(next));
      }
      const loaded=await models.get(next);
      if(disposed||ticket!==request) return;
      model=loaded;
      scene.add(loaded.world);
      loaded.world.traverse((object)=> {
        if(!object.isMesh || object.isInstancedMesh || next==='markets' || object.material.transparent) return;
        object.receiveShadow=true;
        object.castShadow=object.scale.y>0.22 && object.position.y>0.16;
      });
      controls.maxPolarAngle=next==='markets'?Math.PI*0.87:Math.PI*0.485;
      reset();
      resize();
      renderer.shadowMap.needsUpdate=true;
      if(next==='markets') focus(selection);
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
    if(cameraMove) {
      const progress=T.MathUtils.clamp((now-cameraMove.start)/cameraMove.duration,0,1);
      const ease=progress*progress*(3-2*progress);
      camera.position.lerpVectors(cameraMove.from,cameraMove.to,ease);
      if(view==='markets') camera.position.setLength(cameraMove.to.length());
      controls.target.lerpVectors(cameraMove.fromTarget,cameraMove.target,ease);
      camera.zoom=T.MathUtils.lerp(cameraMove.fromZoom,cameraMove.zoom,ease);
      camera.updateProjectionMatrix();
      if(progress===1) cameraMove=undefined;
    }
    const cameraChanged=controls.update();
    if(paused&&!needsFrame&&!cameraChanged) return;
    model?.update?.(time,selection);
    renderer.render(scene,camera);
    projectPins();
    needsFrame=false;
  }

  function zoom(delta) {
    camera.zoom=T.MathUtils.clamp(camera.zoom*delta,controls.minZoom,controls.maxZoom);
    camera.updateProjectionMatrix();
    controls.update();
    needsFrame=true;
  }

  const onLost=(event)=>{event.preventDefault(); cancelAnimationFrame(animation); onStatus('unavailable');};
  const endMove=()=>{cameraMove=undefined;};
  canvas.addEventListener('webglcontextlost',onLost);
  controls.addEventListener('start',endMove);
  const observer=new ResizeObserver(resize);
  observer.observe(frame);
  resize();
  reset();
  animation=requestAnimationFrame(tick);

  return {
    show,focus,reset,zoom,
    setDrawerOpen(value){ drawerOpen=value; if(frame.clientWidth&&frame.clientHeight) frameCamera(frame.clientWidth,frame.clientHeight); },
    setPaused(value){ paused=value; if(value) cameraMove=undefined; },
    dispose(){
      disposed=true;
      cancelAnimationFrame(animation);
      observer.disconnect();
      controls.dispose();
      canvas.removeEventListener('webglcontextlost',onLost);
      models.forEach((loaded)=>loaded.then(({world})=>disposeModel(world)).catch(()=>{}));
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
