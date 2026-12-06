import {sequenceLines} from './exercise.js';

export function sideRows(action) {
  const cues=(action.cues?.length?action.cues:sequenceLines(action.sequence||'').filter(line=>line.beat!==null).map(line=>({beat:line.beat,text:line.text})))||[];
  return cues.map(c=>({beat:c.beat,text:c.text,station_id:c.station_id||''})).sort((a,b)=>a.beat-b.beat);
}

export function sideExtra(action) {
  return sequenceLines(action.sequence||'').filter(line=>line.beat===null).map(line=>line.text).join('\n');
}

export function sideSequence(cues,extra='') {
  return [...cues].sort((a,b)=>a.beat-b.beat).map(c=>`${c.beat+1} ${c.text}`).concat(extra.trim()?extra.trim().split(/\r?\n/):[]).join('\n');
}

export function sidePreview(action,stations) {
  const first=sideRows(action)[0];
  if(!first)return sideExtra(action).split('\n')[0]||'Noch keine Schritte erfasst';
  const place=stations.find(s=>s.id===first.station_id)?.name;
  return `${first.beat+1} ${first.text}${place?` · ${place}`:''}`;
}
