import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mapDepth, mapPlaces, mapPosition, mapWidth } from './dubaiMap.js';
import { aerialSurface, mappedTower } from './landmarks.js';

export const marketCoordinates = {
  'Western Europe': [50, 8], 'South Asia': [23, 77], 'GCC': [22, 48],
  'CIS & Eastern Europe': [54, 39], 'MENA': [27, 21], 'Northeast & Southeast Asia': [30, 112],
  Americas: [24, -99], Africa: [-4, 24], Australasia: [-26, 138],
};

const boxGeometry = new T.BoxGeometry(1, 1, 1);
const cylinderGeometry = new T.CylinderGeometry(1, 1, 1, 14);
const sphereGeometry = new T.SphereGeometry(1, 12, 8);
const leafGeometry = new T.IcosahedronGeometry(1, 0);

function palette() {
  const cache = new Map();
  return (color) => {
    if (!cache.has(color)) cache.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }));
    return cache.get(color);
  };
}

function mesh(group, geometry, material, x, y, z, w = 1, h = 1, d = 1) {
  const object = new T.Mesh(geometry, material);
  object.scale.set(w, h, d);
  object.position.set(x, y, z);
  group.add(object);
  return object;
}

function box(group, mat, x, y, z, w, h, d) {
  return mesh(group, boxGeometry, mat, x, y, z, w, h, d);
}

function rounded(group, mat, x, y, z, w, h, d, radius = 0.08) {
  return mesh(group, new RoundedBoxGeometry(w, h, d, 2, radius), mat, x, y, z);
}

function cylinder(group, mat, x, y, z, radius, height) {
  return mesh(group, cylinderGeometry, mat, x, y, z, radius, height, radius);
}

function pathLine(group, points, color, opacity = 1) {
  const geometry = new T.BufferGeometry().setFromPoints(points);
  const line = new T.Line(geometry, new T.LineBasicMaterial({ color, opacity, transparent: opacity < 1 }));
  group.add(line);
  return line;
}

function palm(group, mat, x, z, scale = 1) {
  const base = new T.Group();
  base.position.set(x, 0.03, z);
  base.scale.setScalar(scale);
  group.add(base);
  cylinder(base, mat('#926844'), 0, 0.36, 0, 0.054, 0.73).rotation.z = -0.14;
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;
    const leaf = mesh(base, leafGeometry, mat(i % 2 ? '#60a471' : '#367b61'), Math.cos(angle) * 0.19, 0.76, Math.sin(angle) * 0.19, 0.33, 0.095, 0.13);
    leaf.rotation.y = -angle;
    leaf.rotation.z = 0.17;
  }
}

function airplane(group, mat, color = '#e9e9e0') {
  const model = new T.Group();
  group.add(model);
  const white = mat(color);
  const tail = mat('#b57947');
  mesh(model, sphereGeometry, white, 0, 0.08, 0.01, 0.12, 0.13, 0.73);
  const window = box(model, mat('#346174'), 0, 0.17, -0.48, 0.15, 0.08, 0.16);
  window.rotation.x = 0.25;
  for (const direction of [-1, 1]) {
    const wing = box(model, white, direction * 0.32, 0.023, 0.02, 0.67, 0.045, 0.205);
    wing.rotation.y = direction * 0.35;
    const engine = mesh(model, sphereGeometry, mat('#74888d'), direction * 0.26, -0.02, -0.08, 0.075, 0.068, 0.19);
    engine.rotation.y = direction * 0.04;
    const stabilizer = box(model, white, direction * 0.16, 0.063, 0.51, 0.32, 0.032, 0.12);
    stabilizer.rotation.y = direction * 0.32;
  }
  box(model, tail, 0, 0.20, 0.47, 0.05, 0.28, 0.27).rotation.x = -0.29;
  return model;
}

