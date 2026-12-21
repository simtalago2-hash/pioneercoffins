const $=s=>document.querySelector(s), stack=$('#stack'), dialog=$('dialog');
// A view with `fit` may be drawn up to fit × screen height wide (0 covers the screen, cropping the image).
// A view with `crop` fills the width, keeping at least that share of the image's width in view, and is never drawn
// wider than max × screen height (its own shape by default), so the piece keeps clear of the header on wide screens. Either way the image
// keeps its proportions and only the backdrop at its edges is extended to fill the rest of the screen.
const pe=id=>[{k:id,fit:1.53},{k:id+'-side',fit:2.15,alt:'Side elevation'}];
const ranges={
 caskets:{label:'Caskets',brand:'Coffins',noun:'casket',models:[
 ['rite','Rite','Upon request','Locally sourced solid wood','Eight dowel handles and four projecting timbers represent the twelve tribes of Israel. Each bears the Hebrew name of one tribe, branded into the end grain.',pe('rite')],
 ['tomb','The Tomb','Upon request','Walnut inner wall, cedar exterior','The corners and lid are softly rounded. Dark walnut shows through the gaps between the cedar bands.',pe('tomb')],
 ['cedar-box','Cedar Box','Upon request','Solid cedar','Flat boards meet at lapped corners. A single carrying rail runs along each side.',pe('cedar-box')],
 ['jacobs-ladder','Jacob’s Ladder','Upon request','Walnut inner shell, cedar frame and lid','A frame of open cedar slats surrounds a walnut shell. Family and friends can write messages on cedar inserts and slide them into the frame.',[...pe('jacobs-ladder'),{k:'jacobs-ladder-corner',fit:0,alt:'The corner of the cedar frame under the lid'},{k:'jacobs-ladder-handrail',fit:0,alt:'The walnut handrail along the base'},{k:'message',fit:0,focus:.61,alt:'A hand sliding a message into the cedar frame'},{k:'jacobs-ladder-filled',fit:1.53,alt:'The frame with message inserts in place'},{k:'filled',fit:2.15,alt:'Side elevation with message inserts in place'}]],
 ['queequeg','Queequeg','Upon request','Solid wood with walnut-lined grips','A rounded hull with a band of ribs at its centre. Hand grips are cut into each side and lined in walnut.',[...pe('queequeg'),{k:'queequeg-detail',fit:0,alt:'The band of ribs at the centre of the hull'},{k:'queequeg-end',fit:0,focus:.4,alt:'The rounded end and lid'}]]
 ]},
 furniture:{label:'Furniture',brand:'Furniture',noun:'piece',models:[
 ['jacobs-chair','Jacob’s Chair','Upon request','Cedar slats, walnut posts and base','An armchair built like Jacob’s Ladder: open cedar slats stacked around a walnut frame, with a leather seat set into the block.',[{k:'jacobs-chair',crop:.74,max:1.36},{k:'jacobs-chair-side',crop:.8,max:1.28,alt:'Front elevation'},{k:'jacobs-chair-detail',fit:0,alt:'The leather seat meeting the slatted arm'},{k:'jacobs-chair-base',fit:0,alt:'The walnut base under the cedar slats'}],'Pebbled leather'],
 ['jacobs-couch','Jacob’s Couch','Upon request','Cedar slats, walnut base','A long couch in the same slatted cedar, with chamfered ends, a leather seat and back, and two drawers in the base.',[{k:'jacobs-couch',crop:.95},{k:'jacobs-couch-side',crop:.95,alt:'Front elevation'},{k:'jacobs-couch-end',fit:0,focus:.75,alt:'The chamfered end of the couch'},{k:'jacobs-couch-detail',fit:0,alt:'A drawer front with a walnut pull'},{k:'jacobs-couch-leather',fit:0,alt:'The leather seat and back at the corner'}],'Pebbled leather']
 ]}
};
const all=Object.entries(ranges).flatMap(([key,r])=>r.models.map(m=>[m[0],key]));
let range='caskets',models=ranges.caskets.models;
let index=0,view=0,slides=[];
const cache=new Map();
function asset(key){
 if(!cache.has(key)){
 const img=new Image();img.src=key+'.webp?v=1221b';cache.set(key,img);
 }
 return cache.get(key)
}
// Extend only the empty perimeter of the rendered studio. Preserve the model's proportions.
function paint(canvas,im,{fit,focus,crop,max}){
 if(!im.naturalWidth||!canvas.clientWidth)return;
 const dpr=Math.min(devicePixelRatio,2.25);
 const W=canvas.width=Math.round(canvas.clientWidth*dpr),H=canvas.height=Math.round(canvas.clientHeight*dpr);
 const ctx=canvas.getContext('2d',{alpha:false}), w=im.naturalWidth,h=im.naturalHeight;
 ctx.imageSmoothingQuality='high';
 const width=fit?Math.min(W,H*fit):crop?Math.min(H*(max||w/h),Math.max(W,Math.min(W/crop,H*w/h))):Math.max(W,H*w/h);
 const height=width*h/w;
 let x=Math.round((W-width)/2), y=Math.round((H-height)/2);
 if(!fit && focus && W<H)x=Math.round((W-width)*focus);
 if(W/H<.81 && (fit||crop))y-=Math.round(.036*H);
 const cols=[[0,w,x,width]], rows=[[0,h,y,height]];
 if(x>0){
 const p=Math.round(w*.045),q=Math.round(width*.045);
 cols.splice(0,1,[0,p,0,x+q],[p,w-2*p,x+q,W-2*(x+q)],[w-p,p,W-x-q,x+q]);
 }
 if(y>0){
 const p=Math.round(h*.055),q=Math.round(height*.055),bottom=Math.round(y+height)-q;
 // Renders framed tight to the plinth (crop) are drawn whole; the gaps above and below are filled afterwards.
 if(!crop)rows.splice(0,1,[0,p,0,y+q],[p,h-p*2,y+q,bottom-y-q],[h-p,p,bottom,H-bottom]);
 }
 for(const [sx,sw,dx,dw] of cols)for(const [sy,sh,dy,dh] of rows)
 ctx.drawImage(im,sx,sy,sw,sh,dx,dy,dw,dh);
 if(crop&&y>0){
 // Above the render, continue the wall as a smooth left-to-right wash of its own colours and blend it into the
 // render's top edge. (Stretching the top rows instead turns the plaster grain into vertical streaks.)
 const row=ctx.getImageData(0,y+2,W,1).data,n=8,wash=document.createElement('canvas'),blend=Math.round(height*.2);
 wash.width=W;wash.height=y+blend;
 const wctx=wash.getContext('2d'),across=wctx.createLinearGradient(0,0,W,0);
 for(let i=0;i<n;i++){
 let r=0,g=0,b=0,c=0;
 for(let px=Math.floor(i*W/n);px<Math.floor((i+1)*W/n);px++){r+=row[px*4];g+=row[px*4+1];b+=row[px*4+2];c++}
 across.addColorStop((i+.5)/n,'rgb('+Math.round(r/c)+','+Math.round(g/c)+','+Math.round(b/c)+')');
 }
 wctx.fillStyle=across;wctx.fillRect(0,0,W,wash.height);
 const down=wctx.createLinearGradient(0,y,0,wash.height);down.addColorStop(0,'#000');down.addColorStop(1,'rgba(0,0,0,0)');
 wctx.globalCompositeOperation='destination-in';wctx.fillStyle=down;wctx.fillRect(0,0,W,wash.height);
 ctx.drawImage(wash,0,0);
 }
 if(crop&&y>0){
 // Repeat the last drawn row of pixels down the page, so the plinth runs straight down. The row is copied at its
 // own size and tiled, because browsers differ in how they stretch a strip a few pixels tall by hundreds of times.
 const last=Math.round(y+height)-2,strip=document.createElement('canvas');
 if(last<H-1){
 strip.width=W;strip.height=1;
 strip.getContext('2d').drawImage(canvas,0,last,W,1,0,0,W,1);
 ctx.fillStyle=ctx.createPattern(strip,'repeat');ctx.fillRect(0,last+1,W,H-last-1);
 // Then let that extension dissolve into the light floor tone, so no invented plinth is left standing below.
 const top=last-Math.round(H*.012),fade=ctx.createLinearGradient(0,top,0,top+H*.08);
 fade.addColorStop(0,'rgba(233,230,225,0)');fade.addColorStop(.55,'rgba(233,230,225,.86)');fade.addColorStop(1,'rgb(233,230,225)');
 ctx.fillStyle=fade;ctx.fillRect(0,top,W,H-top);
 }
 }
}
const repaint=()=>slides.forEach(s=>s.draw&&s.draw());
function setRange(key){
 range=key;models=ranges[key].models;index=0;view=0;
 document.querySelectorAll('[data-range]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.range===key));
 $('.brand span').innerHTML='Pioneer<br>'+ranges[key].brand;
 $('main').setAttribute('aria-label',ranges[key].label+' collection');$('main').className=key;document.body.className=key;
 $('.prev').setAttribute('aria-label','Previous '+ranges[key].noun);$('.next').setAttribute('aria-label','Next '+ranges[key].noun);
}
function setModel(i,at=0){
 const n=models.length;index=(i+n)%n;
 const [id,name,,,description,views]=models[index];
 if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);
 $('h1').textContent=name;$('#number').textContent='0'+(index+1)+' \u00a0/\u00a0 0'+n;
 document.title=name+' | Pioneer '+ranges[range].brand;
 slides=views.map((v,n)=>{
 const el=document.createElement('section'),im=asset(v.k);
 el.setAttribute('role','img');el.setAttribute('aria-label',name+' — '+(v.alt||description));
 const canvas=document.createElement('canvas');el.append(canvas);
 el.draw=()=>paint(canvas,im,v);
 im.decode().then(el.draw,el.draw);
 return el;
 });
 stack.replaceChildren(...slides);
 show(at<slides.length?at:0,'instant');
 models.forEach(m=>asset(m[5][view<m[5].length?view:0].k));
}
function show(n,behavior='smooth'){
 view=Math.max(0,Math.min(n,slides.length-1));
 if(behavior==='instant')repaint();
 stack.scrollTo({top:slides[view].offsetTop,behavior});
 mark();
}
function mark(){
 const down=$('#down'),last=view===slides.length-1;
 down.hidden=slides.length<2;down.classList.toggle('up',last);
 down.setAttribute('aria-label',last?'Back to the first view':'Next view');
 $('#dots').replaceChildren(...slides.map((s,n)=>{const d=document.createElement('i');if(n===view)d.className='on';return d}));
}
let ticking;
stack.addEventListener('scroll',()=>{
 if(ticking)return;ticking=requestAnimationFrame(()=>{
 ticking=0;const mid=stack.scrollTop+stack.clientHeight*.4;
 let n=slides.findIndex(s=>s.offsetTop+s.offsetHeight>mid);if(n<0)n=slides.length-1;
 if(stack.scrollTop+stack.clientHeight>=stack.scrollHeight-2)n=slides.length-1;
 if(n!==view){view=n;mark()}
 })
},{passive:true});
$('#down').onclick=()=>show(view===slides.length-1?0:view+1);
function route(){
 const key=location.hash.slice(1),hit=all.find(m=>m[0]===key),want=hit?hit[1]:key==='furniture'?key:key?range:'caskets';
 if(dialog.open)dialog.close();
 if(want!==range)setRange(want);
 const i=models.findIndex(m=>m[0]===key);
 setModel(i<0?0:i);
 if(key==='enquire'||key==='kosher'||key==='custom'||key==='about')panel(key);
}
function panel(kind){
 const [id,name,price,wood,description,,leather]=models[index],casket=range==='caskets',other=casket?'furniture':'caskets';
 const mail='<a class="email" href="mailto:hello@pioneercoffins.com?subject='+encodeURIComponent('Enquiry about '+name)+'">hello@pioneercoffins.com</a>';
 const construction='<details '+(kind==='kosher'?'open':'')+'><summary>Kosher construction</summary><p>Every casket uses solid wood, wooden handles or grips, dowels and pegs. There are no metal nails, screws or hinges. The glue contains no animal products and the finish is biodegradable.</p><p>Holes in the base allow contact with the earth. The interior can be left unlined or finished in plain cotton.</p></details>';
 let html='';
 if(kind==='collection'){
 html='<h2 id="heading">'+(casket?'Collection':'Furniture')+'</h2>'+models.map(([key,title],i)=>'<a class="item" href="#'+key+'" '+(i===index?'aria-current="true"':'')+'><img src="'+key+'.webp?v=1221b" alt="">'+title+'</a>').join('')+'<p>Crafted from quality, locally sourced wood.</p>'+(casket?'<p>We also design and make custom caskets and coffins. <button class="under" data-panel="custom">Custom work</button></p>'+construction:'<p>The furniture uses the slatted cedar construction of the Jacob’s Ladder casket.</p>')+'<p class="also">'+(casket?'We also make furniture. ':'')+'<button class="under" data-range="'+other+'">'+(casket?'Pioneer Furniture':'Back to the caskets')+'</button></p>';
 }else if(kind==='about'){
 html='<h2 id="heading">About</h2><p>Pioneer Coffins was founded by three brothers and is dedicated to our father, Joseph.</p><p>Our father was a builder, a carpenter and our mentor. After his death, we banded together to build his casket. It was something to see, and it would have made him proud.</p><p>In his spirit, we don’t settle for traditional coffins or caskets. We make pieces that celebrate the dead: their lives and their beliefs. Something unique.</p><figure class="photo"><img src="joseph.webp" alt="Two young men with an old farm truck marked Farm Use, in front of a wooded hillside" width="1400" height="1050"><figcaption>Joseph, at right.</figcaption></figure><img class="shield" src="eagle-shield.png" alt="Crowned white eagle on a red shield">';
 }else if(kind==='custom'){
 html='<h2 id="heading">Custom caskets and coffins</h2><p>We design and make custom caskets and coffins.</p><p>Tell us about the person, the wood you have in mind and any details that matter to you. We’ll draw a design for you to approve before we build it.</p><a class="email" href="mailto:hello@pioneercoffins.com?subject='+encodeURIComponent('Custom casket enquiry')+'">hello@pioneercoffins.com</a><img class="shield" src="eagle-shield.png" alt="Crowned white eagle on a red shield">';
 }else if(kind==='enquire'){
 html='<h2 id="heading">Enquire about '+name+'</h2><p>Tell us where you need the '+ranges[range].noun+' delivered and when. We’ll reply with availability, delivery options and a full dimension sheet.</p>'+mail+'<img class="shield" src="eagle-shield.png" alt="Crowned white eagle on a red shield">';
 }else{
 html='<h2 id="heading">'+name+'</h2><p>'+description+'</p><dl><div><dt>Wood</dt><dd>'+wood+'</dd></div>'+(casket?'<div><dt>Fastening</dt><dd>Wood dowels, no metal</dd></div>':'<div><dt>Upholstery</dt><dd>'+leather+'</dd></div>')+'<div><dt>Price</dt><dd>'+price+'</dd></div></dl>'+(casket?construction:'')+'<button class="email" data-panel="enquire">Enquire about '+name+'</button>';
 }
 $('#inside').innerHTML=html;
 dialog.showModal();dialog.scrollTop=0;$('.close').focus()
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-panel]');if(btn)panel(btn.dataset.panel);
 const sw=e.target.closest('[data-range]');if(sw){if(dialog.open)dialog.close();if(sw.dataset.range!==range){setRange(sw.dataset.range);setModel(0)}}
 if(e.target.closest('.item')){e.preventDefault();dialog.close();setModel(models.findIndex(m=>'#'+m[0]===e.target.closest('a').hash))}
 if(e.target.closest('.brand')){e.preventDefault();setRange('caskets');setModel(0)}
 if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()
});
$('.close').onclick=()=>dialog.close();
const step=d=>setModel(index+d,view);
$('.prev').onclick=()=>step(-1);$('.next').onclick=()=>step(1);
window.addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();show(view+(e.key.endsWith('Down')?1:-1))}
});
let start;
stack.onpointerdown=e=>{if(e.isPrimary)start=[e.clientX,e.clientY]};
stack.onpointercancel=()=>start=null;
stack.onpointerup=e=>{if(!start||!e.isPrimary)return;let dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1)};
window.addEventListener('resize',repaint);window.addEventListener('hashchange',route);setRange('caskets');route();
