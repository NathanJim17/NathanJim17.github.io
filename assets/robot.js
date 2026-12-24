/* UR7e with a Hand-E style gripper and a wrist camera. Metres, y up, base on y = 0. Reach about 0.85 m.
   const arm = await loadRobot();  scene.add(arm.root)
   arm.setJoints([pan, lift, elbow, w1, w2, w3])   radians
   arm.reach(pointWorld, dirWorld, seed?)          IK. Puts the fingertip point on pointWorld with the gripper pointing along dirWorld.
                                                   Moves from the current pose, returns the position error in metres. Call every frame with a
                                                   smoothly moving target. Clamp targets to 0.25..0.8 m from the shoulder (0, 0.16, 0).
   arm.setGrip(0..1)                               0 closed, 1 open
   arm.parts = {gripper, camera}                   Object3D groups, for raycasting, highlighting and label anchors
   arm.materials = {LinkGrey, JointGrey, Black, URBlue, Gripper, Lens}   recolour freely
   arm.tip                                         Object3D at the fingertip point */
import * as THREE from './three/three.module.min.js';
export async function loadRobot(base=new URL('.',import.meta.url).href){
  const [bin,parts]=await Promise.all([fetch(base+'ur7e.bin').then(r=>r.arrayBuffer()),fetch(base+'ur7e.json').then(r=>r.json())]);
  const M=(c,r,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const materials={LinkGrey:M('#cdd0d3',.38,.35),JointGrey:M('#55595e',.5,.2),Black:M('#17181a',.55),URBlue:M('#7fb2d2',.45),Gripper:M('#26282b',.4,.3),Lens:M('#05070a',.08,.1)};
  const root=new THREE.Group(), zup=new THREE.Group(); zup.rotation.x=-Math.PI/2; root.add(zup);
  const h=Math.SQRT1_2, Y=[0,1,0], Z=[0,0,1];
  const spec=[['base',[0,0,0],0,null],['shoulder',[0,0,.163],0,Z],['upperarm',[0,.138,0],1,Y],['forearm',[0,-.131,.425],0,Y],['wrist1',[0,0,.392],1,Y],['wrist2',[0,.127,0],0,Z],['wrist3',[0,0,.1],0,Y]];
  const links={}, joints=[]; let parent=zup;
  for(const [name,p,rot,axis] of spec){
    const fixed=new THREE.Group(); fixed.position.set(...p); if(rot)fixed.quaternion.set(0,h,0,h); parent.add(fixed);
    const link=new THREE.Group(); link.name=name; fixed.add(link); links[name]=link; parent=link;
    if(axis)joints.push({link,axis:new THREE.Vector3(...axis),q:0});
  }
  for(const p of parts){
    const g=new THREE.BufferGeometry(), pos=new Float32Array(p.v*3), s=new Int16Array(bin,p.o,p.v*3);
    for(let i=0;i<s.length;i++)pos[i]=s[i]/30000;
    g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(bin,p.o+p.v*6,p.v*3),3,true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin,p.i,p.n),1));
    const m=new THREE.Mesh(g,materials[p.mat]); m.castShadow=m.receiveShadow=true; links[p.link].add(m);
  }
  /* tool frame: +z points out of the flange */
  const tool=new THREE.Group(); tool.position.set(0,.098,0); tool.quaternion.set(-h,0,0,h); links.wrist3.add(tool);
  const add=(g,geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,materials[mat]);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m};
  const cyl=(r1,r2,l)=>new THREE.CylinderGeometry(r1,r2,l,48).rotateX(Math.PI/2);
  const slab=(w,d,l,r)=>{const s=new THREE.Shape(),a=w/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    return new THREE.ExtrudeGeometry(s,{depth:l-.004,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:3,curveSegments:10}).translate(0,0,-l/2+.002)};
  const gripper=new THREE.Group(), camera=new THREE.Group(); tool.add(gripper,camera);
  add(gripper,cyl(.0375,.0375,.014),'JointGrey',0,0,.007);
  add(gripper,cyl(.035,.0375,.062),'Gripper',0,0,.045);
  add(gripper,slab(.094,.05,.026,.012),'Gripper',0,0,.088);
  add(gripper,slab(.088,.018,.004,.004),'LinkGrey',0,0,.102);
  const fingers=[-1,1].map(s=>{const f=new THREE.Group();gripper.add(f);add(f,slab(.02,.022,.02,.003),'JointGrey',s*.008,0,.112);add(f,slab(.009,.02,.044,.002),'LinkGrey',s*.0045,0,.14);f.userData.s=s;return f});
  add(camera,slab(.028,.05,.008,.003),'JointGrey',0,.052,.018);
  add(camera,slab(.094,.026,.026,.011),'LinkGrey',0,.078,.03);
  add(camera,slab(.084,.018,.004,.008),'Black',0,.078,.044);
  for(const x of [-.03,-.008,.026])add(camera,cyl(.0062,.0062,.004),'Lens',x,.078,.0465);
  const tip=new THREE.Object3D(); tip.position.set(0,0,.158); tool.add(tip);
  const setGrip=o=>fingers.forEach(f=>f.position.x=f.userData.s*(.001+.024*o)); setGrip(.6);
  const apply=()=>{joints.forEach(j=>j.link.quaternion.setFromAxisAngle(j.axis,j.q));root.updateWorldMatrix(true,true)};
  const setJoints=q=>{q.forEach((v,i)=>joints[i].q=v);apply()}, getJoints=()=>joints.map(j=>j.q);
  const HOME=[-.6,-.9,1.7,.77,1.57,0];
  const p=new THREE.Vector3(),d=new THREE.Vector3(),a=new THREE.Vector3(),o=new THREE.Vector3(),c=new THREE.Vector3(),qt=new THREE.Quaternion();
  function reach(target,dir,seed){
    if(seed)setJoints(seed); const want=dir.clone().normalize(); let err=0;
    for(let it=0;it<14;it++){
      tip.getWorldPosition(p); d.set(0,0,1).applyQuaternion(tip.getWorldQuaternion(qt));
      const e=[target.x-p.x,target.y-p.y,target.z-p.z]; err=Math.hypot(...e); const w=c.crossVectors(d,want); const rot=[w.x,w.y,w.z];
      if(d.dot(want)<-.99)rot[0]+=.3;
      if(err<2e-4&&Math.hypot(...rot)<2e-3)break;
      const s=Math.min(1,.12/(err||1)), k=.25, b=[...e.map(v=>v*s),...rot.map(v=>v*k*.7)], J=[];
      for(const j of joints){a.copy(j.axis).applyQuaternion(j.link.getWorldQuaternion(qt));j.link.getWorldPosition(o);o.subVectors(p,o).cross(a).negate();J.push([o.x,o.y,o.z,a.x*k,a.y*k,a.z*k])}
      const A=Array.from({length:6},(_,r)=>Array.from({length:7},(_,q)=>q<6?J.reduce((t,v)=>t+v[r]*v[q],0)+(r===q?2e-4:0):b[r]));
      for(let i=0;i<6;i++){let m=i;for(let r=i+1;r<6;r++)if(Math.abs(A[r][i])>Math.abs(A[m][i]))m=r;[A[i],A[m]]=[A[m],A[i]];for(let r=0;r<6;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let q=i;q<7;q++)A[r][q]-=f*A[i][q]}}
      const y=A.map((r,i)=>r[6]/r[i]); joints.forEach((j,i)=>{j.q+=Math.max(-.25,Math.min(.25,J[i].reduce((t,v,r)=>t+v*y[r],0)))}); apply();
    }
    return err;
  }
  setJoints(HOME);
  return {root,links,parts:{gripper,camera},materials,tip,setJoints,getJoints,setGrip,reach,HOME};
}
