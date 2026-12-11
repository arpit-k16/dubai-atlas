import * as T from 'three';
import footprints from './landmarkFootprints.json';

const assetUrl=(name)=>`${import.meta.env.BASE_URL}${name}`;

export async function aerialSurface(asset,width,depth,tint='#ffffff') {
  const map=await new T.TextureLoader().loadAsync(assetUrl(asset));
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  const surface=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map,color:tint,toneMapped:false}));
  surface.rotation.x=-Math.PI/2;
  return surface;
}

async function landmarkGround(asset,width,depth,tint) {
  const ground=new T.Group();
  const terrain=await aerialSurface(asset,width,depth,tint);
  terrain.position.y=-0.04;
  const shadow=new T.Mesh(terrain.geometry,new T.ShadowMaterial({color:'#193342',opacity:0.28,depthWrite:false}));
  shadow.rotation.copy(terrain.rotation);
  shadow.position.y=-0.025;
  shadow.receiveShadow=true;
  ground.add(terrain,shadow);
  return ground;
}

function extrusion(world,ring,height,scale,material,base=0) {
  const shape=new T.Shape(ring.map(([east,south])=>new T.Vector2(east*scale,-south*scale)));
  const geometry=new T.ExtrudeGeometry(shape,{depth:height*scale,bevelEnabled:false,curveSegments:1});
  geometry.rotateX(-Math.PI/2);
  const structure=new T.Mesh(geometry,material);
  structure.position.y=base;
  structure.castShadow=true;
  world.add(structure);
}

function facadeTexture() {
  const work=document.createElement('canvas');
  work.width=work.height=64;
  const context=work.getContext('2d');
  const gradient=context.createLinearGradient(0,0,64,0);
  gradient.addColorStop(0,'#5d859e');
  gradient.addColorStop(0.48,'#abc9cd');
  gradient.addColorStop(1,'#799dab');
  context.fillStyle=gradient;
  context.fillRect(0,0,64,64);
  context.fillStyle='#bfd7db';
  context.fillRect(0,0,64,12);
  context.fillRect(0,0,7,64);
  const texture=new T.CanvasTexture(work);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(12,16);
  texture.anisotropy=4;
  return texture;
}

export function mappedTower(scale,detailed=false) {
  const world=new T.Group();
  const [roof,glass,podium]=[
    new T.MeshStandardMaterial({color:'#c4dae0',roughness:0.36,metalness:0.18}),
    new T.MeshStandardMaterial({color:detailed?'#d2e0e5':'#a7d6dc',map:detailed?facadeTexture():null,roughness:0.42,metalness:0.23}),
    new T.MeshStandardMaterial({color:'#b4b6aa',roughness:0.72}),
  ];
  extrusion(world,footprints.burj.podium,11,scale,podium);
  // Each setback is a separate mapped OSM building part with its own roof elevation.
  for(const part of footprints.burj.parts) extrusion(world,part.ring,part.height,scale,[roof,glass],0.003);
  return world;
}

export async function makeBurjExterior() {
  const world=new T.Group();
  const scale=1/64;
  const terrain=await landmarkGround('burj-aerial.webp',3020*scale,3000*scale,'#94a0aa');
  world.add(terrain,mappedTower(scale,true));
  const surroundings=[
    new T.MeshStandardMaterial({color:'#789399',roughness:0.85}),
    new T.MeshStandardMaterial({color:'#647e93',roughness:0.79}),
    new T.MeshStandardMaterial({color:'#a6a89a',roughness:0.86}),
  ];
  for(const [index,part] of footprints.burj.nearby.entries()) {
    extrusion(world,part.ring,part.height,scale,surroundings[index%surroundings.length]);
  }
  return {world,anchors:{hotel:[-0.1,0.55,0.85]}};
}

export async function makeAirportExterior() {
  const world=new T.Group();
  const scale=1/155;
  const terrain=await landmarkGround('dubai-airport.webp',7351*scale,6223*scale,'#bac5ca');
  world.add(terrain);
  const facade=new T.MeshStandardMaterial({color:'#6c9dab',roughness:0.38,metalness:0.15});
  const metal=new T.MeshStandardMaterial({color:'#d7e4e0',roughness:0.62});
  const concourseRoof=new T.MeshStandardMaterial({color:'#beced4',roughness:0.57,metalness:0.11});
  const anchors={};
  for(const terminal of footprints.airport.terminals) {
    extrusion(world,terminal.ring,terminal.height,scale,[metal,facade]);
    const centre=terminal.ring.reduce(([x,z],[east,south])=>[x+east/terminal.ring.length,z+south/terminal.ring.length],[0,0]);
    const roof=terminal.ring.map(([x,z])=>[T.MathUtils.lerp(x,centre[0],0.12),T.MathUtils.lerp(z,centre[1],0.12)]);
    extrusion(world,roof,9,scale,concourseRoof,terminal.height*scale);
    if(terminal.name==='Terminal 3') anchors.visitors=[centre[0]*scale,(terminal.height+9)*scale,centre[1]*scale];
  }
  return {world,anchors};
}
