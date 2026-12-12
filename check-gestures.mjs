import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('./tree.html',import.meta.url),'utf8');
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const source='let flurryStart=-Infinity;'+section('function letItSnow(', 'function drawFlurry(')+section('function classify(','function stopCamera()');
assert.ok(source.length>2000);
const env={
 Math, max:Math.max, min:Math.min, clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),
 video:{videoWidth:640,videoHeight:480},scene:'tree',statusText:{},help:{},album:{},viewer:{open:false,close(){this.open=false}},
 photos:[1,2], scatter:false, candidate:'',stable:'', armed:false,since:0,openingGift:false,activeBox:0,
 pointers:new Map(),toast:()=>snowfalls++,vx:0,vy:0,randomInt:()=>2,
 toggle(on){env.scatter=on;switches.push(on)},steer(x,y){turns.push([x,y])},unwrap(){opens++;env.viewer.open=true}
};
let snowfalls=0,switches=[],turns=[],opens=0,time=0;
runInNewContext(source,env);
// Local coordinates in units of palm length. Rotate and mirror the whole hand.
function hand(name,dx=0,dy=0,angle=0,mirror=1){
 const p=[[0,0],[-.24,-.26],[-.51,-.5],[-.77,-.69],[-.94,-.8]];
 const extended={point:1,two:2,three:3,open:4,fist:0,pinch:4,joined:4}[name];
 for(let i=0;i<4;i++){
  const x=[-.4,-.12,.15,.39][i],y=[-.89,-1,-.92,-.78][i];
  const h=[.83,.93,.85,.63][i],slant=name==='joined'?0:[-.22,-.04,.16,.38][i];
  p.push([x,y]);
  if(i<extended){
   for(let k of [.43,.75,1])p.push([x+slant*h*k,y-h*k]);
  }else p.push([x,y-.26],[x+.08,y-.08],[x+.05,y+.18]);
 }
 if(name==='joined')p[4]=[-.51,-.75];
 if(name==='pinch'){p[8]=[-.58,-1.19];p[7]=[-.69,-1.34];p[4]=[-.65,-1.17]}
 const c=Math.cos(angle),s=Math.sin(angle);
 return p.map(([x,y])=>({x:.5+dx+.109*mirror*(x*c-y*s),y:.55+dy+.109*640/480*(x*s+y*c)}));
}
for(const rot of [0,.6,-1,1.57,2.2,3.14])for(const m of [1,-1]){
 for(const name of ['point','open','fist','pinch'])assert.equal(env.classify(hand(name,0,0,rot,m),4/3),name);
 for(const name of ['two','three','joined'])assert.notEqual(env.classify(hand(name,0,0,rot,m),4/3),'open');
}
function show(key,n=1,x=0,y=0,interval=70){
 for(let i=0;i<n;i++)env.interpret(key?hand(key,x,y):null,time+=interval)
}
show('point',5);show('point',3,.05,.1);
assert.ok(turns.some(([x])=>x<0));assert.ok(turns.every(([,y])=>y===0));
for(let i=0;i<8;i++){show('open',5);show('point',3);show('three',8)}
assert.deepEqual(switches,[]);
show('open',7);assert.deepEqual(switches,[true]);
turns=[];show('open',6,.002,-.001);assert.equal(turns.length,0);
show('open',3,.06,.05);assert.ok(turns.some(([x,y])=>x<0&&y>0));
show('three',4,.1,.07);assert.equal(env.stable,'open');
show('fist',4);show('open',7);assert.deepEqual(switches,[true]);
turns=[];show(null);show('open',3,-.12,.105);assert.equal(turns.length,0);
show('point',5);show('point',3,.04,-.08);assert.ok(turns.some(([x,y])=>x<0&&y<0));
show('fist',9);assert.deepEqual(switches,[true,false]);
show('pinch',6);show(null,4);show('point',4);assert.equal(opens,0);
show('pinch',6);show('open',11);assert.equal(opens,1);assert.equal(env.scatter,false);
show('pinch',6);show('point',7);assert.equal(opens,2);
show('fist',8);assert.equal(env.viewer.open,false);
show('open',3,0,0,225);assert.equal(env.scatter,false);
show('open',2,0,0,400);assert.equal(env.scatter,false);
console.log('Passed pose, orientation, short and partial spreads, palm control, jitter, re-entry, pinch, fist and slow-frame checks.');

function loop({direction=1,n=20,r=.112,span=1,key='point',gap=false}={}){
 for(let i=0;i<=n;i++){
  const theta=direction*2*Math.PI*span*i/n;
  show(gap&&i===n/2?null:key,1,r*.75*Math.cos(theta)+.003*Math.sin(9*i),r*Math.sin(theta))
 }
}
assert.equal(snowfalls,0);
for(let i=0;i<48;i++)show('point',1,.14*Math.sin(i*.4),.004*Math.cos(i*.4));
loop({r:.024});show(null,4);loop({span:.5});show(null,4);loop({gap:true});
assert.equal(snowfalls,0);
show(null,4);loop();assert.equal(snowfalls,1);
loop();assert.equal(snowfalls,1); // do not stack snow storms
time+=8100;loop({key:'open'});assert.equal(snowfalls,1);assert.ok(env.scatter);
show('point',4);loop({n:12,direction:-1});
assert.equal(snowfalls,2);assert.ok(env.scatter);assert.equal(opens,2);
time+=8100;env.viewer.open=true;loop();env.viewer.open=false;
env.help.open=true;loop();env.help.open=false;assert.equal(snowfalls,2);
loop({n:32});assert.equal(snowfalls,3);
console.log('Passed clockwise and counterclockwise circles, arcs, jitter, interrupted gestures, cooldown, dialogs and palm motion.');
