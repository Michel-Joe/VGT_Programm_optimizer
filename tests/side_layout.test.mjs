import test from 'node:test';
import assert from 'node:assert/strict';
import {sideRows,sideExtra,sideSequence,sidePreview} from '../static/sidepost.js';
import {moveStations,alignStations,stationsInRect} from '../static/layout_selection.js';
import {overviewView,peopleViewNew} from '../static/overview.js';

test('structured side cues keep order, locations and legacy free text',()=>{
  const a={sequence:'1 Landung\nEin freier Hinweis',cues:[{beat:2,text:'Rolle',station_id:'box'},{beat:0,text:'Landung',station_id:'mat'}]};
  assert.deepEqual(sideRows(a).map(c=>c.beat),[0,2]);
  assert.equal(sideExtra(a),'Ein freier Hinweis');
  assert.equal(sideSequence(a.cues,sideExtra(a)),'1 Landung\n3 Rolle\nEin freier Hinweis');
  assert.equal(sidePreview(a,[{id:'mat',name:'Matte 12'}]),'1 Landung · Matte 12');
  assert.equal(sideRows({sequence:'1 Alte Landung\n2 Weiterlaufen',cues:[]}).length,2);
});

test('group movement preserves spacing and clamps as one group',()=>{
  const p={floor:{width:10,height:8},stations:[{id:'a',x:2,y:2},{id:'b',x:5,y:3},{id:'c',x:7,y:7}]};
  moveStations(p,['a','b'],10,10);
  assert.deepEqual(p.stations.map(s=>[s.x,s.y]),[[7,7],[10,8],[7,7]]);
  assert.equal(p.stations[1].x-p.stations[0].x,3);
  assert.deepEqual(stationsInRect(p,6,6,9,8),['a','c']);
});

test('aligning uses average center on the requested axis only',()=>{
  const p={floor:{width:12,height:10},stations:[{id:'a',x:2,y:2},{id:'b',x:6,y:4},{id:'c',x:8,y:6}]};
  assert.equal(alignStations(p,['a','b'],'horizontal'),true);
  assert.deepEqual(p.stations.map(s=>[s.x,s.y]),[[2,3],[6,3],[8,6]]);
  assert.equal(alignStations(p,['a','b'],'vertical'),true);
  assert.deepEqual(p.stations.map(s=>[s.x,s.y]),[[4,3],[4,3],[8,6]]);
  assert.equal(alignStations(p,['a'],'vertical'),false);
});

test('rotated equipment footprint cannot cross the hall boundary',()=>{
  const p={floor:{width:10,height:8},stations:[{id:'mat',kind:'mat_thin',x:9,y:4,width:2,depth:1,rotation:0}]};
  moveStations(p,['mat'],5,0);assert.equal(p.stations[0].x,9);
  p.stations[0].rotation=90;moveStations(p,['mat'],5,0);assert.equal(p.stations[0].x,9.5);
});

test('side post stays compact in overview and complete in personal view',()=>{
  const p={name:'Probe',music:{offset:0},sections:[{id:'s',name:'Teil',beats:16,bpm:60}],stations:[{id:'mat',name:'Matte 12'}],people:[{id:'p',name:'Anna',frames:[{beat:0,x:1,y:1,transition:'hold'}]}],actions:[{id:'a',title:'Abgang',kind:'side',section_id:'s',start:8,length:4,people:['p'],leader_id:'',station_id:'mat',sequence:'1 Landung\n2 Hände',cues:[{beat:0,text:'Landung',station_id:'mat'},{beat:1,text:'Hände'}],note:'',assignments:[{person_id:'p',station_id:'mat',offset:0}]}]};
  const state={project:p,beat:8,person:'',playing:false};
  const btn=(_action,label)=>`<button>${label}</button>`,opts=()=>'';
  const overview=overviewView(state,{btn,icon:()=>'',personOptions:opts});
  assert.match(overview,/side-compact/);assert.doesNotMatch(overview,/exercise-card side/);
  assert.match(overview,/Matte 12/);
  const personal=peopleViewNew(state,{btn,personOptions:opts});
  assert.match(personal,/2<\/b><span>Hände/);assert.match(personal,/Matte 12/);
});