function terminal(group, mat) {
  const roof = mat('#e5e3cf');
  const glass = mat('#5d9faa');
  const trim = mat('#ced5c7');
  box(group, mat('#919e94'), 0, 0.032, 0, 10.6, 0.06, 5.6);
  box(group, glass, 0, 0.60, -0.35, 6.7, 1.13, 1.9);
  box(group, roof, 0, 1.24, -0.35, 7.03, 0.22, 2.25);
  box(group, mat('#596e6d'), 0, 1.39, -0.52, 4.7, 0.13, 0.74);
  for (let i = 0; i < 14; i++) {
    const x = (i - 6.5) * 0.50;
    box(group, trim, x, 0.62, 0.62, 0.045, 1.14, 0.047);
    box(group, trim, x, 0.62, -1.32, 0.045, 1.14, 0.047);
  }
  box(group, trim, 0, 0.49, 0.63, 6.72, 0.046, 0.05);
  for (const x of [-2.6, 0, 2.6]) {
    box(group, roof, x, 0.47, 1.18, 0.36, 0.24, 1.18).rotation.y = 0.17;
    box(group, glass, x + 0.07, 0.40, 1.67, 0.49, 0.32, 0.45);
    const parked = airplane(group, mat);
    parked.position.set(x, 0.18, 2.12);
    parked.rotation.y = -0.65;
  }
  box(group, trim, 3.9, 0.83, -1.25, 0.27, 1.66, 0.27);
  cylinder(group, glass, 3.9, 1.71, -1.25, 0.35, 0.24);
  cylinder(group, roof, 3.9, 1.86, -1.25, 0.42, 0.08);
  const runway = mat('#495c62');
  box(group, runway, 0, 0.07, -3.52, 11.8, 0.08, 1.40);
  const white = mat('#ede5cb');
  for (let x = -5; x < 6; x += 0.85) box(group, white, x, 0.115, -3.52, 0.39, 0.014, 0.045);
  for (let z = -3.98; z < -3.11; z += 0.21) {
    box(group, white, -5.54, 0.115, z, 0.25, 0.014, 0.045);
    box(group, white, 5.54, 0.115, z, 0.25, 0.014, 0.045);
  }
  const moving = airplane(group, mat);
  return (time) => {
    const t = (time / 9 + 0.16) % 1;
    moving.position.set(-5.2 + t * 10.4, 0.19 + Math.max(0, t - 0.59) * 2.2, -3.5);
    moving.rotation.set(0.03 - Math.max(0, t - 0.59) * 0.35, -Math.PI / 2, 0, 'YXZ');
  };
}

function car(group, mat, color) {
  const model = new T.Group();
  group.add(model);
  box(model, mat(color), 0, 0.094, 0, 0.23, 0.12, 0.44);
  box(model, mat('#4c6e77'), 0, 0.16, 0.028, 0.18, 0.094, 0.23);
  box(model, mat(color), 0, 0.216, 0.033, 0.159, 0.023, 0.17);
  box(model, mat('#f9e4ae'), 0, 0.1, -0.216, 0.18, 0.035, 0.015);
  return model;
}

export async function makeCity() {
  const world = new T.Group();
  const [west,,north]=mapPosition(25.470,54.935);
  const [east,,south]=mapPosition(24.875,55.590);
  const [context,detail]=await Promise.all([
    aerialSurface('dubai-context.webp',east-west,south-north),
    aerialSurface('dubai-sentinel.webp',mapWidth,mapDepth),
  ]);
  context.position.set((west+east)/2,0,(north+south)/2);
  detail.position.y=0.018;
  world.add(context,detail);

  const tower = mapPosition(25.1972,55.2744,1.04);
  const airport = mapPosition(25.2528,55.3644,0.10);
  const structure=mappedTower(0.00119);
  structure.position.set(tower[0],0.022,tower[2]);
  world.add(structure);

  const locations = Object.fromEntries(mapPlaces.map(({id,latitude,longitude})=>
    [id,mapPosition(latitude,longitude,0.08)]));
  return {world,anchors:{tower,airport,...locations}};
}

export function makeTerminal() {
  const world = new T.Group();
  const mat = palette();
  box(world,mat('#576e67'),0,-0.29,-0.8,13.1,0.52,8.9);
  box(world,mat('#cbbd97'),0,-0.03,-0.8,13.15,0.11,8.94);
  const animate = terminal(world, mat);
  const shuttle = car(world,mat,'#e4be69');
  shuttle.scale.setScalar(1.22);
  for(let x=-5.9;x<6;x+=0.69) palm(world,mat,x,3.18,0.77);
  const colors=['#9a673c','#33556e','#a15141','#597762','#5f5276'];
  const walkers=colors.map((color,index)=>{
    const person=new T.Group();
    world.add(person);
    mesh(person,sphereGeometry,mat(index%2?'#a97755':'#dbac87'),0,0.29,0,0.037,0.040,0.035);
    box(person,mat(color),0,0.20,0,0.091,0.102,0.063);
    const legs=[-0.022,0.022].map((x)=>box(person,mat('#435758'),x,0.086,0,0.031,0.131,0.036));
    box(person,mat('#6b5844'),0.067,0.092,-0.02,0.052,0.09,0.073);
    return {person,legs};
  });
  return {
    world, anchors: { month: [3.1,1.38,1.15], cumulative: [-3.2,2.0,-1.65] },
    update(time) {
      animate(time);
      shuttle.position.set(-5.5+(time*0.75)%11,0.07,2.85);
      shuttle.rotation.y = -Math.PI/2;
      walkers.forEach(({person,legs},index)=>{
        const direction=index%2===0?1:-1;
        person.position.set((((time*(0.23+index*0.028)+index*1.83)%10.4)-5.2)*direction,0.062,2.63-0.14*(index%2));
        person.rotation.y=Math.PI*direction/2;
        const step=Math.sin(time*8.4+index)*0.39;
        legs[0].rotation.x=step;
        legs[1].rotation.x=-step;
      });
    },
  };
}

