import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// Local axes: +X is the nose, +Y is up, and +Z faces the camera.
export function createTraveller(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(280, 280, false);
  const scene = new T.Scene();
  const bus = new T.Group();
  scene.add(bus);
  const camera = new T.OrthographicCamera(-3.8,3.8,3.8,-3.8,.1,60);
  const elevation = Math.PI * .295;
  camera.position.set(0, .55 + 15*Math.sin(elevation), 15*Math.cos(elevation));
  camera.lookAt(0,.55,0);
  const sun = new T.DirectionalLight(0xffedd3, 2);
  sun.position.set(5,9,5);
  scene.add(sun, new T.HemisphereLight(0xfffaff,0xd8a6a5,1.8));
  const rim = new T.DirectionalLight(0xffca9e,1.25);
  rim.position.set(-6,4,-5);
  scene.add(rim);

  const paint = new T.MeshStandardMaterial({color:0xedeae3,roughness:.48});
  const dark = new T.MeshStandardMaterial({color:0x24232a});
  const glass = new T.MeshStandardMaterial({color:0x263749,roughness:.24});
  const metal = new T.MeshStandardMaterial({color:0xaaa7a6,metalness:.36});
  const red = new T.MeshBasicMaterial({color:0xff4226});
  const gold = new T.MeshBasicMaterial({color:0xffb72d});
  const lamp = new T.MeshBasicMaterial({color:0xfff7d2});
  function part(geo: T.BufferGeometry, mat:T.Material, x:number,y:number,z:number) {
    const item = new T.Mesh(geo,mat);
    item.position.set(x,y,z);
    bus.add(item);
    return item;
  }
  function box(mat:T.Material,x:number,y:number,z:number,l:number,h:number,w:number,r=.035) {
    return part(new RoundedBoxGeometry(l,h,w,2,r),mat,x,y,z);
  }
  box(dark,0,.46,0,5.84,.36,1.94,.12);
  box(paint,0,1.02,0,5.94,1.15,2.08,.15);
  box(paint,-.56,1.91,0,4.82,1.41,2.07,.15);
  // A sloped, solid cab joins the nose to the high roof.
  const cab = new T.Shape();
  cab.moveTo(1.48,1.32);
  cab.lineTo(2.4,1.32);
  cab.lineTo(1.82,2.52);
  cab.lineTo(1.48,2.52);
  cab.closePath();
  part(new T.ExtrudeGeometry(cab,{depth:1.92,bevelThickness:.05,bevelSize:.05,bevelSegments:3}),paint,0,0,-.96);
  box(glass,2.095,2.01,0,.07,.94,1.88).rotation.z=.45;
  box(dark,2.96,1,0,.055,.53,1.26);
  for (const y of [.86,1,1.14]) box(metal,2.997,y,0,.02,.034,1.13);
  for (const end of [-1,1]) {
    box(dark,end*2.92,.62,0,.23,.28,2.1,.07);
    box(gold,end*3.045,.64,0,.026,.17,.56);
  }
  for (const s of [-1,1]) {
    box(lamp,2.96,1.17,s*.79,.12,.25,.37,.05);
    box(red,-2.953,1.04,s*.91,.08,.65,.14);
    box(glass,-2.975,1.93,s*.46,.04,.76,.82);
    for (const x of [-2.27,-1.16,-.05,1.06]) {
      box(dark,x,1.925,s*1.031,1.035,.85,.055,.07);
      box(glass,x,1.93,s*1.06,.95,.76,.03);
      box(metal,x,2.19,s*1.079,.88,.021,.01);
    }
    box(dark,1.76,1.7,s*1.17,.16,.31,.22,.05);
    box(dark,.92,1.35,s*1.04,.25,.05,.04);
    box(dark,0,.67,s*1.034,5.58,.08,.05);
    for (const x of [-1.94,1.98]) {
      for (const [r,z,mat] of [[.46,1,dark],[.26,1.167,metal],[.135,1.19,dark]] as const) {
        part(new T.CylinderGeometry(r,r,r===.46?.34:.05,24),mat,x,.46,s*z).rotation.x=Math.PI/2;
      }
    }
    box(dark,-1.05,2.82,s*.85,3.35,.085,.085);
    for (const x of [-2.62,-1.03,.52]) box(dark,x,2.68,s*.85,.09,.31,.09);
  }
  box(dark,-1.05,2.63,0,3.33,.08,1.75);
  for (const [i,color] of [0x805442,0x4a4249,0x786655].entries()) {
    const x = -2.11+i*1.06;
    box(new T.MeshStandardMaterial({color}),x,2.86,0,.99,.43,1.5,.14);
    box(dark,x,2.88,0,.09,.44,1.52);
  }
  return {
    draw(heading:number) {
      // Undo camera foreshortening so the projected wheelbase follows the SVG tangent.
      bus.rotation.y = -Math.atan2(Math.sin(heading)/Math.sin(elevation),Math.cos(heading));
      renderer.render(scene,camera);
    },
    dispose() {
      const materials = new Set<T.Material>();
      bus.children.forEach(child => {
        if (child instanceof T.Mesh) {
          child.geometry.dispose();
          materials.add(child.material);
        }
      });
      materials.forEach(material=>material.dispose());
      renderer.dispose();
    }
  };
}
