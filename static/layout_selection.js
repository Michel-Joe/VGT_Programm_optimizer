import {sizes} from './equipment.js';
const round=n=>Math.round(n*10)/10;
function boundedDelta(wanted,min,max){
  const lower=Math.ceil((min-1e-8)*10)/10,upper=Math.floor((max+1e-8)*10)/10;
  return lower<=upper?Math.max(lower,Math.min(round(wanted),upper)):0;
}
function extent(s){
  const [defaultWidth,defaultDepth]=sizes[s.kind]||[0,0],w=s.width||defaultWidth,d=s.depth||defaultDepth,r=(s.rotation||0)*Math.PI/180;
  return {x:(Math.abs(Math.cos(r))*w+Math.abs(Math.sin(r))*d)/2,
    y:(Math.abs(Math.sin(r))*w+Math.abs(Math.cos(r))*d)/2};
}

export function selectedStations(project,ids) {
  return project.stations.filter(s=>ids.includes(s.id));
}

export function moveStations(project,ids,dx,dy) {
  const stations=selectedStations(project,ids);
  if(!stations.length)return {dx:0,dy:0};
  const minDx=Math.max(...stations.map(s=>extent(s).x-s.x)),maxDx=Math.min(...stations.map(s=>project.floor.width-extent(s).x-s.x));
  const minDy=Math.max(...stations.map(s=>extent(s).y-s.y)),maxDy=Math.min(...stations.map(s=>project.floor.height-extent(s).y-s.y));
  dx=minDx<=maxDx?boundedDelta(dx,minDx,maxDx):0;
  dy=minDy<=maxDy?boundedDelta(dy,minDy,maxDy):0;
  for(const s of stations){s.x=round(s.x+dx);s.y=round(s.y+dy);}
  return {dx,dy};
}

export function alignStations(project,ids,axis) {
  const stations=selectedStations(project,ids);
  if(stations.length<2)return false;
  const key=axis==='horizontal'?'y':'x';
  const limit=key==='x'?project.floor.width:project.floor.height;
  const margin=Math.max(...stations.map(s=>extent(s)[key]));
  const lower=Math.ceil((margin-1e-8)*10)/10,upper=Math.floor((limit-margin+1e-8)*10)/10;
  if(lower>upper)return false;
  const value=Math.max(lower,Math.min(round(stations.reduce((sum,s)=>sum+s[key],0)/stations.length),upper));
  for(const s of stations)s[key]=value;
  return true;
}

export function stationsInRect(project,x1,y1,x2,y2) {
  const left=Math.min(x1,x2),right=Math.max(x1,x2),top=Math.min(y1,y2),bottom=Math.max(y1,y2);
  return project.stations.filter(s=>s.x>=left&&s.x<=right&&s.y>=top&&s.y<=bottom).map(s=>s.id);
}
