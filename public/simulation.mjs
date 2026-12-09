import {structurePlan} from './engine/structure-plan.mjs';
import {fits,bounds} from './engine/pv-layout.mjs';
const radians=d=>d*Math.PI/180;
export function dimensions(polygons){const b=bounds(polygons);return {width:b.right-b.left,depth:b.top-b.bottom,cx:(b.left+b.right)/2,cy:(b.bottom+b.top)/2};}
export function defaults(design){const d=dimensions(design.polygons);return {width:d.width,depth:d.depth,areaAngle:0,azimuth:180,tilt:15,layoutMode:'continuous',moduleOrientation:'portrait',panelsPerRack:2,stairRise:.3,frontHeight:.5,camera:35,shadow:true};}
function withinOriginal(panel,polygons,setback){const a=panel.points[0],b=panel.points[1],d=panel.points[3],w=Math.hypot(b[0]-a[0],b[1]-a[1]),h=Math.hypot(d[0]-a[0],d[1]-a[1]),u=[(b[0]-a[0])/w,(b[1]-a[1])/w],v=[(d[0]-a[0])/h,(d[1]-a[1])/h];return polygons.some(poly=>fits(poly.map(r=>r.map(p=>[(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1],(p[0]-a[0])*v[0]+(p[1]-a[1])*v[1]])),[0,0,w,h],setback));}
export function simulate(design,values){
 const base=dimensions(design.polygons),s={...defaults(design),...values};
 for(const [key,min,max]of [['width',base.width*.5,base.width*1.5],['depth',base.depth*.5,base.depth*1.5],['areaAngle',-180,180],['azimuth',0,360],['tilt',0,45],['frontHeight',0,3],['stairRise',.01,2],['panelsPerRack',1,8]])if(!Number.isFinite(s[key])||s[key]<min-1e-8||s[key]>max+1e-8)throw Error('시현 치수와 각도의 입력 범위를 확인하세요.');
 if(!Number.isInteger(s.panelsPerRack))throw Error('한 경사면 장수는 정수로 입력하세요.');
 const co=Math.cos(radians(s.areaAngle)),si=Math.sin(radians(s.areaAngle)),working=design.polygons.map(poly=>poly.map(r=>r.map(([x,y])=>{x=(x-base.cx)*s.width/base.width;y=(y-base.cy)*s.depth/base.depth;return [base.cx+x*co-y*si,base.cy+x*si+y*co]})));
 const panels=[],shadows=[],members=[],rows=[];let clipped=0,errors=[];
 for(const [index,poly]of working.entries()){
  let ring=poly[0].slice(0,-1);let longest=0;for(let i=1;i<ring.length;i++)if(Math.hypot(...ring[(i+1)%ring.length].map((x,j)=>x-ring[i][j]))>Math.hypot(...ring[(longest+1)%ring.length].map((x,j)=>x-ring[longest][j])))longest=i;ring=[...ring.slice(longest),...ring.slice(0,longest)];
  let plan;try{plan=structurePlan({points:ring,holes:poly.slice(1).map(r=>r.slice(0,-1)),source:'api'}, {width:1.303,length:2.384,watts:design.moduleWatts,gap:.02,setback:.5},{layoutAlgorithm:'shadow-pack-v3',layoutMode:s.layoutMode,moduleOrientation:s.moduleOrientation,axis:'depth',panelAzimuth:s.azimuth,panelTilt:s.tilt,frontHeight:s.frontHeight,reserveShadow:true,autoTiers:true,tiers:1,panelsPerRack:s.layoutMode==='continuous'?0:s.panelsPerRack,stairRise:s.stairRise,maxPostHeight:10,roofTilt:0});}catch(e){errors.push(e.message);continue;}
  const frame=plan.structure.frame,world=([x,y,z])=>{const bx=x*frame.u[0]+y*frame.v[0],by=x*frame.u[1]+y*frame.v[1];return [frame.origin[0]+bx*frame.ex[0]+by*frame.ey[0],frame.origin[1]+bx*frame.ex[1]+by*frame.ey[1],z]};
  const kept=plan.panels.filter(p=>{const keep=withinOriginal(p,design.polygons,.5);if(!keep)clipped++;return keep;});panels.push(...kept.map(p=>({...p,points3:p.points3.map(world),building:index})));
  const active=new Set(kept.map(p=>p.tier));rows.push(...plan.structure.packing.rows.filter(r=>active.has(r.row-1)).map(r=>({...r,building:index,panels:kept.filter(p=>p.tier===r.row-1).length})));
  members.push(...plan.structure.posts.filter(m=>active.has(m.tier)).map(m=>({a:world(m.a),b:world(m.b)})));
 }
 if(!panels.length)throw Error(errors[0]||'건물 경계 안에 설치 가능한 패널이 없습니다. 시현 치수·각도·한 경사면 장수를 조정하세요.');
 // Roof-plane shadows, sun due south at altitude 30°. Height above roof only.
 const shadowScale=1/Math.tan(radians(30));for(const p of panels)shadows.push(p.points3.map(([x,y,z])=>[x,y+z*shadowScale]));
 return {settings:s,polygons:design.polygons,working,panels,shadows,members,rows,kw:panels.length*design.moduleWatts/1000,clipped,maxHeight:Math.max(...panels.flatMap(p=>p.points3.map(q=>q[2]))),moduleWatts:design.moduleWatts,assumedHeight:design.assumedHeight,note:'에너지설계 음영 배치 엔진 · 원본 건물 경계 0.5m 이격 · 겨울 남중고도 30° 음영 간격 적용. 시현 치수는 원본 좌표를 변경하지 않습니다.'};
}
