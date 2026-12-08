import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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

function shadow(group, mat, x, z, w, d, y = 0.025) {
  mesh(group, cylinderGeometry, mat, x, y, z, w, 0.025, d);
}

function pathLine(group, points, color, opacity = 1) {
  const geometry = new T.BufferGeometry().setFromPoints(points);
  const line = new T.Line(geometry, new T.LineBasicMaterial({ color, opacity, transparent: opacity < 1 }));
  group.add(line);
  return line;
}

function instancedBoxes(group, entries, material) {
  const instances = new T.InstancedMesh(boxGeometry, material, entries.length);
  const transform = new T.Object3D();
  entries.forEach(([x, y, z, w, h, d], index) => {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    instances.setMatrixAt(index, transform.matrix);
  });
  group.add(instances);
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

function building(group, mat, glass, x, z, w, d, height, color) {
  box(group, mat('#9da79a'), x, 0.08, z, w + 0.24, 0.16, d + 0.24);
  box(group, mat(color), x, height / 2, z, w, height, d);
  box(group, mat('#e3e3ce'), x, height + 0.045, z, w + 0.05, 0.09, d + 0.05);
  box(group, mat('#bbc3ae'), x - w * 0.14, height + 0.13, z, w * 0.44, 0.15, d * 0.37);
  for (let floor = 0.38; floor < height - 0.15; floor += 0.34) {
    for (let col = -w / 3; col <= w / 3 + 0.001; col += w / 3) {
      glass.push([x + col, floor, z + d / 2 + 0.008, w * 0.18, 0.155, 0.029]);
    }
    glass.push([x + w / 2 + 0.008, floor, z, 0.03, 0.145, d * 0.7]);
  }
}

function tower(group, mat, x, z) {
  cylinder(group, mat('#b6bfb1'), x, 0.12, z, 2.15, 0.23);
  cylinder(group, mat('#d9dac2'), x, 0.24, z, 1.86, 0.16);
  const metal = mat('#91cbd4');
  const darkMetal = mat('#5e98a7');
  const fins = mat('#dfede3');
  const segments = [[0.3, 2.3, 0.86], [2.3, 4.25, 0.69], [4.25, 5.9, 0.49], [5.9, 7.3, 0.32], [7.3, 8.05, 0.18], [8.05, 8.95, 0.077]];
  segments.forEach(([bottom, top, radius], index) => {
    const form = new T.CylinderGeometry(radius * 0.82, radius, top - bottom, 12);
    mesh(group, form, index % 2 ? darkMetal : metal, x, (bottom + top) / 2, z);
    cylinder(group, fins, x, bottom + 0.028, z, radius * 1.04, 0.056);
    for (let y = bottom + 0.34; y < top - 0.16; y += 0.34) {
      const width = T.MathUtils.lerp(radius, radius * 0.82, (y - bottom) / (top - bottom));
      cylinder(group, fins, x, y, z, width * 1.016, 0.023);
    }
  });
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3 + 0.38;
    const height = 5.6 - i * 0.78;
    const wing = mesh(group, new T.CylinderGeometry(0.13, 0.54, height, 6), i % 2 ? darkMetal : metal,
      x + Math.sin(angle) * 0.57, height / 2 + 0.23, z + Math.cos(angle) * 0.57);
    wing.rotation.y = angle;
    for (let y = 0.62; y < height; y += 0.28) {
      cylinder(group, fins, wing.position.x, y, wing.position.z, T.MathUtils.lerp(0.54, 0.13, y / height), 0.021);
    }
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

export function makeCity() {
  const world = new T.Group();
  const mat = palette();
  box(world, mat('#456965'), 0, -0.48, 0, 27, 0.80, 17.6);
  box(world, mat('#36aeb2'), 0, -0.063, 0, 27.04, 0.09, 17.64);
  const shoreline = [[-13.5,-8.8],[13.5,-8.8],[13.5,4.1],[10.2,4.1],[8.3,3.15],[5.7,3.15],[4.0,4.67],[1.4,4.67],[-0.1,3.52],[-3.35,3.52],[-5.0,5.72],[-10.4,5.72],[-13.5,4.4]];
  const shape = new T.Shape(shoreline.map(([x,z]) => new T.Vector2(x,-z)));
  const land = mesh(world, new T.ExtrudeGeometry(shape,{depth:0.25,bevelEnabled:false}), mat('#d6c6a1'),0,-0.14,0);
  land.rotation.x = -Math.PI/2;
  const boulevard = mat('#52636a');
  const shoulder = mat('#ddd4ac');
  const paint = mat('#e8dfb9');
  box(world, shoulder,0,0.14,1.5,26.7,0.06,1.58);
  box(world, boulevard,0,0.18,1.5,26.5,0.035,1.22);
  box(world, shoulder,-5.8,0.14,-3.55,1.46,0.06,9.05);
  box(world, boulevard,-5.8,0.18,-3.55,1.13,0.035,9.08);
  box(world, boulevard,0,0.16,-6.0,25.2,0.043,0.96);
  for (let x=-12.4;x<13.1;x+=0.75) {
    box(world,paint,x,0.21,1.5,0.27,0.012,0.024);
    box(world,paint,x,0.20,-6.0,0.27,0.012,0.023);
  }
  for (let z=-7.7;z<0.85;z+=0.62) box(world,paint,-5.8,0.207,z,0.02,0.012,0.23);

  const glass = [];
  const colors = ['#a7bdbb','#d4cbb0','#7caeb4','#b0bdaa','#8fb8bd'];
  const buildings = [
    [-12.0,-4.5,1.35,1.32,2.15],[-10.1,-4.55,1.2,1.22,1.52],[-8.2,-4.5,1.2,1.25,2.55],
    [-12.2,-2.48,1.35,1.35,1.05],[-10.3,-2.4,1.23,1.25,2.75],[-8.2,-2.32,1.15,1.3,3.37],
    [-12.25,-0.6,1.15,1.25,1.75],[-10.15,-0.35,1.20,1.25,3.2],[-8.2,-0.25,1.22,1.26,2.35],
    [-3.8,-4.5,1.08,1.28,2.44],[-2.0,-4.7,1.06,1.19,3.5],[0.0,-4.75,1.25,1.21,1.85],[1.98,-4.62,1.11,1.35,2.65],
    [2.13,-2.72,1.00,1.27,2.35],[3.88,-2.8,1.20,1.37,1.89],[4.1,-0.5,1.43,1.1,2.5],
    [7.82,-0.1,1.18,1.3,2.64],[9.62,-0.1,1.08,1.35,3.31],[11.55,-0.2,1.13,1.34,2.71],
    [10.96,2.9,1.06,1.35,1.02],[12.55,2.8,1.08,1.12,1.7],
    [-12,-7.35,1.35,0.93,1.4],[-10,-7.36,1.31,0.95,0.85],[-8,-7.4,1.18,1.13,1.65],
    [-2.55,-7.4,1.34,1.05,1.4],[-0.6,-7.39,1.12,1.05,1.03],[1.4,-7.38,1.19,0.92,1.85],
  ];
  buildings.forEach(([x,z,w,d,h],i)=> building(world,mat,glass,x,z,w,d,h,colors[i%colors.length]));
  instancedBoxes(world, glass, mat('#4b7e8d'));
  tower(world,mat,-1.7,-1.85);
  shadow(world,mat('#b9ad8c'),-0.8,-0.86,2.05,0.71,0.133);
  shadow(world,mat('#54c3c0'),-0.3,0.15,1.77,0.65,0.156);
  shadow(world,mat('#359d9f'),-0.28,0.15,1.56,0.53,0.172);
  for (let i=0;i<8;i++) {
    const x=-4.1+i*1.63;
    if (x<4.7) palm(world,mat,x,2.82,0.86);
    palm(world,mat,-12.15+i*0.95,3.65+(i%2)*0.4,0.89);
  }
  for (const [x,z] of [[-6.9,-4.4],[-6.75,-3.5],[-6.7,-2.5],[4.8,-5],[5.1,-2.0],[6.1,2.75],[7.1,2.75],[8.05,2.75],[-11.55,0.6]]) palm(world,mat,x,z,0.8);
  for(let i=0;i<5;i++) {
    box(world,mat('#bbac8a'),-10.9+i*1.14,0.1,5.46,0.09,0.1,1.42);
    const hull = mesh(world,sphereGeometry,mat('#e9eece'),-10.68+i*1.14,0.08,6.02+(i%2)*0.5,0.10,0.07,0.38);
    hull.rotation.y = 0.08;
  }
  for (let i=0;i<40;i++) {
    const x = -12.8 + (i * 2.183) % 26;
    const z = 6.05 + (i * 1.319) % 2.43;
    const a = 0.14 + (i%5)*0.11;
    pathLine(world, [new T.Vector3(x-a,0.002,z), new T.Vector3(x+a,0.002,z)],'#9cf7df',0.35);
  }
  const airport = new T.Group();
  airport.position.set(8.6,0.14,-4.2);
  airport.scale.setScalar(0.75);
  world.add(airport);
  const fly = terminal(airport,mat);
  const cars = ['#e6e0c9','#1e8497','#c56245','#edb475','#b5a4d7','#dbe1d4'].map((c)=>car(world,mat,c));
  const boat = new T.Group();
  world.add(boat);
  mesh(boat,sphereGeometry,mat('#faf3db'),0,0.1,0,0.58,0.11,0.15);
  box(boat,mat('#b9d9cb'),0.035,0.21,0,0.37,0.13,0.18);
  pathLine(boat,[new T.Vector3(-0.31,0.015,-0.11),new T.Vector3(-1.2,0.015,-0.21)],'#a9f3dd',0.6);
  pathLine(boat,[new T.Vector3(-0.31,0.015,0.11),new T.Vector3(-1.2,0.015,0.21)],'#a9f3dd',0.6);
  return {
    world, anchors: { hotel: [-1.7,7.1,-1.85], visitors: [8.9,3.11,-4.9], markets: [-7.25,1.0,5.5] },
    update(time) {
      fly(time);
      cars.forEach((model,index)=> {
        const travel = ((time*(1.05+index%3*0.14)+index*4.15)%25.5)-12.75;
        const direction = index%2 ? -1 : 1;
        model.position.set(travel*direction,0.19,index<4?1.5+0.31*direction:-6+0.22*direction);
        model.rotation.y=-Math.PI*direction/2;
      });
      boat.position.set(-12.3+(time*0.56+3)%24,0.02,7.45+Math.sin(time*0.48)*0.26);
    },
  };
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
  rounded(world,ivory,3.57,0.28,0.97,0.97,0.49,1.88,0.19);
  rounded(world,mat('#b6aa9b'),3.57,0.526,0.97,0.72,0.032,1.62,0.014);
  rounded(world,mat('#e8e0d0'),3.57,0.55,0.97,0.58,0.018,1.45,0.008);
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