function roundedOutline(path, width, length, radius) {
  const x=width/2, y=length/2;
  path.moveTo(-x+radius,-y);
  path.lineTo(x-radius,-y);
  path.quadraticCurveTo(x,-y,x,-y+radius);
  path.lineTo(x,y-radius);
  path.quadraticCurveTo(x,y,x-radius,y);
  path.lineTo(-x+radius,y);
  path.quadraticCurveTo(-x,y,-x,y-radius);
  path.lineTo(-x,-y+radius);
  path.quadraticCurveTo(-x,-y,-x+radius,-y);
  return path;
}

export function makeRoom() {
  const world = new T.Group();
  const mat = palette();
  const wood = mat('#684c3d');
  const lightWood = mat('#a27758');
  const dark = mat('#4d4240');
  const stone = mat('#cbbfa9');
  const ivory = mat('#f3e6d0');
  const linen = mat('#ddd1bf');
  const trim = mat('#9f8053');
  const white = mat('#f8ead7');
  const glass = new T.MeshPhysicalMaterial({ color: '#a6d7dd', transparent:true, opacity:0.28, roughness:0.18, metalness:0.16, depthWrite:false, side:T.DoubleSide });
  rounded(world,dark,0,-0.24,0,9.35,0.48,5.27,0.11);
  for (let i = 0; i < 23; i++) {
    const z=-2.45+i*0.222;
    box(world,mat(i%3===0?'#ac8061':i%3===1?'#ba8d6d':'#ad866a'),-1.22,0.015,z,6.59,0.04,0.215);
  }
  for(let i=0;i<5;i++) {
    for(let j=0;j<7;j++) box(world,mat((i+j)%2?'#d7cab4':'#cdbfa8'),2.11+i*0.56,0.02,-2.29+j*0.75,0.55,0.05,0.74);
  }
  box(world,wood,-4.55,1.28,-0.05,0.16,2.58,5.16);
  box(world,stone,0,0.1,-2.52,9.12,0.2,0.17);
  box(world,wood,0,2.51,-2.51,9.14,0.18,0.16);
  box(world,dark,4.53,0.45,-0.03,0.13,0.91,5.1);
  for(let x=-4.45;x<4.56;x+=0.88) {
    box(world,dark,x,1.26,-2.5,0.036,2.55,0.095);
    box(world,glass,x+0.41,1.32,-2.52,0.824,2.29,0.025);
  }
  for(const x of [-4.35,-4.22,-4.09,1.64,1.76,1.88,4.3,4.42]) cylinder(world,linen,x,1.28,-2.36,0.075,2.39);
  for(let i=0;i<8;i++) box(world,mat(i%2?'#a47b5c':'#895f47'),-4.445,1.4,-1.92+i*0.26,0.045,2.26,0.23);
  box(world,trim,-4.414,1.97,-0.99,0.031,0.024,2.1);

  rounded(world,linen,-2.0,0.05,-0.72,3.18,0.035,3.11,0.016);
  rounded(world,dark,-2.23,0.22,-0.92,2.56,0.35,2.12,0.095);
  rounded(world,ivory,-2.23,0.43,-0.92,2.47,0.23,2.06,0.105);
  rounded(world,wood,-3.54,0.65,-0.92,0.23,1.10,2.20,0.07);
  rounded(world,linen,-3.38,0.73,-0.92,0.12,0.87,1.94,0.05);
  rounded(world,white,-2.02,0.554,-0.92,1.83,0.12,2.04,0.06);
  rounded(world,mat('#aa8972'),-1.31,0.627,-0.92,0.44,0.032,1.98,0.024);
  for(const z of [-1.45,-0.41]) {
    rounded(world,white,-3.06,0.60,z,0.52,0.15,0.76,0.07).rotation.z = 0.14;
    const side = z < -1 ? -2.16 : 0.25;
    rounded(world,lightWood,-3.38,0.29,side,0.67,0.48,0.53,0.045);
    box(world,trim,-3.15,0.40,side,0.035,0.035,0.22);
    cylinder(world,trim,-3.48,0.61,side,0.026,0.21);
    mesh(world,new T.CylinderGeometry(0.13,0.18,0.22,12),mat('#ffe4af'),-3.48,0.79,side);
  }

  rounded(world,wood,0.1,0.42,-1.94,1.58,0.13,0.68,0.05);
  for(const x of [-0.54,0.74]) box(world,dark,x,0.21,-1.94,0.075,0.43,0.60);
  box(world,dark,0.12,0.59,-2.14,0.56,0.35,0.028);
  rounded(world,linen,0.13,0.20,-1.25,0.55,0.23,0.59,0.049);
  rounded(world,linen,0.14,0.37,-1.06,0.55,0.38,0.14,0.065);
  rounded(world,mat('#9c8877'),0.28,0.27,1.36,0.98,0.38,0.79,0.11);
  rounded(world,mat('#b09b84'),0.28,0.53,1.68,0.97,0.54,0.19,0.08);
  cylinder(world,wood,-0.56,0.34,1.22,0.34,0.09);
  cylinder(world,trim,-0.56,0.16,1.22,0.053,0.31);
  cylinder(world,stone,1.17,0.19,-1.89,0.15,0.36);
  for(let i=0;i<5;i++) {
    const leaf=mesh(world,leafGeometry,mat('#577b65'),1.17,0.43,-1.89,0.1,0.24,0.065);
    leaf.rotation.z=(i-2)*0.36;
    leaf.rotation.y=i*1.6;
  }

  box(world,stone,1.79,0.53,0.36,0.13,1.04,3.85);
  box(world,glass,1.79,1.41,0.29,0.052,0.79,3.70);
  rounded(world,ivory,3.57,0.19,0.97,0.93,0.31,1.84,0.15);
  const rim=roundedOutline(new T.Shape(),0.97,1.88,0.20);
  rim.holes.push(roundedOutline(new T.Path(),0.70,1.61,0.15));
  const ceramic=new T.ExtrudeGeometry(rim,{depth:0.16,bevelEnabled:true,bevelThickness:0.026,bevelSize:0.024,bevelSegments:2,curveSegments:5});
  mesh(world,ceramic,white,3.57,0.32,0.97).rotation.x=-Math.PI/2;
  rounded(world,mat('#bcb5a4'),3.57,0.346,0.97,0.67,0.036,1.57,0.015);
  cylinder(world,trim,3.57,0.369,1.50,0.033,0.014);
  cylinder(world,trim,3.57,0.61,0.11,0.024,0.18);
  box(world,trim,3.57,0.687,0.21,0.046,0.041,0.23);
  box(world,stone,3.42,0.08,-1.39,1.37,0.11,1.68);
  box(world,glass,2.73,0.94,-1.44,0.041,1.76,1.64);
  box(world,glass,3.46,0.95,-0.55,1.40,1.78,0.035);
  cylinder(world,trim,4.05,1.42,-1.77,0.024,0.78);
  cylinder(world,trim,3.92,1.82,-1.77,0.12,0.034);
  rounded(world,lightWood,2.22,0.38,1.11,0.65,0.53,0.84,0.035);
  rounded(world,white,2.23,0.69,1.12,0.52,0.17,0.50,0.068);

  // A shallow skyline outside the translucent cutaway windows supplies the city context.
  for (let i=0;i<12;i++) {
    const height=0.8+(i*0.51)%2.41;
    box(world,mat(i%2?'#779ba5':'#a0b0b0'),-4.25+i*0.77,-1.27+height/2,-3.36-(i%3)*0.28,0.44,height,0.44);
  }
  return { world, anchors:{ bed:[-2.4,1.06,-0.95], bath:[3.35,1.14,0.51], window:[0.18,2.05,-2.48] } };
}

