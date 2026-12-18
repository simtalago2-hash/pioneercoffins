const $=s=>document.querySelector(s), canvas=$('canvas'), dialog=$('dialog');
const models=[
 ['rite','Rite','Upon request','Locally sourced solid wood','Eight dowel handles and four projecting timbers represent the twelve tribes of Israel. Each bears the Hebrew name of one tribe, branded into the end grain.'],
 ['tomb','The Tomb','Upon request','Walnut inner wall, cedar exterior','The corners and lid are softly rounded. Dark walnut shows through the gaps between the cedar bands.'],
 ['cedar-box','Cedar Box','Upon request','Solid cedar','Flat boards meet at lapped corners. A single carrying rail runs along each side.'],
 ['jacobs-ladder','Jacob’s Ladder','Upon request','Walnut inner shell, cedar frame and lid','A frame of open cedar slats surrounds a walnut shell. Family and friends can write messages on cedar inserts and slide them into the frame.']
];
const labels=['Perspective','Elevation','Message','Filled'];
let index=0,view=0,current,request=0;
const cache=new Map();
function asset(key){
 if(!cache.has(key)){
 const img=new Image();img.src=key+'.webp';cache.set(key,img);
 }
 return cache.get(key)
}
// Extend only the empty perimeter of the rendered studio. Preserve the model's proportions.
function paint(){
 if(!current)return;
 const {image:im,mode}=current,dpr=Math.min(devicePixelRatio,2.25);
 const W=canvas.width=Math.round(canvas.clientWidth*dpr),H=canvas.height=Math.round(canvas.clientHeight*dpr);
 const ctx=canvas.getContext('2d',{alpha:false}), w=im.naturalWidth,h=im.naturalHeight;
 ctx.imageSmoothingQuality='high';
 let width=Math.min(W,H*(mode===1||mode===3?2.15:1.53));
 if(mode===2)width=Math.max(W,H*1.5);
 const height=width*h/w;
 let x=Math.round((W-width)/2), y=Math.round((H-height)/2);
 if(mode===2 && W<H)x=Math.round((W-width)*.61);
 if(W/H<.81 && mode!==2)y-=Math.round(.036*H);
 const cols=[[0,w,x,width]], rows=[[0,h,y,height]];
 if(x>0){
 const p=Math.round(w*.045),q=Math.round(width*.045);
 cols.splice(0,1,[0,p,0,x+q],[p,w-2*p,x+q,W-2*(x+q)],[w-p,p,W-x-q,x+q]);
 }
 if(y>0){
 const p=Math.round(h*.055),q=Math.round(height*.055),bottom=Math.round(y+height)-q;
 rows.splice(0,1,[0,p,0,y+q],[p,h-p*2,y+q,bottom-y-q],[h-p,p,bottom,H-bottom]);
 }
 for(const [sx,sw,dx,dw] of cols)for(const [sy,sh,dy,dh] of rows)
 ctx.drawImage(im,sx,sy,sw,sh,dx,dy,dw,dh);
}
function setModel(i,mode=0){
 index=(i+4)%4;view=mode;
 const [id,name]=models[index],k=[id,id+'-side','message','filled'][view],im=asset(k),serial=++request;
 if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);
 $('h1').textContent=name;$('#number').textContent='0'+(index+1)+' \u00a0/\u00a0 04';
 document.title=name+' | Pioneer Coffins';
 const views=$('#views'),focused=views.contains(document.activeElement);
 views.replaceChildren(...labels.slice(0,index===3?4:2).map((label,n)=>{
 let btn=document.createElement('button');btn.textContent=label;btn.setAttribute('aria-pressed',n===view);
 btn.onclick=()=>setModel(index,n);return btn;
 }));
 if(focused)views.children[view].focus();
 im.decode().then(()=>{
 if(serial!==request)return;
 current={image:im,mode};paint();
 canvas.setAttribute('aria-label',name+' — '+[models[index][4],'Side elevation','A hand sliding a message into the cedar frame','Side elevation with message inserts in place'][mode]);
 models.forEach(([key])=>asset(key+(mode%2?'-side':'')));asset(id+'-side');
 }).catch(()=>{if(im.naturalWidth&&serial===request){current={image:im,mode};paint()}});
}
function route(){
 const key=location.hash.slice(1),i=models.findIndex(m=>m[0]===key);
 if(dialog.open)dialog.close();
 setModel(i<0?0:i);
 if(key==='enquire'||key==='kosher'||key==='custom')panel(key);
}
function panel(kind){
 const [id,name,price,wood,description]=models[index];
 const mail='<a class="email" href="mailto:hello@pioneercoffins.com?subject='+encodeURIComponent('Enquiry about '+name)+'">hello@pioneercoffins.com</a>';
 const construction='<details '+(kind==='kosher'?'open':'')+'><summary>Kosher construction</summary><p>All four caskets use solid wood, wooden handles, dowels and pegs. There are no metal nails, screws or hinges. The glue contains no animal products and the finish is biodegradable.</p><p>Holes in the base allow contact with the earth. The interior can be left unlined or finished in plain cotton.</p></details>';
 let html='';
 if(kind==='collection'){
 html='<h2 id="heading">Collection</h2>'+models.map(([key,title],i)=>'<a class="item" href="#'+key+'" '+(i===index?'aria-current="true"':'')+'><img src="'+key+'.webp" alt="">'+title+'</a>').join('')+'<p>Crafted from quality, locally sourced wood.</p><p>We also design and make custom caskets and coffins. <button class="under" data-panel="custom">Custom work</button></p>'+construction;
 }else if(kind==='custom'){
 html='<h2 id="heading">Custom caskets and coffins</h2><p>We design and make custom caskets and coffins.</p><p>Tell us about the person, the wood you have in mind and any details that matter to you. We’ll draw a design for you to approve before we build it.</p><a class="email" href="mailto:hello@pioneercoffins.com?subject='+encodeURIComponent('Custom casket enquiry')+'">hello@pioneercoffins.com</a><img class="shield" src="eagle-shield.png" alt="Crowned white eagle on a red shield">';
 }else if(kind==='enquire'){
 html='<h2 id="heading">Enquire about '+name+'</h2><p>Tell us where you need the casket delivered and when. We’ll reply with availability, delivery options and a full dimension sheet.</p>'+mail+'<img class="shield" src="eagle-shield.png" alt="Crowned white eagle on a red shield">';
 }else{
 html='<h2 id="heading">'+name+'</h2><p>'+description+'</p><dl><div><dt>Wood</dt><dd>'+wood+'</dd></div><div><dt>Fastening</dt><dd>Wood dowels, no metal</dd></div><div><dt>Price</dt><dd>'+price+'</dd></div></dl>'+construction+'<button class="email" data-panel="enquire">Enquire about '+name+'</button>';
 }
 $('#inside').innerHTML=html;
 dialog.showModal();dialog.scrollTop=0;$('.close').focus()
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-panel]');if(btn)panel(btn.dataset.panel);
 if(e.target.closest('.item,.brand')){e.preventDefault();dialog.close();setModel(models.findIndex(m=>'#'+m[0]===e.target.closest('a').hash))}
 if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()
});
$('.close').onclick=()=>dialog.close();
const step=d=>setModel(index+d,view%2);
$('.prev').onclick=()=>step(-1);$('.next').onclick=()=>step(1);
window.addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
});
let start;
canvas.onpointerdown=e=>{if(e.isPrimary){start=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}};
canvas.onpointercancel=()=>start=null;
canvas.onpointerup=e=>{if(!start||!e.isPrimary)return;let dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1)};
window.addEventListener('resize',paint);window.addEventListener('hashchange',route);route();
