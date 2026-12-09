import {structurePlan} from './engine/structure-plan.mjs';
import {fits,bounds} from './engine/pv-layout.mjs';
const radians=d=>d*Math.PI/180;
export function dimensions(polygons){const b=bounds(polygons);return {width:b.right-b.left,depth:b.top-b.bottom,cx:(b.left+b.right)/2,cy:(b.bottom+b.top)/2};}
export function defaults(design){const d=dimensions(design.polygons);return {width:d.width,depth:d.depth,areaAngle:0,azimuth:180,tilt:15,layoutMode:'continuous',moduleOrientation:'portrait',panelsPerRack:2,stairRise:.3,frontHeight:.5,camera:35,shadow:true,...design.defaultSettings};}
function withinOriginal(panel,polygons,setback){const a=panel.points[0],b=panel.points[1],d=panel.points[3],w=Math.hypot(b[0]-a[0],b[1]-a[1]),h=Math.hypot(d[0]-a[0],d[1]-a[1]),u=[(b[0]-a[0])/w,(b[1]-a[1])/w],v=[(d[0]-a[0])/h,(d[1]-a[1])/h];return polygons.some(poly=>fits(poly.map(r=>r.map(p=>[(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1],(p[0]-a[0])*v[0]+(p[1]-a[1])*v[1]])),[0,0,w,h],setback));}
// Fill the actual boundary with individual modules; a single inscribed
// rectangle must not discard the long tapered ends of an API building.
function maximumContinuous(poly,design,s){
 const az=radians(s.azimuth),u=[-Math.cos(az),Math.sin(az)],v=[-Math.sin(az),-Math.cos(az)],to=([x,y])=>[x*u[0]+y*u[1],x*v[0]+y*v[1]],back=([x,y])=>[x*u[0]+y*v[0],x*u[1]+y*v[1]],local=poly.map(r=>r.map(to)),box=bounds([local]);let best=null;
 for(const orientation of ['portrait','landscape']){const w=orientation==='portrait'?(design.moduleWidthMeters||1.303):2.384,l=orientation==='portrait'?2.384:(design.moduleWidthMeters||1.303),h=l*Math.cos(radians(s.tilt)),px=w+.02,py=h+.02*Math.cos(radians(s.tilt));
 for(let iy=0;iy<12;iy++)for(let ix=0;ix<12;ix++){const panels=[],startY=box.bottom+.5+iy*py/12;for(let y=startY;y+h<=box.top-.5+1e-8;y+=py)for(let x=box.left+.5+ix*px/12;x+w<=box.right-.5+1e-8;x+=px){if(fits(local,[x,y,w,h],.5)){const pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],z=q=>s.frontHeight+(design.stackHeight??.175)+(q[1]-startY)*Math.tan(radians(s.tilt));panels.push({points:pts.map(back),points3:pts.map(q=>[...back(q),z(q)]),tier:0,roof:0,face:0});}}if(!best||panels.length>best.panels.length)best={panels,orientation};}
 }
 if(!best?.panels.length)throw Error('현재 각도에서 경계 안에 배치할 수 없습니다.');
 return {...best,worldCoordinates:true,structure:{packing:{rows:[{row:1,panels:best.panels.length,frontPost_m:s.frontHeight,rearPost_m:Math.max(...best.panels.flatMap(p=>p.points3.map(q=>q[2])))}]},posts:[]}};
}
export function simulate(design,values){
 const base=dimensions(design.polygons),s={...defaults(design),...values,width:base.width,depth:base.depth,areaAngle:0};
 for(const [key,min,max]of [['width',base.width*.5,base.width*1.5],['depth',base.depth*.5,base.depth*1.5],['areaAngle',-180,180],['azimuth',0,360],['tilt',0,45],['frontHeight',0,3],['stairRise',.01,2],['panelsPerRack',1,8]])if(!Number.isFinite(s[key])||s[key]<min-1e-8||s[key]>max+1e-8)throw Error('시현 치수와 각도의 입력 범위를 확인하세요.');
 if(!Number.isInteger(s.panelsPerRack))throw Error('한 경사면 장수는 정수로 입력하세요.');
 const working=design.polygons;
 const panels=[],shadows=[],members=[],rows=[];let clipped=0,errors=[];
 for(const [index,poly]of working.entries()){
  let ring=poly[0].slice(0,-1);let longest=0;for(let i=1;i<ring.length;i++)if(Math.hypot(...ring[(i+1)%ring.length].map((x,j)=>x-ring[i][j]))>Math.hypot(...ring[(longest+1)%ring.length].map((x,j)=>x-ring[longest][j])))longest=i;ring=[...ring.slice(longest),...ring.slice(0,longest)];
  let plan;try{if(s.layoutMode==='continuous'){plan=maximumContinuous(poly,design,s);}else{for(const moduleOrientation of ['portrait','landscape'])for(let rack=1;rack<=8;rack++){let candidate;try{candidate=structurePlan({points:ring,holes:poly.slice(1).map(r=>r.slice(0,-1)),source:'api'},{width:design.moduleWidthMeters||1.303,length:2.384,watts:design.moduleWatts,gap:.02,setback:.5},{layoutAlgorithm:'shadow-pack-v3',layoutMode:s.layoutMode,moduleOrientation,axis:'depth',panelAzimuth:s.azimuth,panelTilt:s.tilt,frontHeight:s.frontHeight,reserveShadow:true,autoTiers:true,tiers:1,panelsPerRack:rack,stairRise:s.stairRise,roofTilt:0});}catch{continue}const kept=candidate.panels.filter(p=>withinOriginal(p,design.polygons,.5)).length;if(!plan||kept>plan.keptCount)plan={...candidate,keptCount:kept};}if(!plan)throw Error('현재 각도에서 음영 간격을 확보한 배치가 없습니다.');}}catch(e){errors.push(e.message);continue;}
  const frame=plan.structure.frame,world=([x,y,z])=>{if(plan.worldCoordinates)return [x,y,z];const bx=x*frame.u[0]+y*frame.v[0],by=x*frame.u[1]+y*frame.v[1];return [frame.origin[0]+bx*frame.ex[0]+by*frame.ey[0],frame.origin[1]+bx*frame.ex[1]+by*frame.ey[1],z]};
  const kept=plan.panels.filter(p=>{const keep=withinOriginal(p,design.polygons,.5);if(!keep)clipped++;return keep;});panels.push(...kept.map(p=>({...p,points3:p.points3.map(world),building:index})));
  const active=new Set(kept.map(p=>p.tier));rows.push(...plan.structure.packing.rows.filter(r=>active.has(r.row-1)).map(r=>({...r,building:index,panels:kept.filter(p=>p.tier===r.row-1).length})));
  members.push(...plan.structure.posts.filter(m=>active.has(m.tier)).map(m=>({a:world(m.a),b:world(m.b)})));
 }
 if(!panels.length)throw Error(errors[0]||'건물 경계 안에 설치 가능한 패널이 없습니다. 시현 치수·각도·한 경사면 장수를 조정하세요.');
 // Roof-plane shadows, sun due south at altitude 30°. Height above roof only.
 const shadowScale=1/Math.tan(radians(30));for(const p of panels)shadows.push(p.points3.map(([x,y,z])=>[x,y+z*shadowScale]));
 return {settings:s,polygons:design.polygons,working,panels,shadows,members,rows,kw:panels.length*design.moduleWatts/1000,clipped,maxHeight:Math.max(...panels.flatMap(p=>p.points3.map(q=>q[2]))),moduleWatts:design.moduleWatts,assumedHeight:design.assumedHeight,note:'에너지설계 음영 배치 엔진 · 원본 건물 경계 0.5m 이격 · 겨울 남중고도 30° 음영 간격 적용. 각도별 최대 자동배치 · 원본 건물 좌표 고정.'};
}