export function latLon(lat, lon, radius = 1) {
  const phi = T.MathUtils.degToRad(lat);
  const lambda = T.MathUtils.degToRad(lon);
  return new T.Vector3(Math.cos(phi)*Math.cos(lambda), Math.sin(phi), -Math.cos(phi)*Math.sin(lambda)).multiplyScalar(radius);
}

export async function makeGlobe() {
  const response = await fetch(`${import.meta.env.BASE_URL}atlas-land.geojson`);
  if (!response.ok) throw new Error('The coastline asset could not be loaded.');
  const geography = await response.json();
  const world = new T.Group();
  const surface = document.createElement('canvas');
  surface.width = 1600;
  surface.height = 800;
  const ctx=surface.getContext('2d');
  const width=surface.width;
  const height=surface.height;
  ctx.fillStyle='#183c48';
  ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='#6caaa653';
  ctx.lineWidth=1;
  for(let i=0;i<12;i++) { ctx.beginPath();ctx.moveTo(width*i/12,0);ctx.lineTo(width*i/12,height);ctx.stroke(); }
  for(let i=1;i<6;i++) { ctx.beginPath();ctx.moveTo(0,height*i/6);ctx.lineTo(width,height*i/6);ctx.stroke(); }
  ctx.fillStyle='#8aab9a';
  ctx.strokeStyle='#b1cfb4';
  for(const { geometry } of geography.features) {
    const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
    for(const polygon of polygons) {
      ctx.beginPath();
      for(const ring of polygon) {
        ring.forEach(([lon,lat],index)=> {
          const x=(lon+180)/360*width;
          const y=(90-lat)/180*height;
          if(index===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        });
        ctx.closePath();
      }
      ctx.fill('evenodd');
      ctx.stroke();
    }
  }
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace=T.SRGBColorSpace;
  const radius=3.0;
  mesh(world,new T.SphereGeometry(radius,80,52),new T.MeshStandardMaterial({map:texture,roughness:0.91}),0,0,0);
  const shell=new T.ShaderMaterial({
    uniforms:{color:{value:new T.Color('#84e5d1')}},
    vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec3 n; varying vec3 v; uniform vec3 color; void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(color,f*.38);}',
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
  });
  mesh(world,new T.SphereGeometry(radius*1.03,64,40),shell,0,0,0);
  const dubai = latLon(25.20,55.27,radius+0.04);
  const hub = new T.MeshBasicMaterial({color:'#ffdda2'});
  mesh(world,sphereGeometry,hub,dubai.x,dubai.y,dubai.z,0.08,0.08,0.08);
  const routing = {};
  const anchors = {};
  for (const [name,[lat,lon]] of Object.entries(marketCoordinates)) {
    const source=latLon(lat,lon);
    const destination=dubai.clone().normalize();
    const rotation = new T.Quaternion().setFromUnitVectors(source,destination);
    const points=[];
    for(let i=0;i<=48;i++) {
      const t=i/48;
      const point=source.clone().applyQuaternion(new T.Quaternion().slerp(rotation,t));
      points.push(point.multiplyScalar(radius+0.045+Math.sin(Math.PI*t)*Math.max(0.20,source.angleTo(destination)*0.56)));
    }
    const line=pathLine(world,points,'#9dc5b1',0.35);
    const dot=mesh(world,sphereGeometry,hub,0,0,0,0.047,0.047,0.047);
    const origin=mesh(world,sphereGeometry,new T.MeshBasicMaterial({color:'#b9dcc7'}),points[0].x,points[0].y,points[0].z,0.055,0.055,0.055);
    routing[name] = { line,dot,points,origin };
    anchors[name]=source.multiplyScalar(radius+0.08).toArray();
  }
  return {
    world, anchors,
    update(time,selected) {
      for (const [name, {line,dot,points,origin}] of Object.entries(routing)) {
        const active = name===selected;
        line.material.color.set(active?'#ffdc93':'#b4d9c4');
        line.material.opacity=active?1:0.40;
        origin.scale.setScalar(active?0.086:0.055);
        dot.visible=active;
        if(active) dot.position.copy(points[Math.floor(((time*0.37)%1)*(points.length-1))]);
      }
    },
  };
}

export function disposeModel(scene) {
  const materials = new Set();
  const geometries = new Set();
  scene.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => materials.add(material));
    if (object.isInstancedMesh) object.dispose();
  });
  geometries.forEach((geometry) => {
    if (![boxGeometry,cylinderGeometry,sphereGeometry,leafGeometry].includes(geometry)) geometry.dispose();
  });
  materials.forEach((material) => {
    material.map?.dispose();
    material.dispose();
  });
}
