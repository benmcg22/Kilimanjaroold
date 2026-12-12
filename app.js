/* Operation Kilimanjaro tracker. Static app: no build step, no server.
   Logs live in this phone's localStorage. See README for backup options. */
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});}
(function(){
fetch('data/program.json').then(function(r){if(!r.ok)throw new Error('load');return r.json();}).then(start).catch(function(){
  document.getElementById('app').innerHTML='<p style="padding:24px">Could not load the program data. Check your connection and reload.</p>';
});
function start(P){
var W=P.weeks, TPL=P.strength_session_templates, TRV=P.travel_module.templates;
var START=new Date(2027,0,4), TREK=new Date(2028,4,15), DAYMS=86400000;
var DN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
var DFULL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
var PHN={P1:'Rebuild',P2:'Build',P3:'Trek specific',P4:'Peak',TAPER:'Taper',TREK:'Trek'};
var KEY='uhuru_v1';

function defaults(){return {days:{},weights:[],wm:{},travel:false,theme:'dark',hrmax:'',updated:0,lastFile:0};}
function load(){try{var r=localStorage.getItem(KEY);if(r){var o=JSON.parse(r);var d=defaults();for(var k in o)d[k]=o[k];return d;}}catch(e){}return defaults();}
var S=load();
(function(){if(!S.wm)S.wm={};(S.weights||[]).forEach(function(e){var n=Math.floor((new Date(e.d+'T00:00:00')-START)/(7*86400000))+1;n=Math.max(1,Math.min(72,n));if(!S.wm[n])S.wm[n]={};if(!S.wm[n].weight)S.wm[n].weight=e.w;if(e.waist&&!S.wm[n].waist)S.wm[n].waist=e.waist;});S.weights=[];})();
function save(){try{S.updated=Date.now();localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}queuePush();}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function iso(d){var m=d.getMonth()+1,x=d.getDate();return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(x<10?'0':'')+x;}
function dateOf(w,d){return new Date(2027,0,4+(w-1)*7+d);}
function fmt(d){return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});}
function fmtS(d){return d.toLocaleDateString('en-US',{month:'short',day:'numeric'});}
function rec(key){var r=S.days[key];if(!r){r=S.days[key]={sup:{},meal:{},sets:{},loads:{},done:false,sweat:false};}return r;}

var today=new Date();today.setHours(0,0,0,0);
var off=Math.round((today-START)/DAYMS);
var cw,cd;
if(off<0){cw=1;cd=(today.getDay()+6)%7;}else if(off>=72*7){cw=72;cd=0;}else{cw=Math.floor(off/7)+1;cd=off%7;}
var V={tab:'ops',week:cw,day:cd,sw:cw,metric:'weight',reset:false};
var TODAYKEY=iso(today);

/* ---------- data: meals and supplements ---------- */
var MEALS=[
 {id:'bf',name:'Breakfast',time:'8:00',split:.22,txt:['Shake: 40 g rolled oats, 240 ml 2% milk, grass-fed whey isolate','28 g pecans and 1 serving raisins'],add:[]},
 {id:'ln',name:'Lunch',time:'12:30–1:00',split:.28,txt:['Batch meal: 90:10 beef with cooled white rice, or chicken with sweet potato and mixed veg'],add:['Add: 2–3 cups cooked rice or potato, olive oil']},
 {id:'dn',name:'Dinner',time:'6:30–7:00',split:.28,txt:['Second batch meal, same rotation, anti-inflammatory spices','9:00 PM: 1 square 72% dark chocolate'],add:['Add after training: shake with 30–40 g protein, 60–100 g carbs','Add at bedtime: Greek yogurt or cottage cheese, honey, nuts']}
];
var PERIODS=[
 {meal:'bf',label:'Morning stack'},
 {meal:'ln',label:'Afternoon stack'},
 {meal:'dn',label:'Evening stack'}];
var SUPS=[
 {id:'salt',m:'bf',t:'7:00',n:'Sea salt',d:'With the morning water'},
 {id:'am1',m:'bf',t:'7:00',n:'Perfect Aminos',d:'Waking dose'},
 {id:'nad',m:'bf',t:'7:00–7:30',n:'Liposomal NAD+ and glutathione',d:'Fasted, before breakfast'},
 {id:'im8',m:'bf',t:'8:00',n:'IM8 Daily Ultimate Essentials',d:'With breakfast fats'},
 {id:'col',m:'bf',t:'8:00',n:'Collagen peptides',d:'Daily baseline'},
 {id:'caf',m:'bf',t:'9:00',n:'Coffee with plain water',d:'Opens 90 min after waking'},
 {id:'tud',m:'ln',t:'12:30',n:'TUDCA',d:'With food. Confirm with your doctor'},
 {id:'cre',m:'ln',t:'2:30',n:'Creatine HMB',d:'Daily baseline, pre-training'},
 {id:'am2',m:'ln',t:'2:30',n:'Perfect Aminos',d:'Pre-training dose'},
 {id:'hon',m:'ln',t:'2:30',n:'Honey water',d:'Before training or SweatHouz',c:1},
 {id:'gl',m:'dn',t:'9:00',n:'Blue-light glasses on',d:'Wind-down'},
 {id:'mg',m:'dn',t:'9:30',n:'Magnesium glycinate',d:'30–60 min before sleep'}];

/* ---------- helpers ---------- */
function wk(){return W[V.week-1];}
function dayObj(){return wk().days[V.day];}
function dkey(){return iso(dateOf(V.week,V.day));}
function isTrain(d,i,wn){var r=S.days[iso(dateOf(wn||V.week,i))];return d.type!=='rest'||!!(r&&r.sweat);}
function activeSups(d,i,wn){var t=isTrain(d,i,wn);return SUPS.filter(function(s){return !s.c||t;});}
function progress(){
  var d=dayObj(),r=rec(dkey()),a=activeSups(d,V.day),done=0,tot=a.length+MEALS.length+1;
  a.forEach(function(s){if(r.sup[s.id])done++;});
  MEALS.forEach(function(m){if(r.meal[m.id])done++;});
  if(r.done)done++;
  return {done:done,tot:tot,p:tot?done/tot:0};
}
function adjSets(b,i,w){var s=b.sets;if(w.is_deload)s=Math.max(1,Math.round(s*.6));else if(w.mesocycle_week===3&&i<2)s+=1;return s;}
function restTxt(s){return s<60?s+' s':(+(s/60).toFixed(1))+' min';}
function typeMark(d){return d.type==='strength'?'S':d.type==='z2'?'Z2':d.type==='ruck'?'R':'–';}
function z2hr(){var h=parseFloat(S.hrmax);if(!h||h<100)return '';return Math.round(h*.6)+'–'+Math.round(h*.7)+' bpm';}
function dayTitle(d){
  if(d.type==='strength')return TPL[d.session_id].name;
  if(d.type==='rest')return 'Recovery day';
  return d.label;
}

/* ---------- views ---------- */
function ring(p){var c=2*Math.PI*30;return '<svg class="ring" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="30" class="rbg"/><circle cx="38" cy="38" r="30" class="rfg" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+(c*(1-p)).toFixed(1)+'" transform="rotate(-90 38 38)"/><text x="38" y="43" text-anchor="middle" class="rt">'+Math.round(p*100)+'%</text></svg>';}

function header(){
  var w=V.tab==='week'?W[V.sw-1]:wk(),tdays=Math.ceil((TREK-today)/DAYMS);
  var tm=tdays>0?'<b>'+tdays+'</b><span>days to summit</span>':'<b>Go</b><span>trek is on</span>';
  return '<header class="hd"><div class="hrow"><div class="brand">'+
   '<svg class="crest" viewBox="0 0 40 46" aria-hidden="true"><path class="sh" d="M20 2l16 6v14c0 10-7 17-16 22C11 39 4 32 4 22V8z"/><path class="mt" d="M9 30l7-12 4 6 4-8 7 14z"/><path class="sn" d="M24 16l-2.4 4 2.4-1 2.2 1.2z"/><path class="st" d="M20 6.5l1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.3-2.3 1.3.5-2.6-1.9-1.8 2.6-.3z"/><path class="ch" d="M13 34l7 4 7-4"/></svg>'+
   '<div><div class="opl">Operation</div><div class="logo">Kilimanjaro</div></div></div><div class="tm">'+tm+'</div></div>'+
   '<div class="hud"><span class="dot"></span><span>Week '+w.week+' of 72</span><span class="ph '+w.phase+'">'+esc(PHN[w.phase])+'</span>'+(S.travel?'<span class="ph P2">Travel mode</span>':'')+'</div></header>';
}

function strip(){
  var w=wk(),h='<div class="wnav"><button data-a="wk" data-d="-1"'+(V.week<=1?' disabled':'')+' aria-label="Previous week">Prev</button><span>'+fmtS(dateOf(V.week,0))+' to '+fmtS(dateOf(V.week,6))+(w.is_deload?'  Deload':'')+'</span><button data-a="wk" data-d="1"'+(V.week>=72?' disabled':'')+' aria-label="Next week">Next</button></div><div class="strip">';
  w.days.forEach(function(d,i){
    var k=iso(dateOf(V.week,i));
    var rr=S.days[k];
    h+='<button class="dy'+(i===V.day?' on':'')+(k===TODAYKEY?' td':'')+(rr&&rr.sweat?' sh':'')+'" data-a="day" data-i="'+i+'"><small>'+DN[i]+'</small><b>'+dateOf(V.week,i).getDate()+'</b><i>'+typeMark(d)+'</i></button>';
  });
  return h+'</div>';
}

function exRows(blocks,w,adj){
  var r=rec(dkey());
  return blocks.map(function(b,i){
    var n=adj?adjSets(b,i,w):b.sets,btns='';
    for(var s=1;s<=n;s++){var k=b.exercise_id+'-'+s;btns+='<button class="setb'+(r.sets[k]?' on':'')+'" data-a="set" data-k="'+k+'" aria-label="Set '+s+'">'+s+'</button>';}
    return '<div class="ex"><div class="exh"><span class="exn">'+(b.ss?'<span class="ssl">'+esc(b.ss)+'</span>':'')+esc(b.name)+'</span><span class="exr">'+n+' × '+esc(b.reps)+'</span></div>'+
     '<div class="exm">Tempo '+esc(b.tempo)+', '+(b.rest_s===0&&b.ss?'straight into the next move':'rest '+restTxt(b.rest_s))+(b.notes?'. '+esc(b.notes):'')+'</div>'+
     '<div class="exs">'+btns+'<input class="ld" inputmode="decimal" placeholder="lb" aria-label="Load in pounds" value="'+esc(r.loads[b.exercise_id]||'')+'" data-in="load" data-k="'+b.exercise_id+'"></div></div>';
  }).join('');
}

function missionBody(){
  var d=dayObj(),w=wk(),h='',ti=S.travel&&d.travel_alternative?d.travel_alternative:null;
  var chips='';
  if(d.type==='z2'||d.type==='ruck'){
    var mins=ti&&ti.duration_min?ti.duration_min:d.duration_min;
    chips+='<span class="chip">Time <b>'+mins+' min</b></span>';
    if(d.type==='ruck'&&!ti){chips+='<span class="chip">Pack <b>'+d.load_lb+' lb</b></span><span class="chip">Vert <b>'+d.vert_ft_target.toLocaleString('en-US')+' ft</b></span>';}
    var hr=z2hr();if(hr&&(d.type==='z2'||ti))chips+='<span class="chip">Zone 2 <b>'+hr+'</b></span>';
  }
  if(d.type==='strength'&&w.rir_target!=null)chips+='<span class="chip">Reps in reserve <b>'+w.rir_target+'</b></span>';
  if(w.is_deload)chips+='<span class="chip hot">Deload week</span>';
  if(S.travel)chips+='<span class="chip trv">Hotel mode</span>';
  h+='<div class="chips">'+chips+'</div>';
  if(ti){
    var t=TRV[ti.session_id];
    h+='<p class="note"><b>'+esc(t.name)+'.</b> '+(t.equipment?'Gear: '+esc(t.equipment)+'.':'')+'</p>';
    if(t.blocks)h+=exRows(t.blocks,w,false);else h+='<p class="note">'+esc(t.params)+'</p>';
    if(ti.finisher)h+='<p class="note">Finisher: '+esc(ti.finisher)+'</p>';
    if(t.optional)h+='<p class="note">Optional: '+esc(t.optional)+'</p>';
  }else if(d.type==='strength'){
    var t2=TPL[d.session_id];
    h+='<p class="note">Warm-up: '+esc(t2.warmup)+'. About '+t2.duration_min+' min.</p>'+exRows(t2.blocks,w,true);
  }else if(d.type==='ruck'||d.type==='z2'){
    h+='<p class="note">'+esc(d.type==='ruck'?'Terrain: '+d.terrain+'. Eat 40–60 g carbs per hour past 90 min and practice trek food.':'Stay conversational. If you cannot hold a full sentence, slow down.')+(d.optional?' Optional: skip it if you are fatigued.':'')+'</p>';
  }else{
    h+='<p class="note">'+esc(d.note||TRV.REST.params)+'</p>';
  }
  return h;
}

function opsView(){
  var d=dayObj(),w=wk(),pr=progress(),r=rec(dkey()),nt=w.nutrition.day_types[d.nutrition_day_type];
  var pre=off<0?'<div class="pn warn"><div class="pt"><h2>Pre-deployment</h2><small>Starts '+fmt(START)+'</small></div><p class="note" style="margin:0">You are browsing the plan before Day 1. Check items off to test the tracker, then wipe test data in Intel before January 4.</p></div>':'';
  return header()+pre+strip()+
   '<section class="pn"><div class="msn">'+ring(pr.p)+'<div><h3>'+esc(dayTitle(d))+'</h3><p class="mono">'+DFULL[V.day]+', '+fmtS(dateOf(V.week,V.day))+'</p><p>'+pr.done+' of '+pr.tot+' objectives done</p></div></div></section>'+
   '<section class="pn"><div class="pt"><h2>Training</h2><small>'+(d.type==='rest'?'Rest':d.type==='strength'?'Strength':d.type==='z2'?'Zone 2':'Ruck')+'</small></div>'+missionBody()+
   (d.type==='rest'?'':'<button class="btn'+(r.done?' done':'')+'" data-a="done">'+(r.done?'Session complete':'Mark session complete')+'</button>')+
   '<button class="btn alt" data-a="travel">'+(S.travel?'Switch back to home plan':'Switch to travel plan')+'</button></section>'+
   '<section class="pn"><div class="pt"><h2>SweatHouz</h2><small>Contrast therapy, 1 hr</small></div><p class="note" style="margin:0">Optional on any day. It counts in your weekly debrief and trends.</p>'+
   '<button class="btn'+(r.sweat?' done':' alt')+'" data-a="sweat">'+(r.sweat?'SweatHouz logged':'Add SweatHouz session')+'</button></section>'+
   '<section class="pn"><div class="pt"><h2>Fuel target</h2><small>'+w.nutrition.surplus_kcal+' kcal surplus</small></div>'+tgtHTML(nt)+
   '<p class="note">Meals and supplements for today are in the Fuel tab.</p></section>'+
   bannerHTML();
}

function tgtHTML(nt){
  return '<div class="tgt"><div class="tg"><b>'+nt.kcal.toLocaleString('en-US')+'</b><span>kcal</span></div><div class="tg"><b>'+nt.protein_g+'</b><span>protein g</span></div><div class="tg"><b>'+nt.carbs_g+'</b><span>carbs g</span></div><div class="tg"><b>'+nt.fat_g+'</b><span>fat g</span></div></div>';
}

function fuelView(){
  var d=dayObj(),r=rec(dkey());
  var h=header()+strip()+'<section class="pn"><div class="pt"><h2>Meals and stack</h2><small>Left: food. Right: supplements</small></div>';
  PERIODS.forEach(function(p){
    var m=MEALS.filter(function(x){return x.id===p.meal;})[0];
    var sups=SUPS.filter(function(s){return s.m===p.meal;});
    var left='<div class="bc"><h3>'+m.name+'<small>'+m.time+'</small></h3>'+m.txt.map(function(x){return '<p>'+esc(x)+'</p>';}).join('')+m.add.map(function(x){return '<p class="add">'+esc(x)+'</p>';}).join('')+
      '<button class="eat'+(r.meal[m.id]?' on':'')+'" data-a="meal" data-k="'+m.id+'">'+(r.meal[m.id]?'Eaten':'Mark eaten')+'</button></div>';
    var right='<div class="bc"><h3>'+p.label+'</h3>'+sups.map(function(s){
      var off2=s.c&&!isTrain(d,V.day);
      return '<button class="sup'+(r.sup[s.id]&&!off2?' on':'')+(off2?' off':'')+'" data-a="sup" data-k="'+s.id+'"><span class="box"></span><span class="sn"><b>'+esc(s.n)+'</b><i>'+s.t+' · '+esc(off2?'Training and SweatHouz days':s.d)+'</i></span></button>';
    }).join('')+'</div>';
    h+='<div class="band">'+left+right+'</div>';
  });
  if(S.travel)h+='<p class="note">Travel tip: anchor 3–4 meals with 40–50 g protein and carry whey, creatine and bars.</p>';
  return h+'</section>';
}

function planView(){
  var h=header()+'<section class="pn"><div class="pt"><h2>Campaign plan</h2><small>72 weeks to Uhuru</small></div>';
  P.phases.forEach(function(p){h+='<p style="margin-top:7px"><span class="ph '+p.id+'">'+esc(p.name.replace(/^Phase \d: /,'').replace(/^./,function(c){return c.toUpperCase();}))+'</span> <span class="mono muted" style="font-size:12px">Wk '+esc(p.weeks)+'</span></p><p class="note" style="margin-top:2px">'+esc(p.goal)+'</p>';});
  h+='</section>';
  var last='';
  W.forEach(function(w){
    if(w.phase!==last){last=w.phase;h+='<div class="pg"><span class="ph '+w.phase+'">'+esc(PHN[w.phase])+'</span><span></span></div>';}
    h+='<button class="wk'+(w.week===cw&&off>=0?' cur':'')+'" data-a="goweek" data-w="'+w.week+'"><span class="n">'+(w.week<10?'0':'')+w.week+'</span><span><b>'+fmtS(dateOf(w.week,0))+' to '+fmtS(dateOf(w.week,6))+(w.is_deload?'<span class="tag">Deload</span>':'')+'</b><small>'+(w.events.length?esc(w.events[0]):w.days.filter(function(x){return x.type==='strength';}).length+' strength, '+w.days.filter(function(x){return x.type==='ruck';}).length+' ruck')+'</small></span><span class="w">'+w.target_bodyweight_lb+' lb</span></button>';
  });
  return h;
}

/* ---------- weekly analysis ---------- */
var LOWER=['bsquat','rdl','bss','legcurl','scalf','trapdl','legpress','wlunge','hipthrust','seatcalf','boxstep','nordic','calfboth','ecc_split','stepdown','tibraise','slcalf','packstep'];
function stepFor(id){return LOWER.indexOf(id)>=0?10:5;}
function r1(x){return Math.round(x*10)/10;}
function exWeek(id,week){
  var w=W[week-1],best=null,complete=true,found=false;
  w.days.forEach(function(d,i){
    if(d.type!=='strength')return;
    var r=S.days[iso(dateOf(week,i))];if(!r)return;
    TPL[d.session_id].blocks.forEach(function(b,j){
      if(b.exercise_id!==id)return;
      var ld=parseFloat(r.loads[id]);if(!(ld>0))return;
      var n=adjSets(b,j,w),done=0;
      for(var s=1;s<=n;s++){if(r.sets[id+'-'+s])done++;}
      found=true;if(done<n)complete=false;if(best===null||ld>best)best=ld;
    });
  });
  return found?{load:best,complete:complete}:null;
}
function wkNames(week){var m={};W[week-1].days.forEach(function(d){if(d.type==='strength')TPL[d.session_id].blocks.forEach(function(b){m[b.exercise_id]=b.name;});});return m;}
function prevFull(id,week,n){var out=[];for(var x=week-1;x>=1&&out.length<n;x--){if(W[x-1].is_deload)continue;var e=exWeek(id,x);if(e)out.push(e);}return out;}
function progList(wn){
  var w=W[wn-1],names=wkNames(wn),out=[],nx=W[wn]||null;
  Object.keys(names).forEach(function(id){
    var cur=exWeek(id,wn);if(!cur)return;
    var it={name:names[id],load:cur.load},st=stepFor(id);
    if(w.is_deload){var pv=prevFull(id,wn,1);if(!pv.length)return;it.k='hold';it.m='Deload logged. Resume at '+pv[0].load+' lb next week and keep progressing.';}
    else if(!cur.complete){it.k='hold';it.m='Hold at '+cur.load+' lb. Finish every set at target reps before adding weight.';}
    else{
      var p2=prevFull(id,wn,2),stalled=p2.length===2&&p2.every(function(e){return e.complete&&Math.abs(e.load-cur.load)<0.1;});
      if(nx&&nx.is_deload){it.k='hold';it.m='All sets done at '+cur.load+' lb. Deload next week, then go to '+(cur.load+st)+' lb.';}
      else if(stalled){it.k='stall';it.m='Same '+cur.load+' lb for 3 weeks with every set done. Jump to '+(cur.load+st)+' lb, or add 1 rep per set.';}
      else{it.k='up';it.m='Every set done. Raise to '+(cur.load+st)+' lb next week.';}
    }
    out.push(it);
  });
  var rank={stall:0,up:1,hold:2};out.sort(function(a,b){return rank[a.k]-rank[b.k];});
  return out;
}
function weekStats(wn){
  var w=W[wn-1],o={ps:0,pd:0,sp:0,sd:0,sup:[],sh:0,zp:0,zd:0};
  w.days.forEach(function(d,i){
    var r=S.days[iso(dateOf(wn,i))];
    if(d.type!=='rest'){o.ps++;if(r&&r.done)o.pd++;}
    if(d.type==='z2'){o.zp++;if(r&&r.done)o.zd++;}
    if(d.type==='strength'){TPL[d.session_id].blocks.forEach(function(b,j){var n=adjSets(b,j,w);o.sp+=n;if(r){for(var s=1;s<=n;s++){if(r.sets[b.exercise_id+'-'+s])o.sd++;}}});}
    if(r){
      if(r.sweat)o.sh++;
      var a=activeSups(d,i,wn),c=0;a.forEach(function(s){if(r.sup[s.id])c++;});
      if(c>0)o.sup.push(c/a.length);
    }
  });
  return o;
}
function mean(a){return a.length?a.reduce(function(s,x){return s+x;},0)/a.length:0;}
function ser(k,upTo){
  var a=[];
  for(var x=1;x<=upTo;x++){
    if(k==='sweat'){var c=0,any=false;for(var i=0;i<7;i++){var rr=S.days[iso(dateOf(x,i))];if(rr){any=true;if(rr.sweat)c++;}}if(any)a.push({w:x,v:c});continue;}
    var e=S.wm[x];if(!e)continue;var v=parseFloat(e[k]);if(!isNaN(v)&&e[k]!=='')a.push({w:x,v:v});
  }
  return a;
}
function baseline(s,n){var p=s.slice(0,-1).slice(-n);return p.length?mean(p.map(function(e){return e.v;})):null;}
function insights(sw){
  var o=[],adj=0,x,s;
  s=ser('weight',sw);
  if(s.length){
    var l=s[s.length-1],plan=W[l.w-1].target_bodyweight_lb,diff=r1(l.v-plan),pd=null;
    if(s.length>1){var pv=s[s.length-2];pd=r1(pv.v-W[pv.w-1].target_bodyweight_lb);}
    var last3=s.slice(-3),flat=false;
    if(last3.length===3&&l.w<=52){var vs=last3.map(function(e){return e.v;});flat=(Math.max.apply(null,vs)-Math.min.apply(null,vs))<=0.6&&(W[l.w-1].target_bodyweight_lb-W[last3[0].w-1].target_bodyweight_lb)>=0.8;}
    if(flat){o.push({l:'bad',t:'Weight stalled',m:'Flat across 3 check-ins while the plan climbs. Add 150 kcal on training days, mostly carbs, and reassess in 2 weeks.'});adj=150;}
    else if(diff<=-1&&pd!==null&&pd<=-1){o.push({l:'bad',t:'Behind plan',m:l.v+' lb against a '+plan+' lb target, and behind last check-in too. Add 150 kcal on training days.'});adj=150;}
    else if(diff<=-1){o.push({l:'warn',t:'Slightly behind plan',m:l.v+' lb against '+plan+' lb. Add 100–150 kcal if it repeats next week.'});}
    else if(diff>=1.5){o.push({l:'warn',t:'Ahead of plan',m:l.v+' lb against '+plan+' lb. Check your waist before adding more food.'});}
    else{o.push({l:'ok',t:'Weight on plan',m:l.v+' lb against a '+plan+' lb target.'});}
  }
  var wp=[];for(x=1;x<=sw;x++){var e=S.wm[x];if(e&&parseFloat(e.weight)>0&&parseFloat(e.waist)>0)wp.push({wt:parseFloat(e.weight),wa:parseFloat(e.waist)});}
  if(wp.length>=2){
    var f=wp[0],z=wp[wp.length-1],dw=z.wt-f.wt,dwa=z.wa-f.wa;
    if(dw>=5){
      if(dwa/(dw/10)>1){o.push({l:'warn',t:'Waist rising fast',m:'Up '+r1(dwa)+' in for '+r1(dw)+' lb gained. Trim the surplus by 100 kcal.'});if(adj===0)adj=-100;}
      else o.push({l:'ok',t:'Waist tracking with weight',m:'Up '+r1(dwa)+' in for '+r1(dw)+' lb gained, within the 1 in per 10 lb guide.'});
    }
  }
  s=ser('bf',sw);
  if(s.length>=2){var db=r1(s[s.length-1].v-s[0].v);
    if(db>=2&&s[s.length-1].w-s[0].w>=4)o.push({l:'warn',t:'Body fat climbing',m:'Up '+db+' points since your first entry. Hold the surplus where it is and keep protein high.'});
    else o.push({l:'ok',t:'Body fat steady',m:(db>0?'Up ':'Down ')+Math.abs(db)+' points since your first entry.'});}
  s=ser('vo2',sw);
  if(s.length>=2){
    var lv=s[s.length-1],ref=null;for(x=s.length-2;x>=0;x--){if(lv.w-s[x].w>=4){ref=s[x];break;}}
    var span=lv.w-s[0].w;
    if(ref&&lv.v-ref.v<=-1)o.push({l:'warn',t:'VO2 max down',m:'Down '+r1(ref.v-lv.v)+' since week '+ref.w+'. Check sleep, fueling and total load.'});
    else if(span>=8&&Math.abs(lv.v-s[0].v)<0.5)o.push({l:'warn',t:'VO2 max flat',m:'No change in '+span+' weeks. Add one weekly 4 x 4 min hard interval session if you are recovered, and keep zone 2 truly easy.'});
    else if(ref&&lv.v-ref.v>=1)o.push({l:'ok',t:'VO2 max improving',m:'Up '+r1(lv.v-ref.v)+' since week '+ref.w+'.'});
  }
  s=ser('rhr',sw);var b=baseline(s,4);
  if(b!==null){var lr=s[s.length-1].v;
    if(lr>=b+5)o.push({l:'bad',t:'Resting heart rate elevated',m:Math.round(lr)+' bpm against a '+Math.round(b)+' bpm baseline. Hold loads this week, swap hard work for zone 2, and sleep more.'});
    else if(lr<=b-3)o.push({l:'ok',t:'Resting heart rate falling',m:Math.round(lr)+' bpm against a '+Math.round(b)+' bpm baseline. Aerobic base is building.'});}
  s=ser('hrv',sw);b=baseline(s,4);
  if(b!==null){var lh=s[s.length-1].v;if(lh<=b*0.9)o.push({l:'warn',t:'HRV down',m:'Down '+Math.round((1-lh/b)*100)+'% from baseline. Treat this as a recovery week signal.'});}
  s=ser('sleep',sw);b=baseline(s,4);
  if(b!==null){var ls=s[s.length-1].v;
    if(ls<=b*0.9)o.push({l:'warn',t:'Sleep score down',m:'Down '+Math.round((1-ls/b)*100)+'% from your recent average. Protect sleep and hold loads steady this week.'});
    else if(ls>=b*1.05)o.push({l:'ok',t:'Sleep score improving',m:'Up '+Math.round((ls/b-1)*100)+'% from your recent average.'});}
  s=ser('stress',sw);b=baseline(s,4);
  if(b!==null){var lt2=s[s.length-1].v;
    if(lt2>=b*1.15)o.push({l:'warn',t:'Stress score up',m:'Up '+Math.round((lt2/b-1)*100)+'% from your recent average. Cut sets by 30% this week and add a SweatHouz or an extra rest day.'});
    else if(lt2<=b*0.9)o.push({l:'ok',t:'Stress score down',m:'Down '+Math.round((1-lt2/b)*100)+'% from your recent average. Recovery looks good.'});}
  s=ser('sweat',sw);
  if(s.length>=3){var sl=s.slice(-3).map(function(e){return e.v;});if(sl.every(function(v){return v===0;}))o.push({l:'warn',t:'No SweatHouz sessions lately',m:'None in the last 3 weeks. Add one on a rest day if recovery is lagging.'});}
  return {list:o,adj:adj};
}
var MET=[['weight','Weight (lb)','157.2',0],['waist','Waist (in)','32.5',0],['bf','Body fat (%)','13.5',-1],['vo2','VO2 max','48',1],['rhr','Resting HR (bpm)','52',-1],['hrv','HRV (ms)','68',1],['sleep','Avg sleep score','82',1],['stress','Avg stress score','35',-1]];
var MET_CHART=MET.concat([['sweat','SweatHouz sessions','',1]]);
var SHORT={weight:'Weight',waist:'Waist',bf:'Body fat',vo2:'VO2 max',rhr:'Resting HR',hrv:'HRV',sleep:'Sleep score',stress:'Stress score',sweat:'SweatHouz'};
function metLabel(m){return m[1];}
function metDir(m){return m[3];}

function weekView(){
  var sw=V.sw,w=W[sw-1],ws=weekStats(sw),ins=insights(sw),prog=progList(sw),ent=S.wm[sw]||{};
  var spct=ws.ps?Math.round(ws.pd/ws.ps*100):0,setpct=ws.sp?Math.round(ws.sd/ws.sp*100):0;
  var lvl=ins.list.some(function(i){return i.l==='bad';})?'bad':ins.list.some(function(i){return i.l==='warn';})?'warn':ins.list.length?'ok':'none';
  var lt={bad:'Adjust',warn:'Watch',ok:'On track',none:'No data yet'}[lvl];
  var h=header()+'<div class="wnav"><button data-a="sw" data-d="-1"'+(sw<=1?' disabled':'')+' aria-label="Previous week">Prev</button><span>Week '+sw+', '+fmtS(dateOf(sw,0))+' to '+fmtS(dateOf(sw,6))+(w.is_deload?'  Deload':'')+'</span><button data-a="sw" data-d="1"'+(sw>=72?' disabled':'')+' aria-label="Next week">Next</button></div>';
  h+='<section class="pn"><div class="pt"><h2>Week debrief</h2><span class="lv '+(lvl==='none'?'fl2':lvl)+'">'+lt+'</span></div>'+
    '<div class="stat"><div><b>'+ws.pd+'/'+ws.ps+'</b>sessions</div><div><b>'+setpct+'%</b>sets done</div><div><b>'+(ws.sup.length?Math.round(mean(ws.sup)*100)+'%':'–')+'</b>supplements</div></div>'+
    '<div class="stat"><div><b>'+ws.sh+'</b>SweatHouz</div><div><b>'+ws.zd+'/'+ws.zp+'</b>zone 2</div><div><b>'+w.target_bodyweight_lb+'</b>plan lb</div></div>';
  if(ws.ps&&spct<70&&sw<=cw&&off>=0&&sw<cw)h+='<p class="note">Session completion was '+spct+'%. Fix consistency before adding load or food.</p>';
  h+='</section>';

  h+='<section class="pn"><div class="pt"><h2>Weekly check-in</h2><small>Enter what you track</small></div><div class="mg">';
  MET.forEach(function(m){h+='<div><label for="m-'+m[0]+'">'+esc(metLabel(m))+'</label><input id="m-'+m[0]+'" class="fi" inputmode="decimal" placeholder="'+m[2]+'" data-in="wm" data-k="'+m[0]+'" value="'+esc(ent[m[0]]==null?'':ent[m[0]])+'"></div>';});
  h+='</div><p class="note">Weigh each morning and enter the week’s average. Use the same scale, time and conditions. Sleep and stress scores are your weekly averages from your Hume band.</p><button class="btn" data-a="refresh">Update summary</button></section>';

  h+='<section class="pn"><div class="pt"><h2>Progression</h2><small>Next week’s loads</small></div>';
  if(prog.length){prog.forEach(function(p){h+='<div class="sg"><span class="k '+p.k+'">'+(p.k==='up'?'Raise':p.k==='hold'?'Hold':'Stalled')+'</span><b style="font-weight:600">'+esc(p.name)+'</b><p>'+esc(p.m)+'</p></div>';});}
  else h+='<p class="note" style="margin:0">Log loads and tick sets in Ops during the week. Suggestions appear here once your lifts are logged.</p>';
  h+='</section>';

  h+='<section class="pn"><div class="pt"><h2>Signals</h2><small>Progress and stagnation</small></div>';
  if(ins.list.length){ins.list.forEach(function(i){h+='<div class="sg"><span class="lv '+i.l+'">'+(i.l==='ok'?'Good':i.l==='warn'?'Watch':'Act')+'</span> <b style="font-weight:600;margin-left:6px">'+esc(i.t)+'</b><p>'+esc(i.m)+'</p></div>';});}
  else h+='<p class="note" style="margin:0">Add check-in numbers above. Stagnation flags need at least 3 weekly entries for a metric.</p>';
  h+='</section>';

  var rows='';
  MET_CHART.forEach(function(m){
    var s=ser(m[0],sw);if(!s.length)return;
    var l=s[s.length-1],d=s.length>1?r1(l.v-s[s.length-2].v):null,dir=metDir(m),cl='fl2',ar='–';
    if(d!==null&&d!==0){ar=d>0?'▲':'▼';cl=dir===0?'fl2':(d*dir>0?'up2':'dn2');}
    rows+='<div class="rd"><span>'+esc(metLabel(m))+'</span><span>'+l.v+'</span><span class="'+cl+'">'+ar+' '+(d===null?'':Math.abs(d))+'</span></div>';
  });
  if(rows)h+='<section class="pn"><div class="pt"><h2>Trend radar</h2><small>Latest and change</small></div>'+rows+'</section>';

  var nw=W[sw]||null;
  if(nw){
    var longR=null,z2m=0,sc=0;
    nw.days.forEach(function(d){if(d.type==='ruck'&&(!longR||d.duration_min>longR.duration_min))longR=d;if(d.type==='z2')z2m+=d.duration_min;if(d.type==='strength')sc++;});
    var st=nw.nutrition.day_types.strength.kcal,rk=nw.nutrition.day_types.ruck_long.kcal;
    h+='<section class="pn warn"><div class="pt"><h2>Next week</h2><small>Week '+nw.week+', '+esc(PHN[nw.phase])+'</small></div>'+
      '<div class="chips"><span class="chip">Plan <b>'+nw.target_bodyweight_lb+' lb</b></span><span class="chip">Strength <b>'+sc+' days</b></span><span class="chip">Zone 2 <b>'+z2m+' min</b></span>'+(longR?'<span class="chip">Long ruck <b>'+longR.duration_min+' min, '+longR.load_lb+' lb</b></span>':'')+(nw.is_deload?'<span class="chip hot">Deload</span>':'')+'</div>'+
      '<p class="note">Training-day calories: <b>'+(st+ins.adj).toLocaleString('en-US')+'</b>'+(ins.adj?' ('+(ins.adj>0?'+':'')+ins.adj+' from the signals above)':' (no change)')+'. Long ruck day: <b>'+(rk+ins.adj).toLocaleString('en-US')+'</b>.</p>'+
      (nw.events.length?'<p class="note">Events: '+esc(nw.events.join('; '))+'.</p>':'')+'</section>';
  }
  return h;
}

function chartHTML(k){
  var X0=32,X1=334,Y0=10,Y1=126,s=ser(k,72),vals=s.map(function(e){return e.v;});
  if(k==='weight'){W.forEach(function(w){vals.push(w.target_bodyweight_lb);});}
  if(!vals.length)return '<p class="note">No data yet. Add a weekly check-in in the Week tab.</p>';
  var lo=Math.min.apply(null,vals),hi=Math.max.apply(null,vals);if(hi-lo<1){lo-=1;hi+=1;}
  var pad=(hi-lo)*0.08;lo-=pad;hi+=pad;
  function X(w){return X0+(w-1)/71*(X1-X0);}
  function Y(v){return Y1-(v-lo)/(hi-lo)*(Y1-Y0);}
  var g='';for(var i=0;i<5;i++){var v=lo+(hi-lo)*i/4;g+='<line class="g" x1="'+X0+'" x2="'+X1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'"/><text x="1" y="'+(Y(v)+3).toFixed(1)+'">'+(hi-lo>12?Math.round(v):r1(v))+'</text>';}
  var plan=k==='weight'?'<polyline class="t" points="'+W.map(function(w){return X(w.week).toFixed(1)+','+Y(w.target_bodyweight_lb).toFixed(1);}).join(' ')+'"/>':'';
  var pts=s.map(function(e){return X(e.w).toFixed(1)+','+Y(e.v).toFixed(1);});
  var dots=pts.map(function(p){var a=p.split(',');return '<circle class="p" cx="'+a[0]+'" cy="'+a[1]+'" r="3"/>';}).join('');
  return '<svg class="chart" viewBox="0 0 340 146" role="img" aria-label="Weekly trend chart">'+g+'<text x="32" y="142">Wk 1</text><text x="290" y="142">Wk 72</text>'+plan+(pts.length>1?'<polyline class="l" points="'+pts.join(' ')+'"/>':'')+dots+'</svg>';
}

function intelView(){
  var h=header(),cur=MET_CHART.filter(function(m){return m[0]===V.metric;})[0]||MET_CHART[0];
  h+=bannerHTML();
  h+='<section class="pn"><div class="pt"><h2>Trends</h2><small>'+esc(metLabel(cur))+'</small></div><div class="mc">'+
    MET_CHART.map(function(m){return '<button class="'+(m[0]===V.metric?'on':'')+'" data-a="metric" data-k="'+m[0]+'">'+esc(SHORT[m[0]])+'</button>';}).join('')+'</div>'+chartHTML(cur[0])+
    (cur[0]==='weight'?'<div class="chips"><span class="chip">Dashed <b>plan</b></span><span class="chip">Solid <b>logged</b></span></div>':'')+'</section>';
  h+='<section class="pn"><div class="pt"><h2>Checkpoints</h2><small>Test and compare</small></div>';
  P.checkpoints.forEach(function(c){
    var due=dateOf(c.week,0),status=(off>=0&&cw>=c.week)?'Due now':'Week '+c.week;
    h+='<div class="cp"><h3>'+esc(c.label)+'<span class="mono muted" style="font-size:12px">'+fmtS(due)+', '+status+'</span></h3><p>Weight '+c.weight_lb+' lb</p><p>'+esc(c.strength)+'</p><p>'+esc(c.aerobic)+'</p></div>';
  });
  h+='<p class="note">'+esc(P.checkpoint_note)+'</p></section>';
  h+=backupPanel();
  h+='<section class="pn"><div class="pt"><h2>Settings</h2><small>Stored on this device</small></div>'+
   '<label class="mono muted" style="font-size:12px" for="hr">Max heart rate (bpm) for zone 2 range</label><input id="hr" class="fi" inputmode="numeric" data-in="hrmax" value="'+esc(S.hrmax)+'">'+
   '<button class="btn alt" data-a="theme">'+(S.theme==='dark'?'Switch to day ops':'Switch to night ops')+'</button>'+
   '<button class="btn alt" data-a="reset" style="'+(V.reset?'border-color:var(--red);color:var(--red)':'')+'">'+(V.reset?'Tap again to wipe all logs':'Wipe all logs')+'</button></section>';
  return h;
}

function nav(){
  var T=[['ops','Ops','<path d="M12 3l8 4v5c0 5-3.4 8-8 9-4.6-1-8-4-8-9V7z"/><path d="M8.5 12l2.5 2.5L15.5 10"/>'],
   ['fuel','Fuel','<path d="M7 3v8a3 3 0 006 0V3M10 3v18M17 3c-2 2-2 6 0 8v10"/>'],
   ['plan','Plan','<path d="M3 20l6-10 4 6 3-4 5 8z"/><path d="M9 10l1.5-2.5"/>'],
   ['week','Week','<rect x="5" y="4" width="14" height="17"/><path d="M9 4V2.5h6V4M9 13l2 2 4-4"/>'],
   ['intel','Intel','<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>']];
  return '<nav class="nav" aria-label="Sections">'+T.map(function(t){return '<button class="'+(V.tab===t[0]?'on':'')+'" data-a="tab" data-t="'+t[0]+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+t[2]+'</svg>'+t[1]+'</button>';}).join('')+'</nav>';
}

function render(){
  document.documentElement.setAttribute('data-theme',S.theme);
  var body=V.tab==='ops'?opsView():V.tab==='fuel'?fuelView():V.tab==='plan'?planView():V.tab==='week'?weekView():intelView();
  document.getElementById('app').innerHTML=body+nav();
}

/* ---------- backup and restore ---------- */
var CL={db:null,id:null,dl:null,state:'off',at:0,err:'',cloud:null,timer:null,busy:false};
function hasData(){return Object.keys(S.days).length>0||Object.keys(S.wm).length>0;}
function when(ts){var d=new Date(ts);return d.toLocaleDateString('en-US',{month:'short',day:'numeric'})+', '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});}
function softRender(){var a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return;render();}
function saveQuiet(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function payload(){return JSON.stringify({app:'kili28',v:1,savedAt:new Date().toISOString(),state:S});}
function queuePush(){if(!CL.db||CL.state!=='ready'||!hasData())return;clearTimeout(CL.timer);CL.timer=setTimeout(push,4000);}
async function push(){
  if(!CL.db||CL.state!=='ready'||!hasData()||CL.busy)return;
  CL.busy=true;
  try{
    var base='data/users/'+CL.id,months={},meta={};
    Object.keys(S.days).forEach(function(k){var mk=k.slice(0,7);if(!months[mk])months[mk]={};months[mk][k]=S.days[k];});
    var names=Object.keys(months);
    for(var i=0;i<names.length;i++){await CL.db.doc(base+'/lists/days/'+names[i]).set({days:months[names[i]]});}
    Object.keys(S).forEach(function(k){if(k!=='days')meta[k]=S[k];});
    var at=S.updated||Date.now();
    await CL.db.doc(base+'/backup').set({app:'kili28',v:1,savedAt:at,months:names,meta:meta});
    CL.at=Date.now();CL.err='';
  }catch(e){CL.err='Sync failed. It will retry on your next change.';}
  CL.busy=false;softRender();
}
async function cloudInit(){
  try{
    if(!window.claude||!window.claude.use){CL.state='unavailable';return;}
    var u=await window.claude.use('user'),db=await window.claude.use('db');
    CL.dl=await window.claude.use('downloads');
    var id=u?await u.id():null;
    if(!db||!id){CL.state='unavailable';softRender();return;}
    CL.db=db;CL.id=id;
    var snap=await db.doc('data/users/'+id+'/backup').get();
    if(snap.exists){
      var m=snap.data();CL.cloud={savedAt:m.savedAt||0};
      CL.state=(!hasData()||(m.savedAt||0)>(S.updated||0)+1000)?'found':'ready';
    }else CL.state='ready';
    if(CL.state==='ready'&&hasData())queuePush();
    softRender();
  }catch(e){CL.state='unavailable';softRender();}
}
async function restoreCloud(){
  try{
    var base='data/users/'+CL.id,m=(await CL.db.doc(base+'/backup').get()).data(),days={};
    for(var i=0;i<m.months.length;i++){var d=await CL.db.doc(base+'/lists/days/'+m.months[i]).get();if(d.exists){var dd=d.data().days;for(var k in dd)days[k]=dd[k];}}
    var ns=defaults();for(var key in m.meta)ns[key]=m.meta[key];ns.days=days;ns.updated=m.savedAt||Date.now();
    S=ns;saveQuiet();CL.state='ready';CL.at=Date.now();V.msg='Restored from your cloud backup.';
  }catch(e){V.msg='Could not read the cloud backup. Try again, or use a backup file.';}
  render();
}
async function saveFile(){
  if(!CL.dl){
    var nm='kilimanjaro-backup-'+iso(new Date())+'.json',dat=payload();
    try{
      var f=new File([dat],nm,{type:'application/json'});
      if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Kilimanjaro backup'});}
      else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([dat],{type:'application/json'}));a.download=nm;document.body.appendChild(a);a.click();a.remove();}
      S.lastFile=Date.now();saveQuiet();V.msg='Backup file ready. On iPhone, choose Save to Files, then iCloud Drive.';
    }catch(e){V.msg=(e&&e.name==='AbortError')?'Backup cancelled.':'Could not save a file. Use Copy backup text instead.';}
    softRender();return;
  }
  try{
    await CL.dl.save({filename:'kilimanjaro-backup-'+iso(new Date())+'.json',data:payload()});
    S.lastFile=Date.now();saveQuiet();V.msg='Backup file ready. On iPhone, choose Save to Files, then iCloud Drive.';
  }catch(e){V.msg=(e&&e.code==='declined')?'Backup cancelled.':'Could not save a file here. Use Copy backup text instead.';}
  softRender();
}
function copyText(){
  var p=payload();
  try{navigator.clipboard.writeText(p).then(function(){S.lastFile=Date.now();saveQuiet();V.msg='Backup copied. Paste it into Notes or Files to keep it.';softRender();},function(){V.msg='Copy was blocked. Use Save backup file.';softRender();});}
  catch(e){V.msg='Copy was blocked. Use Save backup file.';}
}
function stageImport(text){
  try{
    var o=JSON.parse(text);
    if(!o||o.app!=='kili28'||!o.state||typeof o.state.days!=='object')throw new Error('bad');
    V.pending={obj:o,days:Object.keys(o.state.days).length,weeks:Object.keys(o.state.wm||{}).length,saved:o.savedAt};V.msg='';
  }catch(e){V.pending=null;V.msg='That is not a Kilimanjaro backup. Choose a file saved from this app.';}
  render();
}
function applyImport(){
  var o=V.pending.obj.state,ns=defaults();
  for(var k in o)ns[k]=o[k];if(!ns.days)ns.days={};if(!ns.wm)ns.wm={};
  ns.updated=Date.now();S=ns;V.pending=null;saveQuiet();queuePush();V.msg='Backup restored on this phone.';
}
function bannerHTML(){
  var h='';
  if(CL.state==='found'){
    h+='<section class="pn warn"><div class="pt"><h2>Cloud backup found</h2><small>'+when(CL.cloud.savedAt)+'</small></div><p class="note" style="margin:0">'+(hasData()?'A newer backup is saved in your account. Restore it to replace this phone’s logs, or keep what is on this phone.':'Restore your logs onto this phone.')+'</p><div class="row" style="margin-top:10px"><div><button class="btn sm" style="width:100%" data-a="rcloud2">Restore</button></div><div><button class="btn alt sm" style="width:100%" data-a="rkeep">Keep this phone</button></div></div></section>';
  }else if(V.tab==='ops'&&hasData()&&(!S.lastFile||Date.now()-S.lastFile>7*86400000)){
    h+='<section class="pn warn"><div class="pt"><h2>Back up your logs</h2><small>'+(S.lastFile?'Last file backup '+when(S.lastFile):'No file backup yet')+'</small></div><button class="btn sm" data-a="gointel">Open backup</button></section>';
  }
  return h;
}
function backupPanel(){
  var cs;
  if(CL.state==='off')cs='Connecting…';
  else if(CL.state==='unavailable')cs='Not available in this view. Use a backup file.';
  else if(CL.state==='found')cs='Newer backup found. Restore or keep this phone above.';
  else if(CL.err)cs=CL.err;
  else if(CL.at)cs='Synced '+when(CL.at);
  else cs=hasData()?'Waiting for your next change':'Nothing to back up yet';
  var h='<section class="pn"><div class="pt"><h2>Backup</h2><small>Protect your logs</small></div>';
  if(CL.state!=='unavailable')h+='<p class="note" style="margin:0 0 4px"><b>Cloud, automatic.</b> Saves to your Claude account after each change.</p><p class="mono" style="font-size:12.5px;color:var(--cyan)">'+esc(cs)+'</p>';
  if(CL.state==='ready'&&hasData())h+='<button class="btn alt" data-a="bkcloud">Back up to cloud now</button>';
  if(CL.state==='ready'&&CL.cloud&&!V.askCloud)h+='<button class="btn alt" data-a="rcloud">Restore from cloud</button>';
  if(V.askCloud)h+='<p class="note">This replaces the logs on this phone with your last cloud backup.</p><div class="row"><div><button class="btn sm" style="width:100%" data-a="rcloud2">Replace</button></div><div><button class="btn alt sm" style="width:100%" data-a="rcancel">Cancel</button></div></div>';
  h+='<p class="note" style="margin-top:14px"><b>iCloud Drive, manual.</b> Save a file, then pick Save to Files and iCloud Drive. Do it weekly. '+(S.lastFile?'Last: '+when(S.lastFile)+'.':'No file backup yet.')+'</p>';
  h+='<button class="btn" data-a="bkfile">Save backup file</button>';
  h+='<label class="btn alt" for="impf" style="text-align:center">Choose backup file to restore</label><input type="file" id="impf" accept=".json,application/json" hidden>';
  h+='<details style="margin-top:10px"><summary class="note" style="cursor:pointer">Copy or paste instead</summary><button class="btn alt" data-a="bkcopy">Copy backup text</button><textarea id="pst" class="fi" rows="3" style="height:auto;padding:8px;margin-top:8px" placeholder="Paste backup text here"></textarea><button class="btn alt" data-a="pasteapply">Restore pasted text</button></details>';
  if(V.pending){h+='<div class="pn warn" style="margin-top:12px"><div class="pt"><h2>Restore this backup?</h2></div><p class="note" style="margin:0">'+V.pending.days+' days and '+V.pending.weeks+' weekly check-ins'+(V.pending.saved?', saved '+esc(when(V.pending.saved)):'')+'. This replaces the logs on this phone.</p><div class="row" style="margin-top:10px"><div><button class="btn sm" style="width:100%" data-a="impapply">Restore</button></div><div><button class="btn alt sm" style="width:100%" data-a="impcancel">Cancel</button></div></div></div>';}
  if(V.msg)h+='<p class="note" style="color:var(--cyan)">'+esc(V.msg)+'</p>';
  return h+'</section>';
}

