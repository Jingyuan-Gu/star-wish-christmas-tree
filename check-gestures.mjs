import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('./tree.html',import.meta.url),'utf8');
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const source=section('function letItSnow(', 'function drawFlurry(')+section('function classify(','function stopCamera()');
assert.ok(source.length>2000);
const env={
 Math, max:Math.max, min:Math.min, clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),
 video:{videoWidth:640,videoHeight:480},scene:'tree',statusText:{},help:{},album:{},viewer:{open:false,close(){this.open=false}},
 photos:[1,2], scatter:false, candidate:'',stable:'', armed:false,since:0,openingGift:false,activeBox:0,
 // Count starts of the animation even when there is no notification.
 get flurryStart(){return lastSnow},
 set flurryStart(now){lastSnow=now;snowfalls++},
 pointers:new Map(),toast:message=>assert.fail('Unexpected toast: '+message),vx:0,vy:0,randomInt:()=>2,
 toggle(on){env.scatter=on;switches.push(on)},steer(x,y){turns.push([x,y])},unwrap(){opens++;env.viewer.open=true}
};
let lastSnow=-Infinity,snowfalls=0,switches=[],turns=[],opens=0,time=0;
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
 assert.equal(env.classify(hand('two',0,0,rot,m),4/3),'wave');
 for(const name of ['three','joined'])assert.notEqual(env.classify(hand(name,0,0,rot,m),4/3),'open');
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

function wave(direction=1,interval=70,key='two'){
 for(const x of [0,.023,.052,.033,.004])show(key,1,x*direction,0,interval)
}
assert.equal(snowfalls,0);
turns=[];
show('two',10);
assert.equal(env.statusText.textContent,'左右晃动下雪');
for(let i=0;i<40;i++)show('two',1,.006*Math.sin(i),.08*Math.cos(i));
show(null);for(let i=0;i<10;i++)show('two',1,i*.015);
show(null);show('two',5);show('two',1,.09);show('two',5);
assert.equal(turns.length,0);
for(const gap of [null,'fist','pinch','open']){
 show(null);show('two',3);show('two',1,.045);show(gap);show('two',1,.047);show('two',4)
}
show(null);show('two',3);show('two',1,.05);show('two',1,.056,0,350);show('two',3);
show(null);wave(1,70,'point');
for(let i=0;i<=24;i++)show('point',1,.09*Math.cos(i*Math.PI/12),.12*Math.sin(i*Math.PI/12));
assert.equal(snowfalls,0);
wave();assert.equal(snowfalls,1);assert.equal(env.scatter,false);
assert.equal(env.statusText.textContent,'正在下雪');
wave(-1);assert.equal(snowfalls,1);
time+=8100;wave(-1,180);assert.equal(snowfalls,2);
time+=8100;show('open',8);wave(1,70,'open');assert.equal(snowfalls,2);
assert.ok(env.scatter);turns=[];
wave(-1);assert.equal(snowfalls,3);assert.ok(env.scatter);
assert.equal(turns.length,0);assert.equal(opens,2);
time+=8100;
for(const dialog of [env.viewer,env.album,env.help]){
 dialog.open=true;wave();dialog.open=false
}
env.pointers.set(1,{});wave();env.pointers.clear();
env.openingGift=true;wave();env.openingGift=false;
assert.equal(snowfalls,3);
show('two',2);show('two',1,.04);show('point',1,.045);show('two',1,.052);show('two',1,0);
assert.equal(snowfalls,4);
for(const ratio of [.75,4/3,16/9]){
 env.video.videoWidth=480*ratio;
 for(const mirror of [-1,1])for(const scale of [.65,1.55]){
  time+=8100;
  const before=snowfalls;
  for(const x of [0,.035,.07,.041,0]){
   const pts=hand('two',x,0,.36,mirror).map(p=>({x:.5+(p.x-.5)*scale*4/3/ratio,y:.55+(p.y-.55)*scale}));
   env.interpret(pts,time+=80)
  }
  assert.equal(snowfalls,before+1)
 }
}
// Touch and mouse continue to use circles independently of camera poses.
for(const sign of [1,-1]){
 time+=8100;
 const before=snowfalls,path=[];
 for(let i=0;i<=24;i++){
  const a=sign*i*Math.PI/12;
  env.traceCircle(path,.5+.12*Math.cos(a),.5+.12*Math.sin(a),time+=40)
 }
 assert.equal(snowfalls,before+1)
}
console.log('Passed two-finger waves, direction, hand size, frame rate, pose isolation, interruptions, cooldown, dialogs and pointer circles.');
