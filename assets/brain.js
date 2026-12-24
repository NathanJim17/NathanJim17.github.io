/* Loads the fsaverage5 cortex. Axes: x right, y up, front of the head = -z. About 1.7 units long.
   Returns {geometry, positions, inflated, sulc}. geometry has morph target 0 = inflated (smooth) cortex,
   and attribute "sulc" (0 = crest of a fold, 1 = deep in a groove) for shading. */
import * as THREE from './three/three.module.min.js';
export async function loadBrain(base=new URL('.',import.meta.url).href){
  const b=await (await fetch(base+'brain.bin')).arrayBuffer(), V=20484, T=40960, Q=16000;
  const f=o=>Float32Array.from(new Int16Array(b,o,V*3),v=>v/Q);
  const positions=f(0), inflated=f(V*6), idx=new Uint16Array(b,V*12,T*3);
  const sulc=Float32Array.from(new Uint8Array(b,V*12+T*6,V),v=>v/255);
  const geo=p=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(idx,1));g.computeVertexNormals();return g};
  const geometry=geo(positions), g2=geo(inflated);
  geometry.setAttribute('sulc',new THREE.BufferAttribute(sulc,1));
  geometry.morphAttributes.position=[g2.attributes.position]; geometry.morphAttributes.normal=[g2.attributes.normal];
  return {geometry,positions,inflated,sulc};
}
export const loadElectrodes=async(base=new URL('.',import.meta.url).href)=>(await (await fetch(base+'electrodes.json')).json()).map(([name,x,y,z])=>({name,x,y,z}));