/* ---------- events ---------- */
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-a]');if(!t)return;
  var a=t.getAttribute('data-a'),r;
  if(a==='tab'){V.tab=t.getAttribute('data-t');V.reset=false;V.msg='';V.askCloud=false;if(V.tab==='week'&&!V.swSet){V.sw=V.week;}window.scrollTo(0,0);}
  else if(a==='day'){V.day=+t.getAttribute('data-i');}
  else if(a==='wk'){V.week=Math.max(1,Math.min(72,V.week+ +t.getAttribute('data-d')));}
  else if(a==='goweek'){V.week=+t.getAttribute('data-w');V.tab='ops';window.scrollTo(0,0);}
  else if(a==='set'){r=rec(dkey());var k=t.getAttribute('data-k');r.sets[k]=!r.sets[k];save();}
  else if(a==='sup'){r=rec(dkey());var k2=t.getAttribute('data-k');r.sup[k2]=!r.sup[k2];save();}
  else if(a==='meal'){r=rec(dkey());var k3=t.getAttribute('data-k');r.meal[k3]=!r.meal[k3];save();}
  else if(a==='done'){r=rec(dkey());r.done=!r.done;save();}
  else if(a==='travel'){S.travel=!S.travel;save();}
  else if(a==='theme'){S.theme=S.theme==='dark'?'light':'dark';save();}
  else if(a==='sw'){V.sw=Math.max(1,Math.min(72,V.sw+ +t.getAttribute('data-d')));}
  else if(a==='metric'){V.metric=t.getAttribute('data-k');}
  else if(a==='sweat'){r=rec(dkey());r.sweat=!r.sweat;save();}
  else if(a==='refresh'){window.scrollTo(0,0);}
  else if(a==='bkfile'){saveFile();}
  else if(a==='bkcopy'){copyText();}
  else if(a==='bkcloud'){if(CL.db&&hasData()){clearTimeout(CL.timer);V.msg='Syncing…';push();}}
  else if(a==='rcloud'){V.askCloud=true;}
  else if(a==='rcancel'){V.askCloud=false;}
  else if(a==='rcloud2'){V.askCloud=false;restoreCloud();return;}
  else if(a==='rkeep'){CL.state='ready';if(hasData()){S.updated=Date.now();saveQuiet();push();}}
  else if(a==='gointel'){V.tab='intel';window.scrollTo(0,0);}
  else if(a==='impapply'){applyImport();}
  else if(a==='impcancel'){V.pending=null;}
  else if(a==='pasteapply'){var pe=document.getElementById('pst');stageImport(pe?pe.value:'');return;}
  else if(a==='reset'){if(V.reset){var th=S.theme;S=defaults();S.theme=th;save();V.reset=false;}else{V.reset=true;}}
  render();
});
document.addEventListener('input',function(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-in');if(!k)return;
  if(k==='hrmax'){S.hrmax=t.value;save();return;}
  if(k==='wm'){var mk=t.getAttribute('data-k');if(!S.wm[V.sw])S.wm[V.sw]={};S.wm[V.sw][mk]=t.value;save();return;}
  var r=rec(dkey());
  if(k==='load'){r.loads[t.getAttribute('data-k')]=t.value;save();}
});
document.addEventListener('change',function(e){
  var t=e.target;if(!t||t.id!=='impf'||!t.files||!t.files[0])return;
  var fr=new FileReader();
  fr.onload=function(){stageImport(String(fr.result));};
  fr.onerror=function(){V.msg='Could not read that file.';softRender();};
  fr.readAsText(t.files[0]);
});
render();
cloudInit();
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();}catch(e){}
}
})();
