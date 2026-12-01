/* V1.7: start only on first real viewport entry. No replay or looping. */
(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const all=Array.from(document.querySelectorAll('svg.motion-art'));
if(reduced.matches||!Element.prototype.animate){all.forEach(s=>s.dataset.motionState='static');return;}
const states=new WeakMap();
const ease='cubic-bezier(.25,.1,.25,1)';
const children=e=>Array.from(e?.children||[]).filter(x=>!['defs','style','title','desc'].includes(x.localName));
function spec(svg){
 const name=svg.dataset.art, root=children(svg), g=children(root.at(-1)), a=[];
 const fade=(e,d=0,t=600)=>{if(e&&!['text','defs','style'].includes(e.localName))a.push({e,d,t,kind:'fade'})};
 const draw=(e,d=0,t=900)=>{if(e?.getTotalLength&&!e.hasAttribute('stroke-dasharray')&&(getComputedStyle(e).fill==='none'||e.localName==='line'))a.push({e,d,t,kind:'draw'});else fade(e,d,t)};
 if(svg.querySelector('[data-motion]')){svg.querySelectorAll('[data-motion]').forEach(e=>{const d=+e.dataset.delay||0,t=+e.dataset.duration||650;e.dataset.motion==='draw'?draw(e,d,t):fade(e,d,t)});}
 else if(name==='hero-spiral'){fade(root[6],0,800);fade(root[0],150,1300);root.slice(1,5).forEach((e,i)=>fade(e,450+i*120,900));children(root[5]).forEach((e,i)=>draw(e,600+i*120,2200));fade(root[7],500,900)}
 else if(name.startsWith('anchor')){g.slice(0,27).forEach((e,i)=>fade(e,i*24,450));g.slice(29,34).forEach((e,i)=>fade(e,350+i*95,750));draw(g[27],850,1250);children(g[34]).forEach((e,i)=>draw(e,1750+i*200,750));fade(g[28],2600,700)}
 else if(name==='future'){draw(g[1],100,1700);draw(g[2],450,1700);fade(g[0],1850,850);g.slice(3,11).forEach((e,i)=>fade(e,2100+i*70,600))}
 else if(name==='devices'){root.slice(0,3).forEach(e=>fade(e,0,650));root.slice(3).forEach((e,i)=>{fade(e,100+i*300,850);children(e).filter(x=>x.localName==='path'&&x.getAttribute('stroke')==='#b96e61').forEach(x=>draw(x,950+i*240,1200))})}
 else if(name==='companion'){fade(root[0],0,1000)}
 else if(name==='needs'){g.slice(0,5).forEach((e,i)=>fade(e,i===0?0:500+i*100,700));fade(g[5],1350,850)}
 else if(name==='values'){g.slice(17,20).forEach(e=>fade(e,0,700));g.slice(0,17).forEach((e,i)=>e.localName==='path'?draw(e,500+Math.floor(i/4)*260,700):fade(e,500+Math.floor(i/4)*260,650))}
 else if(/simulation|cognition|together|flywheel|growth/.test(name)){let nodes=g.filter(e=>e.localName==='circle'),lines=g.filter(e=>['line','path'].includes(e.localName));nodes.forEach((e,i)=>fade(e,Math.min(1300,i*16),450));lines.forEach((e,i)=>draw(e,650+Math.min(1100,i*24),850));g.filter(e=>!nodes.includes(e)&&!lines.includes(e)).forEach(e=>fade(e,1800,650))}
 else if(name==='good-anchor-symbol'){g.slice().reverse().forEach((e,i)=>fade(e,i*150,700))}
 else {const elems=g.length?g:root;elems.forEach((e,i)=>['path','line'].includes(e.localName)?draw(e,Math.min(1300,i*100),900):fade(e,Math.min(1450,i*100),650))}
 return a;
}

function restore(item){for(const [k,v] of Object.entries(item.original)){if(v[0])item.e.style.setProperty(k,v[0],v[1]);else item.e.style.removeProperty(k);}}
function prepare(svg){
 const seen=new Set(), items=[];
 for(const item of spec(svg)){
  const {e,kind}=item;if(seen.has(e))continue;seen.add(e);
  const keys=kind==='draw'?['stroke-dasharray','stroke-dashoffset']:['opacity'];
  item.original=Object.fromEntries(keys.map(k=>[k,[e.style.getPropertyValue(k),e.style.getPropertyPriority(k)]]));
  if(kind==='draw'){const l=e.getTotalLength();if(!l)continue;item.frames=[{strokeDasharray:`${l} ${l}`,strokeDashoffset:l},{strokeDasharray:`${l} ${l}`,strokeDashoffset:0}];e.style.strokeDasharray=`${l} ${l}`;e.style.strokeDashoffset=l;}
  else{const opacity=getComputedStyle(e).opacity;item.frames=[{opacity:0},{opacity}];e.style.opacity='0';}
  items.push(item);
 }
 states.set(svg,{items,animations:[]});svg.dataset.motionState='ready';
}
function play(svg){
 if(svg.dataset.motionState!=='ready')return;
 svg.dataset.motionState='playing';const state=states.get(svg);
 for(const item of state.items)restore(item);
 for(const {e,frames,d,t} of state.items)state.animations.push(e.animate(frames,{delay:d,duration:t,easing:ease,fill:'both',iterations:1}));
 Promise.allSettled(state.animations.map(a=>a.finished)).then(()=>{state.animations.forEach(a=>a.cancel());if(svg.dataset.motionState==='playing')svg.dataset.motionState='done';});
}
function active(svg){return !svg.closest('[hidden]')&&svg.getClientRects().length>0;}
function check(){
 for(const svg of all){if(!active(svg)||['done','playing','static'].includes(svg.dataset.motionState))continue;
 try{if(!states.has(svg))prepare(svg);const r=svg.getBoundingClientRect();const visible=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,document.querySelector(".header")?.getBoundingClientRect().bottom||0));const horizontal=r.right>0&&r.left<innerWidth;
 if(horizontal&&r.height>0&&visible>=Math.min(r.height,innerHeight-(document.querySelector(".header")?.getBoundingClientRect().height||0))*.35)play(svg);
 }catch(e){const state=states.get(svg);state?.items.forEach(restore);state?.animations.forEach(a=>a.cancel());svg.dataset.motionState='static';console.warn('SVG motion fallback',e);}
 }
}
let scheduled=false;function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;check()})}}
// Initial active page is prepared before first paint; hidden pages are prepared only when opened.
check();addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});addEventListener('hashchange',schedule);addEventListener('pageshow',schedule);
if('IntersectionObserver' in window){const observer=new IntersectionObserver(schedule,{threshold:[0,.1,.25,.5,1]});all.forEach(s=>observer.observe(s));}
new MutationObserver(schedule).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
reduced.addEventListener('change',()=>{if(reduced.matches){for(const s of all){const state=states.get(s);state?.items.forEach(restore);state?.animations.forEach(a=>a.cancel());s.dataset.motionState='static';}}});
})();
