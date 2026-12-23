'use strict';
{
const D=window.SJO,$=s=>document.querySelector(s),nf=(x,n=0)=>x.toLocaleString('sv-SE',{maximumFractionDigits:n,minimumFractionDigits:n});
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const cum=a=>{const o=new Float64Array(a.length);let s=0;a.forEach((v,i)=>o[i]=s+=v);return o};
const dec=a=>{const o=new Float64Array(a.length);let x=0,y=0;for(let i=0;i<a.length;i+=2){o[i]=x+=a[i];o[i+1]=y+=a[i+1]}return o};

/* ---------- Rutter: C är den valda ---------- */
const bb=ps=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of ps)for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1])}return[a,b,c,d]};
const trace=(q,a,close)=>{q.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)q.lineTo(a[i],a[i+1]);if(close)q.closePath()};
const TXT={v:'Sväng vänster',h:'Sväng höger',sv:'Håll vänster',sh:'Håll höger',r:'Fortsätt rakt fram',u:'Vänd om'};
const GEO={};for(const k in D.geo){const g=D.geo[k].map(dec),b=bb(g),q=new Path2D;g.forEach(p=>trace(q,p,true));
  GEO[k]={g,b,q,path:g.map(p=>{let o='M';for(let i=0;i<p.length;i+=2)o+=(p[i]-b[0]|0)+' '+(p[i+1]-b[1]|0)+' ';return o+'Z'}).join('')}}
const ROUTES=D.routes.map(x=>{const R={p:dec(x.route.p),d:cum(x.route.d),t:cum(x.route.t),e:cum(x.route.e),s:x.route.s},N=R.d.length,RP=new Path2D;trace(RP,R.p);
  const S=x.stops.map((s,i)=>({...s,...GEO[s.no],i,r:i+1,d:R.d[s.k],t:R.t[s.k]/60})),NS=S.length;
  const steps=x.steps.map(([k,t,road,to])=>({k,t,d:R.d[k],a:TXT[t],b:road[0].toUpperCase()+road.slice(1)+(to?' mot '+to:'')}));
  const byStop=S.map((s,i)=>steps.filter(t=>t.d>(i?S[i-1].d:-1)&&t.d<=s.d)),tail=steps.filter(t=>t.d>S[NS-1].d);
  return{...x,R,N,S,NS,RP,RB:bb([R.p]),steps,byStop,tail,KM:R.d[N-1]/1000,DRIVE:R.t[N-1]/60,label:x.id=='orig'?'Ursprungliga rutten':`${x.id=='k140'?'Rekordrutten':'Korta rutten'}, ${NS} sjöar`,LEG:[0,1,2].map(i=>[x.names[i],x.names[i+1]])}});
let C,R,N,S,NS,RP,RB,KM,DRIVE,LEG,steps,byStop,tail;
const use=c=>{C=c;({R,N,S,NS,RP,RB,KM,DRIVE,LEG,steps,byStop,tail}=c)};use(ROUTES[0]);
const legOf=d=>d<R.d[C.route.legs[0]]?0:d<R.d[C.route.legs[1]]?1:2;
const bs=(a,v)=>{let l=0,h=a.length-1;while(l<h){const m=(l+h+1)>>1;a[m]<=v?l=m:h=m-1}return l};
const lerpAt=(src,dst,v)=>{const i=Math.min(bs(src,v),N-2),q=src[i+1]-src[i];return dst[i]+(q?clamp((v-src[i])/q,0,1):0)*(dst[i+1]-dst[i])};

/* ---------- Inställningar ---------- */
const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const midsummer=()=>{const n=new Date();for(let y=n.getFullYear();;y++)for(let k=20;k<27;k++){const d=new Date(y,5,k,12);if(d.getDay()==6&&d>n)return iso(d)}};
const DEF=()=>({date:midsummer(),time:'07:30',goal:100,stop:4.5,tempo:100,walk:5,breaks:2,man:{},done:{},live:0,rt:'orig',goals:{}});
let st=DEF();try{st={...st,...JSON.parse(localStorage.getItem('sjoar100')||'{}')}}catch{}
const goalOf=()=>Math.min(NS,st.goals[C.id]??(C.id=='orig'?st.goal:NS));use(ROUTES.find(x=>x.id==st.rt)||ROUTES[0]);
const save=()=>{try{localStorage.setItem('sjoar100',JSON.stringify(st))}catch{}};
const TZ='Europe/Stockholm',tzf=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'});
const parts=ms=>{const o={};for(const p of tzf.formatToParts(ms))o[p.type]=+p.value;return o};
const tzo=ms=>{const p=parts(ms);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(ms/6e4)*6e4}; // svensk tid, oavsett enhetens tidszon
const startMs=()=>{if(st.live)return st.live;const t=Date.parse(`${st.date}T${st.time||'07:30'}Z`);return isNaN(t)?Date.now():t-tzo(t-tzo(t))};

/* ---------- Sol ---------- */
const rad=Math.PI/180;
function alt(ms){const n=ms/864e5-10957.5,L=(280.46+.9856474*n)*rad,g=(357.528+.9856003*n)*rad,l=L+(1.915*Math.sin(g)+.02*Math.sin(2*g))*rad,e=23.439*rad;
  const dc=Math.asin(Math.sin(e)*Math.sin(l)),ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),H=((18.697375+24.06570982441908*n)*15+15.2)*rad-ra;
  return Math.asin(Math.sin(57.2*rad)*Math.sin(dc)+Math.cos(57.2*rad)*Math.cos(dc)*Math.cos(H))/rad}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const PAL=[[-12,'#0e1f1c','#34586d','#1a3331','#0a1526','#8fa7a8'],[-6,'#1c2c33','#8a7f9b','#2b444a','#3a3a63','#b3b7bd'],[-1,'#45433b','#f0a58c','#5d5f57','#e58a72','#e2d2c0'],[4,'#57643f','#f8cf93','#70805a','#f6c27a','#efe6cc'],[14,'#3f7355','#abdff2','#5b9079','#86c8ea','#e3efdf']].map(a=>[a[0],...a.slice(1).map(hex)]);
const pal=a=>{let i=0;while(i<PAL.length-2&&a>PAL[i+1][0])i++;const p=PAL[i],q=PAL[i+1],f=clamp((a-p[0])/(q[0]-p[0]),0,1);return[1,2,3,4,5].map(k=>p[k].map((v,j)=>Math.round(v+(q[k][j]-v)*f)))};
const rgb=(c,a=1)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const light=ms=>{const a=alt(ms),up=alt(ms+6e5)>a;return a>6?'Dagsljus':a>-.83?'Låg sol':a>-6?(up?'Gryning':'Skymning'):a>-12?'Mörkt':'Natt'};

/* ---------- Tidsplan ---------- */
let P;
function plan(){
  const forced=s=>st.done[s.no]?0:st.man[s.no];
  const on=new Set(S.filter(s=>forced(s)!==1).map(s=>s.i));
  for(const s of S.filter(s=>forced(s)===undefined).sort((a,b)=>b.m-a.m)){if(on.size<=goalOf())break;on.delete(s.i)}
  const act=S.filter(s=>on.has(s.i)),tf=100/st.tempo,ev=[];let extra=0,walk=0;
  const brk=new Map();for(let i=1;i<=st.breaks;i++){const w=DRIVE*i/(st.breaks+1),s=act.reduce((a,b)=>Math.abs(b.t-w)<Math.abs(a.t-w)?b:a);brk.set(s.i,(brk.get(s.i)||0)+15)}
  const at=new Map();
  for(const s of S){const arr=s.t*tf+extra;if(!on.has(s.i)){at.set(s.i,{s,arr,dep:arr,skip:1,walk:0,br:0});continue}
    const w=s.m<=40?0:2*s.m*1.25/(st.walk*1000/60),b=brk.get(s.i)||0;walk+=w;extra+=st.stop+w+b;const o={s,arr,dep:s.t*tf+extra,walk:w,br:b};at.set(s.i,o);ev.push(o)}
  const drive=DRIVE*tf;P={act,on,at,ev,tf,drive,walk,stop:act.length*st.stop,brk:st.breaks*15,total:drive+extra,t0:startMs()};
}
function pos(c){ // klocka i minuter -> plats
  let l=0,h=P.ev.length;while(l<h){const m=(l+h)>>1;P.ev[m].arr<=c?l=m+1:h=m}
  const e=P.ev[l-1],nx=P.ev[l];if(e&&c<e.dep)return{d:e.s.d,at:e,next:nx,n:l};
  const t=(e?e.s.t*P.tf+(c-e.dep):c)/P.tf*60;return{d:lerpAt(R.t,R.d,clamp(t,0,R.t[N-1])),next:nx,n:l}}
const hhmm=ms=>new Date(ms).toLocaleTimeString('sv-SE',{timeZone:TZ,hour:'2-digit',minute:'2-digit'});
const T=c=>hhmm(P.t0+c*6e4),dur=m=>{m=Math.round(m);const h=Math.floor(m/60);return h?`${h} h ${m%60} min`:`${m} min`};
const km=m=>m<950?`${Math.round(m/10)*10} m`:`${nf(m/1000,m<1e5?1:0)} km`;
const MAXW=matchMedia('(pointer:coarse)').matches?3:9; // Google Maps tar högst 3 mellanpunkter i mobilen, 9 på dator
const ll=c=>c[0]+','+c[1],gurl=(from,via,to,go)=>'https://www.google.com/maps/dir/?api=1&travelmode=driving'+(from?'&origin='+encodeURIComponent(ll(from)):'')+(via.length?'&waypoints='+encodeURIComponent(via.map(ll).join('|')):'')+'&destination='+encodeURIComponent(ll(to))+(go?'&dir_action=navigate':'');
const gleg=s=>gurl(s.i?S[s.i-1].c:C.start,s.v||[],s.c); // från förra sjön, exakt längs rutten
const ghere=(s,d)=>gurl(null,S.slice(0,s.i+1).flatMap(q=>q.v||[]).filter(v=>v[2]>d+150&&v[2]<s.d).slice(-MAXW),s.c,1); // från där du är

/* ---------- Karta ---------- */
const cv=$('#map'),cx=cv.getContext('2d'),base=document.createElement('canvas'),bx=base.getContext('2d');
let W=0,H=0,dpr=1,V={x:D.w/2,y:D.h/2,s:.01},goalV=null,clock=0,playing=false,speed=1,follow=true,sel=null,hov=null,dirty=true,baseKey='',gps=null;
const need=()=>{dirty=true};
const chunks=(list,close)=>{const m=new Map();for(const ps of list){const b=bb(ps),k=(((b[0]+b[2])/2/D.w*14)|0)+'_'+(((b[1]+b[3])/2/D.h*8)|0);let c=m.get(k);if(!c)m.set(k,c={q:new Path2D,b:[...b]});ps.forEach(p=>trace(c.q,p,close));c.b=[Math.min(c.b[0],b[0]),Math.min(c.b[1],b[1]),Math.max(c.b[2],b[2]),Math.max(c.b[3],b[3])]}return[...m.values()]};
const G={lakes:chunks(D.lakes.map(l=>l.map(dec)),true),r0:chunks(D.roads.filter(r=>r[0]==0).map(r=>[dec(r[1])])),r1:chunks(D.roads.filter(r=>r[0]>0).map(r=>[dec(r[1])])),mn:chunks(D.minor.map(r=>[dec(r)]))};
const relief=new Image;relief.onload=()=>{baseKey='';need()};relief.src='relief.webp';
const sx=x=>(x-V.x)*V.s+W/2,sy=y=>(y-V.y)*V.s+H/2,vis=(b,m=0)=>sx(b[2])>-m&&sx(b[0])<W+m&&sy(b[3])>-m&&sy(b[1])<H+m;
const world=c=>c.setTransform(dpr*V.s,0,0,dpr*V.s,dpr*(W/2-V.x*V.s),dpr*(H/2-V.y*V.s));
function insets(){const h=cv.getBoundingClientRect(),full=$('#hero').classList.contains('full'),pl=$('#player').offsetHeight,sg=$('#sign'),mob=innerWidth<=820;
  return mob?{l:14,r:14,t:full?20:$('.title').offsetHeight+34,b:pl+(sg.hidden?0:sg.offsetHeight)+22}:{l:40,r:70,t:full?40:h.height*.2,b:pl+30}}
function fitBox(b,max=.2){const q=insets(),w=W-q.l-q.r,h=H-q.t-q.b,s=Math.min(w/(b[2]-b[0]),h/(b[3]-b[1]),max);return{s,x:(b[0]+b[2])/2-(q.l-q.r)/2/s,y:(b[1]+b[3])/2-(q.t-q.b)/2/s}}
const fitAll=()=>{return fitBox([RB[0]-900,RB[1]-900,RB[2]+900,RB[3]+900])};
function drawBase(p){
  const key=[V.x|0,V.y|0,V.s.toFixed(6),W,H,p.join()].join('|');if(key===baseKey)return;baseKey=key;
  const[land,lk,dim]=p;bx.setTransform(dpr,0,0,dpr,0,0);bx.fillStyle=rgb(land);bx.fillRect(0,0,W,H);
  if(relief.complete&&relief.naturalWidth){world(bx);bx.globalCompositeOperation='overlay';bx.globalAlpha=.75;bx.drawImage(relief,0,0,D.w,D.h);bx.globalAlpha=1;bx.globalCompositeOperation='source-over'}
  world(bx);bx.fillStyle=rgb(dim.map((v,i)=>Math.round(v*.45+lk[i]*.55)),.8);for(const c of G.lakes)if(vis(c.b))bx.fill(c.q,'evenodd');
  bx.lineJoin='round';const rd=p[4],line=(g,w,a)=>{bx.strokeStyle=rgb(rd,a);bx.lineWidth=w/V.s;for(const c of g)if(vis(c.b))bx.stroke(c.q)};
  if(V.s>.022)line(G.mn,V.s>.05?1.6:.8,.32);line(G.r1,V.s>.03?2:.7,V.s>.03?.42:.2);line(G.r0,V.s>.03?3.4:1.5,.5);
}
const visited=s=>st.live?!!st.done[s.no]:P.on.has(s.i)&&P.at.get(s.i).arr<=clock;
const over=()=>{const o=cv.getBoundingClientRect();return['.title','#sign','#lake','#player','.zoom'].map(q=>$(q)).filter(e=>!e.hidden&&e.offsetHeight).map(e=>{const r=e.getBoundingClientRect();return[r.left-o.left-4,r.top-o.top-4,r.right-o.left+4,r.bottom-o.top+4]})};
function label(boxes,t,x,y,size,w,col,force){cx.font=`${w} ${size}px Overpass,sans-serif`;const tw=cx.measureText(t).width/2+4;if(x>-20&&x<W+20)x=clamp(x,tw+4,W-tw-4);const b=[x-tw,y-size*.7,x+tw,y+size*.5];
  if(!force&&boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))return;boxes.push(b);cx.lineWidth=3.5;cx.strokeStyle='rgba(8,24,26,.72)';cx.strokeText(t,x,y);cx.fillStyle=col;cx.fillText(t,x,y)}
function drawMap(){
  const now=pos(clock),ms=P.t0+clock*6e4,p=pal(alt(ms)),lk=p[1],dk=alt(ms)<-1;drawBase(p);
  cx.setTransform(1,0,0,1,0,0);cx.drawImage(base,0,0);world(cx);
  const Y=[255,205,28];
  for(const s of S)if(vis(s.b,20)){const on=P.on.has(s.i),v=visited(s);cx.fillStyle=v?rgb(Y.map((c,i)=>Math.round(c*.86+lk[i]*.14))):rgb(lk,on?1:.6);cx.fill(s.q,'evenodd');
    if(s===sel||s===hov){cx.strokeStyle='#fff';cx.lineWidth=3/V.s;cx.stroke(s.q)}}
  cx.lineJoin=cx.lineCap='round';const lw=V.s>.05?6:V.s>.02?4.5:3;
  cx.strokeStyle='rgba(6,24,30,.75)';cx.lineWidth=(lw+3)/V.s;cx.stroke(RP);cx.strokeStyle='#fff';cx.lineWidth=lw/V.s;cx.stroke(RP);
  const i=Math.min(bs(R.d,now.d),N-2),f=(now.d-R.d[i])/Math.max(1,R.d[i+1]-R.d[i]);let px=R.p[2*i]+f*(R.p[2*i+2]-R.p[2*i]),py=R.p[2*i+1]+f*(R.p[2*i+3]-R.p[2*i+1]);
  if(now.d>0){cx.beginPath();cx.moveTo(R.p[0],R.p[1]);for(let k=1;k<=i;k++)cx.lineTo(R.p[2*k],R.p[2*k+1]);cx.lineTo(px,py);cx.strokeStyle='#ffcd1c';cx.stroke()}
  cx.setTransform(dpr,0,0,dpr,0,0);cx.textAlign='center';cx.textBaseline='middle';
  const boxes=over(),big=V.s>.026;
  for(const s of S){const x=sx(R.p[2*s.k]),y=sy(R.p[2*s.k+1]);s.X=x;s.Y=y;if(x<-20||x>W+20||y<-20||y>H+20)continue;const on=P.on.has(s.i),v=visited(s);
    if(V.s>.045&&s.m>40){cx.setLineDash([3,5]);cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();cx.moveTo(x,y);cx.lineTo(sx(s.w[0]),sy(s.w[1]));cx.stroke();cx.setLineDash([])}
    cx.beginPath();cx.arc(x,y,big?11:on?3.4:2.4,0,7);cx.fillStyle=v?'#ffcd1c':on?'#0a4f97':'#6b7c88';cx.fill();cx.lineWidth=big?2:1.3;cx.strokeStyle=v?'#0d2233':'#fff';cx.stroke();
    if(big){cx.font='800 11px Overpass,sans-serif';cx.fillStyle=v?'#0d2233':'#fff';cx.fillText(s.r,x,y+1);boxes.push([x-11,y-11,x+11,y+11])}}
  if(V.s>.03)for(const g of C.gates){const x=sx(R.p[2*g.k]),y=sy(R.p[2*g.k+1]);cx.fillStyle='#d63031';cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();cx.rect(x-9,y-4,18,8);cx.fill();cx.stroke();boxes.push([x-10,y-6,x+10,y+6])}
  // orter och sjönamn
  const lim=V.s>.06?3:V.s>.024?2:V.s>.013?1:0,must={Klavreström:1,Lammhult:1,Stenberga:1};
  for(const q of [...D.places].sort((a,b)=>(must[b[0]]&&b[1]<3?1:0)-(must[a[0]]&&a[1]<3?1:0)||a[1]-b[1])){if(q[1]>lim&&!(must[q[0]]&&q[1]<3))continue;const x=sx(q[2]),y=sy(q[3]);if(x<0||x>W||y<0||y>H)continue;label(boxes,q[0],x,y,q[1]<2?16:q[1]<3?14:13,700,'#fff')}
  if(V.s>.018)for(const s of [...S].sort((a,b)=>b.a-a.a)){if(!vis(s.b))continue;const w=(s.b[2]-s.b[0])*V.s;if(w<46&&V.s<.045)continue;label(boxes,s.n,sx((s.b[0]+s.b[2])/2),sy((s.b[1]+s.b[3])/2),clamp(12+w/60,13,19),600,visited(s)?'#ffe88a':'#e4f7ff')}
  // bilen
  if(gps&&st.live){px=gps.x;py=gps.y}const cxx=sx(px),cyy=sy(py),j=Math.min(i+3,N-1),an=Math.atan2(R.p[2*j+1]-py,R.p[2*j]-px);
  if(dk&&!now.at){const r=clamp(V.s*2600,46,170),g=cx.createRadialGradient(cxx,cyy,4,cxx,cyy,r);g.addColorStop(0,'rgba(255,240,190,.75)');g.addColorStop(1,'rgba(255,240,190,0)');cx.fillStyle=g;cx.beginPath();cx.moveTo(cxx,cyy);cx.arc(cxx,cyy,r,an-.42,an+.42);cx.fill()}
  cx.save();cx.translate(cxx,cyy);
  if(now.at){cx.strokeStyle='#ffcd1c';cx.lineWidth=3;cx.beginPath();cx.arc(0,0,20,-1.57,-1.57+6.283*clamp((clock-now.at.arr)/(now.at.dep-now.at.arr),0,1));cx.stroke()}
  cx.rotate(an);cx.beginPath();cx.moveTo(16,0);cx.lineTo(-10,11);cx.lineTo(-5,0);cx.lineTo(-10,-11);cx.closePath();cx.fillStyle='#ffcd1c';cx.fill();cx.lineWidth=3;cx.strokeStyle='#0d2233';cx.stroke();cx.restore();
  return{px,py}
}

/* ---------- Höjdprofil och himmel ---------- */
const pc=$('#prof'),pg=pc.getContext('2d'),pb=document.createElement('canvas');let PW=0,PH=0,span=1440;
const eAt=c=>lerpAt(R.d,R.e,pos(c).d);
function drawProfBase(){
  const r=pc.getBoundingClientRect();if(!r.width)return;PW=r.width;PH=r.height;pc.width=pb.width=PW*dpr;pc.height=pb.height=PH*dpr;span=Math.max(P.total,1440)+20;
  const g=pb.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);const h=PH-19,ex=[];
  for(let x=0;x<PW;x++){const c=x/PW*span,q=pal(alt(P.t0+c*6e4));g.fillStyle=rgb(q[3]);g.fillRect(x,0,1.5,h);ex.push(c>P.total?null:h-4-(eAt(c)-100)/190*(h-16))}
  g.beginPath();g.moveTo(0,h);let l=0;ex.forEach((y,x)=>{if(y!=null){g.lineTo(x,y);l=x}});g.lineTo(l,h);g.closePath();g.fillStyle='#0f2e27';g.fill();
  if(P.total>1440){const a=1440/span*PW,b=P.total/span*PW;g.fillStyle='rgba(214,48,49,.42)';g.fillRect(a,0,b-a,h)}
  for(const e of P.ev){g.fillStyle=e.br?'#ffcd1c':'#d9f1fb';g.fillRect(e.arr/span*PW,h-(e.br?13:8),Math.max(1.2,(e.dep-e.arr)/span*PW*.55),e.br?13:8)}
  g.fillStyle='#fff';g.fillRect(1440/span*PW-1,0,2,h);
  g.font='600 13px Overpass,sans-serif';g.textBaseline='middle';const step=PW<560?4:2;
  let c=(60-parts(P.t0).minute)%60;for(;c<span;c+=60){const H0=parts(P.t0+c*6e4+1).hour;if(H0%step)continue;const x=c/span*PW;if(x>PW-32||x<14)continue;g.fillStyle='#ffffff55';g.fillRect(x,h,1,4);g.fillStyle='#fff';g.textAlign='center';g.fillText(pad(H0)+(PW<560?'':':00'),x,h+12)}
  g.textAlign='right';g.fillStyle='#fff';g.font='800 13px Overpass,sans-serif';g.lineWidth=3;g.strokeStyle='#0d2233aa';g.strokeText('24 h',1440/span*PW-6,10);g.fillText('24 h',1440/span*PW-6,10);
}
function drawProf(){if(!PW)return;pg.setTransform(1,0,0,1,0,0);pg.clearRect(0,0,pc.width,pc.height);pg.drawImage(pb,0,0);pg.setTransform(dpr,0,0,dpr,0,0);const x=clamp(clock/span*PW,2,PW-2);pg.fillStyle='#ffcd1c';pg.strokeStyle='#0d2233';pg.lineWidth=2;pg.fillRect(x-1.5,0,3,PH-19);pg.beginPath();pg.arc(x,7,6,0,7);pg.fill();pg.stroke()}

/* ---------- Vägvisaren ---------- */
const ARW={v:'M19 21v-7a4 4 0 0 0-4-4H4m5-5-5 5 5 5',h:'M5 21v-7a4 4 0 0 1 4-4h11m-5-5 5 5-5 5',sv:'M16 21v-7L7 5m0 7V5h7',sh:'M8 21v-7l9-9m0 7V5h-7',r:'M12 21V4m-6 6 6-6 6 6',u:'M18 21V9a5 5 0 0 0-10 0v8m-4-4 4 4 4-4',b:'M3 20V7h3v13M6 10l15-4v4L6 14',m:'M5 21V4h13l-3 4 3 4H5',w:'M2 9c3-3 5-3 7 0s4 3 6 0 4-3 7 0M2 16c3-3 5-3 7 0s4 3 6 0 4-3 7 0'};
const ico=t=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARW[t]}"/></svg>`;
const nextStop=()=>{if(!st.live)return null;let last=-1;for(const s of P.act)if(st.done[s.no])last=s.i;return P.act.find(s=>s.i>last&&!st.done[s.no])};
function delay(){if(!st.live)return 0;let l=null;for(const s of P.act)if(st.done[s.no])l=s;return l?(st.done[l.no]-st.live)/6e4-P.at.get(l.i).dep:0}
let signKey='';
function sign(){
  const q=pos(clock),el=$('#sign');let h;
  if(st.live){const s=nextStop(),dl=Math.round(delay());
    if(!s)h=`<div class="to">Klart!</div><div class="nm">${Object.keys(st.done).length} sjöar tagna</div><div class="acts"><button data-a="stoplive">Avsluta</button></div>`;
    else{const cd=gps?.d??q.d,left=s.d-cd,tn=steps.find(t=>t.d>cd+10&&t.d<s.d-20);
      h=`<div class="to">Nästa sjö, nummer ${s.r}</div><div class="nm">${s.n}<span>${left<60?'Framme':km(left)}</span></div>
      ${tn?`<div class="turn">${ico(tn.t)}<div><b>${tn.a} om ${km(tn.d-cd)}</b>${tn.b}</div></div>`:''}
      <div class="late">${dl>1?`${dur(dl)} efter schemat`:dl<-1?`${dur(-dl)} före schemat`:'I fas med schemat'}, mål ${T(P.total+dl)}</div>
      <div class="acts"><button class="yel" data-a="done" data-i="${s.i}">Sjön tagen</button><a class="btn" target="_blank" rel="noopener" href="${ghere(s,cd)}">Navigera</a></div><div class="acts"><button data-a="skip" data-i="${s.i}">Hoppa över</button><button data-a="stoplive">Avsluta</button></div>`}}
  else if(q.at){const e=q.at;h=`<div class="to">Vid sjö ${q.n} av ${P.act.length}</div><div class="nm">${e.s.n}<span>${Math.max(1,Math.ceil(e.dep-clock))} min</span></div><div class="turn">${ico('w')}<div><b>${nf(e.s.a,e.s.a<10?1:0)} hektar</b>${e.s.m>40?`${e.s.m} m att gå från vägen`:'Alldeles intill vägen'}${e.br?', paus 15 min':''}</div></div>`}
  else if(q.next){const e=q.next,tn=steps.find(t=>t.d>q.d+5&&t.d<e.s.d-20);h=`<div class="to">Nästa sjö, framme ${T(e.arr)}</div><div class="nm">${e.s.n}<span>${km(e.s.d-q.d)}</span></div><div class="turn">${tn?ico(tn.t)+`<div><b>${tn.a} om ${km(tn.d-q.d)}</b>${tn.b}</div>`:ico('r')+`<div><b>Följ vägen</b>Sjön är nästa stopp</div>`}</div>`}
  else h=`<div class="to">Alla sjöar tagna</div><div class="nm">Mål: Klavreström<span>${km(R.d[N-1]-q.d)}</span></div>`;
  if(h!==signKey){signKey=h;el.innerHTML=h}
  const ms=P.t0+clock*6e4;$('#clock').textContent=hhmm(ms);$('#light').textContent=new Date(ms).toLocaleDateString('sv-SE',{timeZone:TZ,...(innerWidth>820&&{weekday:'short'}),day:'numeric',month:'short'})+', '+light(ms).toLowerCase();
  $('#count').textContent=(st.live?P.act.filter(s=>st.done[s.no]).length:q.n)+' / '+P.act.length;
  const sc=$('#scrub');if(document.activeElement!==sc||playing)sc.value=clock/span*1000;sc.setAttribute('aria-valuetext',hhmm(ms));
}

/* ---------- Loop ---------- */
let lt=0;
function frame(t){
  const dt=Math.min(.05,(t-lt)/1000||0);lt=t;
  if(playing){clock+=dt*13*speed;if(clock>=P.total){clock=P.total;setPlay(false)}need();if(follow)goalV=cam()}
  if(goalV){const k=RM?1:1-Math.exp(-dt*(playing?3.2:5)),ls=Math.log(V.s)+(Math.log(goalV.s)-Math.log(V.s))*k;V.s=Math.exp(ls);V.x+=(goalV.x-V.x)*k;V.y+=(goalV.y-V.y)*k;need();
    if(!playing&&Math.abs(goalV.x-V.x)*V.s<.4&&Math.abs(goalV.y-V.y)*V.s<.4&&Math.abs(goalV.s/V.s-1)<.002){V={...goalV};goalV=null}}
  if(dirty){dirty=false;drawMap();drawProf();sign()}
  requestAnimationFrame(frame)}
function cam(){const d=gps&&st.live?gps.d:pos(clock).d,x=gps&&st.live?gps.x:lerpX(d,0),y=gps&&st.live?gps.y:lerpX(d,1),q=insets(),s=Math.max(.034,Math.min(.05,W/20000));return{s,x:x-(q.l-q.r)/2/s,y:y-(q.t-q.b)/2/s}}
const lerpX=(d,o)=>{const i=Math.min(bs(R.d,d),N-2),f=(d-R.d[i])/Math.max(1,R.d[i+1]-R.d[i]);return R.p[2*i+o]+f*(R.p[2*i+2+o]-R.p[2*i+o])};
const PI='<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>',PA='<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
function setPlay(v){playing=v;if(v&&clock>=P.total-1)clock=0;if(v)closeLake();$('#play').innerHTML=v?PA:PI;$('#play').setAttribute('aria-label',v?'Pausa':'Spela upp resan');need()}
function resize(){const r=cv.getBoundingClientRect();if(!r.width)return;$('#hero').style.setProperty('--ph',$('#player').offsetHeight+'px');const o=W;W=r.width;H=r.height;dpr=Math.min(devicePixelRatio||1,2);cv.width=base.width=W*dpr;cv.height=base.height=H*dpr;baseKey='';drawProfBase();if(!o||!playing&&!sel&&!st.live&&clock==0){V=fitAll();goalV=null}need()}

/* ---------- Kartans reglage ---------- */
const pts=new Map();let drag=null,moved=0;
const zoomAt=(f,x=W/2,y=H/2)=>{goalV=null;const s=clamp(V.s*f,.004,.6),wx=(x-W/2)/V.s+V.x,wy=(y-H/2)/V.s+V.y;V={s,x:wx-(x-W/2)/s,y:wy-(y-H/2)/s};stopFollow();need()};
const stopFollow=()=>{if(playing&&follow)setFollow(false)};
const setFollow=v=>{follow=v;$('#follow').setAttribute('aria-pressed',v);goalV=v?cam():fitAll();need()};
const loc=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const inside=(s,x,y)=>{if(x<s.b[0]||x>s.b[2]||y<s.b[1]||y>s.b[3])return false;let c=false;for(const p of s.g)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!=(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
const hit=(x,y,r=13)=>{let b=null,bd=r;for(const s of S){const d=Math.hypot(s.X-x,s.Y-y);if(d<bd){bd=d;b=s}}if(b)return b;const wx=(x-W/2)/V.s+V.x,wy=(y-H/2)/V.s+V.y;return S.find(s=>inside(s,wx,wy))||null};
cv.onpointerdown=e=>{pts.set(e.pointerId,loc(e));cv.setPointerCapture(e.pointerId);moved=0;cv.classList.add('drag');goalV=null};
cv.onpointermove=e=>{const p=loc(e);
  if(!pts.size){const h=hit(...p),tp=$('#tip');if(h!==hov){hov=h;need()}tp.hidden=!h;if(h){tp.textContent=`${h.r}. ${h.n}`;tp.style.left=p[0]+'px';tp.style.top=p[1]+'px'}cv.style.cursor=h?'pointer':'';return}
  const o=pts.get(e.pointerId);if(!o)return;const dx=p[0]-o[0],dy=p[1]-o[1];moved+=Math.abs(dx)+Math.abs(dy);
  if(pts.size==2){const q=[...pts.entries()].find(([k])=>k!==e.pointerId)[1],a=Math.hypot(o[0]-q[0],o[1]-q[1]),b=Math.hypot(p[0]-q[0],p[1]-q[1]);zoomAt(b/Math.max(a,1),(p[0]+q[0])/2,(p[1]+q[1])/2);V.x-=dx/2/V.s;V.y-=dy/2/V.s}
  else{V.x-=dx/V.s;V.y-=dy/V.s;if(moved>8)stopFollow()}pts.set(e.pointerId,p);$('#tip').hidden=true;need()};
const up=e=>{if(pts.has(e.pointerId)&&e.type=='pointerup'&&moved<8){const h=hit(...loc(e),e.pointerType=='touch'?24:13);h?openLake(h):closeLake()}pts.delete(e.pointerId);cv.classList.remove('drag')};
cv.onpointerup=cv.onpointercancel=up;cv.onpointerleave=()=>{$('#tip').hidden=true;if(hov){hov=null;need()}};
let hinted=0;
cv.addEventListener('wheel',e=>{const full=$('#hero').classList.contains('full');if(!full&&!e.ctrlKey&&!e.metaKey){if(!hinted++)toast('Håll Ctrl och scrolla för att zooma');return}e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.006:.0022)),...loc(e))},{passive:false});
cv.onkeydown=e=>{const k={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.key];if(k){V.x+=k[0]/V.s;V.y+=k[1]/V.s;goalV=null;need();e.preventDefault()}else if(e.key=='+')zoomAt(1.5);else if(e.key=='-')zoomAt(1/1.5)};
$('#zin').onclick=()=>zoomAt(1.6);$('#zout').onclick=()=>zoomAt(1/1.6);$('#zfit').onclick=()=>{if(playing)setPlay(false);closeLake();goalV=fitAll();need()};
const setFull=v=>{$('#hero').classList.toggle('full',v);document.body.style.overflow=v?'hidden':'';$('#zfull').setAttribute('aria-label',v?'Stäng stor karta':'Stor karta');resize()};
$('#zfull').onclick=()=>setFull(!$('#hero').classList.contains('full'));
addEventListener('keydown',e=>{if(e.key=='Escape'){if(sel)closeLake();else if($('#hero').classList.contains('full'))setFull(false)}});
$('#play').onclick=()=>setPlay(!playing);
$('#follow').onclick=()=>setFollow(!follow);
$('#speed').onclick=()=>{speed=speed==1?3:speed==3?.3:1;$('#speed').textContent=String(speed).replace('.',',')+'×'};
const jump=n=>{setPlay(false);const l=P.ev,i=n>0?l.findIndex(e=>e.arr>clock+.01):l.findLastIndex(e=>e.arr<clock-.01);if(i<0)return;clock=l[i].arr+.001;goalV=cam();need()};
$('#prev').onclick=()=>jump(-1);$('#next').onclick=()=>jump(1);
$('#scrub').oninput=e=>{setPlay(false);clock=clamp(e.target.value/1000*span,0,P.total);if(follow&&V.s>.025)goalV=cam();need()};

/* ---------- Sjökortet ---------- */
function openLake(s,scroll){sel=s;setPlay(false);const a=P.at.get(s.i),el=$('#lake'),dn=st.done[s.no];
  el.innerHTML=`<button class="x" data-a="close" aria-label="Stäng">×</button><h3>${s.r}. ${s.n}</h3><dl><dt>${a.skip?'Passeras':'Framme'}</dt><dd>${T(a.arr)}, ${light(P.t0+a.arr*6e4).toLowerCase()}</dd><dt>Längs rutten</dt><dd>${nf(s.d/1000,1)} km</dd><dt>Yta</dt><dd>${nf(s.a,s.a<10?1:0)} hektar</dd><dt>Höjd</dt><dd>${s.h} m ö.h.</dd><dt>Från vägen</dt><dd>${s.m} m${a.walk?`, ${Math.round(a.walk)} min gång`:''}</dd></dl>
  ${s.o||s.u||s.x?`<p class="note">${[s.o&&`Stod som ${s.o} i gamla listan.`,s.x,s.u&&!s.x&&'Sjön saknar namn i kartdatan och är placerad utifrån listans ordning. Kontrollera på plats.'].filter(Boolean).join(' ')}</p>`:''}
  <div class="acts"><a class="btn" target="_blank" rel="noopener" href="${gurl(null,[],s.c)}">Navigera</a><button data-a="${dn?'undo':'done'}" data-i="${s.i}">${dn?'Ångra tagen':'Sjön tagen'}</button><button data-a="${a.skip?'include':'skip'}" data-i="${s.i}">${a.skip?'Ta med':'Hoppa över'}</button></div>`;
  el.hidden=false;if(innerWidth<=820)$('#sign').style.visibility='hidden';
  const m=Math.max(1400,(s.b[2]-s.b[0])*.35),x=R.p[2*s.k],y=R.p[2*s.k+1];goalV=fitBox([Math.max(s.b[0],x-9000)-m,Math.max(s.b[1],y-9000)-m,Math.min(s.b[2],x+9000)+m,Math.min(s.b[3],y+9000)+m],.12);
  if(scroll){$('#hero').scrollIntoView()}need()}
function closeLake(){sel=null;$('#lake').hidden=true;$('#sign').style.visibility='';need()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const s=S[b.dataset.i],a=b.dataset.a;
  if(a=='close')return closeLake();if(a=='lake')return openLake(s,true);if(a=='stoplive')return endLive();
  if(a=='done'){st.done[s.no]=Date.now();toast(`${s.n} tagen!`)}if(a=='undo')delete st.done[s.no];
  if(a=='skip'){st.man[s.no]=1;delete st.done[s.no];toast(`${s.n} hoppas över. ${goalOf()<NS?'En reserv tas in om det finns.':''}`)}if(a=='include')st.man[s.no]=0;
  save();refresh();if(st.live)tick();if(sel)openLake(sel)});

/* ---------- Skarpt läge ---------- */
let watch=null,wl=null;
async function goLive(){if(!st.live){if(!confirm('Starta resan nu? Klockan börjar gå och avprickade sjöar nollställs.'))return;st.live=Date.now();st.done={};save()}
  setPlay(false);closeLake();$('#hero').classList.add('islive');$('#live').hidden=true;$('#speed').hidden=$('#play').hidden=$('#prev').hidden=$('#next').hidden=true;$('#scrub').disabled=true;follow=true;$('#follow').setAttribute('aria-pressed',true);
  refresh();tick();goalV=cam();
  if(navigator.geolocation)watch=navigator.geolocation.watchPosition(p=>{const n=D.z,la=p.coords.latitude,lo=p.coords.longitude,x=(lo+180)/360*n-D.o[0],y=(1-Math.asinh(Math.tan(la*rad))/Math.PI)/2*n-D.o[1];
    const nx=nextStop(),hi=nx?nx.k+60:N,done=P.act.filter(s=>st.done[s.no]).pop(),lo2=done?done.k-20:0;let b=1e12,bi=0;for(let i=Math.max(0,lo2);i<Math.min(N,hi);i++){const q=(R.p[2*i]-x)**2+(R.p[2*i+1]-y)**2;if(q<b){b=q;bi=i}}
    gps={x,y,d:R.d[bi]};if(follow)goalV=cam();need()},()=>toast('Ingen GPS. Positionen uppskattas från tidsplanen.'),{enableHighAccuracy:true,maximumAge:5000});
  else toast('Ingen GPS. Positionen uppskattas från tidsplanen.');
  try{wl=await navigator.wakeLock?.request('screen')}catch{}}
function endLive(){if(!confirm('Avsluta resan? Avprickade sjöar sparas.'))return;st.live=0;save();if(watch!=null)navigator.geolocation.clearWatch(watch);wl?.release?.();gps=null;$('#hero').classList.remove('islive');for(const i of['live','speed','play','prev','next'])$('#'+i).hidden=false;$('#scrub').disabled=false;clock=0;refresh();goalV=fitAll()}
function tick(){if(!st.live)return;const s=nextStop(),e=s&&P.at.get(s.i);clock=clamp((Date.now()-st.live)/6e4-delay(),0,e?Math.max(e.arr,e.dep-.01):P.total);need()}
setInterval(tick,5000);document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&st.live){tick();try{wl=await navigator.wakeLock?.request('screen')}catch{}}});
$('#live').onclick=goLive;

/* ---------- Tidsplan på sidan ---------- */
const F={goal:v=>v+' st',stop:v=>nf(+v,v%1?1:0)+' min',tempo:v=>v+' %',walk:v=>nf(+v,v%1?1:0)+' km/h',breaks:v=>v+' × 15 min'};
function renderPlan(){
  const left=1440-P.total,mx=(1440-P.drive-P.walk-P.brk)/P.act.length,n=P.act.length;
  $('#verdict').textContent=st.live?`Startade ${hhmm(st.live)}. Mål senast ${T(1440)}.`:`${n} sjöar, ${nf(KM)} km. Start ${T(0)}, mål ${T(P.total)}: ${left>=0?`${dur(left)} till godo.`:`${dur(-left)} för sent.`}`;
  const f=Math.max(0,mx),a=Math.floor(f),b=Math.floor((f-a)*60);$('#kval').textContent=`${a}:${pad(b)}`;
  $('#ktext').textContent=mx>0?`minuter per sjö har du på dig för att klara ${n} sjöar på ett dygn. Du har räknat med ${F.stop(st.stop)}, så resan tar ${dur(P.total)} och ${left>=0?`du har ${dur(left)} till godo`:`du blir ${dur(-left)} sen`}.`:`Körning, gång och pauser tar mer än 24 timmar redan innan du stannat vid någon sjö. Höj tempot eller ta färre sjöar.`;
  const w=Math.max(P.total,1440),seg=[['Körning',P.drive,'#fff'],['Vid sjöarna',P.stop,'#a9dcef'],['Till fots',P.walk,'#6fb7dc'],['Pauser',P.brk,'#f4b13d']];
  $('#split').innerHTML=seg.filter(s=>s[1]>0).map(s=>`<div class="${s[1]/w<.055?'tiny':''}" style="width:${s[1]/w*100}%;background:${s[2]}"><b>${s[1]/w<.07?Math.round(s[1])+' min':dur(s[1])}</b><span>${s[0]}</span></div>`).join('')+`<i style="left:${1440/w*100}%"></i>`;
  $('#split').setAttribute('aria-label',seg.map(s=>s[0]+' '+dur(s[1])).join(', '));
  $('#goal').max=NS;for(const k in F){const v=k=='goal'?goalOf():st[k];$('#'+k).value=v;$('#o-'+k).textContent=F[k](v)}$('#date').value=st.date;$('#time').value=st.time;
  let dn=null,ri=null,pr=alt(P.t0);for(let c=1;c<=P.total;c++){const v=alt(P.t0+c*6e4);if(pr>-.83&&v<=-.83&&dn==null)dn=c;if(pr<=-.83&&v>-.83&&ri==null)ri=c;pr=v}
  const nite=P.ev.filter(e=>alt(P.t0+e.arr*6e4)<-.83).length,half=P.ev[Math.floor(n/2)-1],big=S.reduce((a,b)=>a.a>b.a?a:b);
  const M=[[half&&T(half.arr),`Halvvägs, ${half?.s.n}`],[dn!=null?T(dn):'–','Solen går ner'],[ri!=null?T(ri):'–','Solen går upp'],[nite+' sjöar','medan solen är nere'],[nf(KM/P.drive*60)+' km/h','snittfart när du kör'],[nf(C.facts.up)+' m','stigning totalt']];
  $('#mile').innerHTML=M.map(m=>`<div><b>${m[0]}</b><span>${m[1]}</span></div>`).join('')}
let rf;for(const k of['goal','stop','tempo','walk','breaks'])$('#'+k).oninput=e=>{if(k=='goal')st.goals={...st.goals,[C.id]:+e.target.value};else st[k]=+e.target.value;save();plan();renderPlan();clock=Math.min(clock,P.total);cancelAnimationFrame(rf);rf=requestAnimationFrame(()=>{drawProfBase();need()})};
for(const k of['goal','stop','tempo','walk','breaks'])$('#'+k).onchange=()=>refresh();
for(const k of['date','time'])$('#'+k).onchange=e=>{if(e.target.value){st[k]=e.target.value;save();refresh()}};
$('#reset').onclick=()=>{st={...DEF(),done:st.done,live:st.live,rt:st.rt};save();refresh()};

/* ---------- Vägbeskrivning ---------- */
let leg=-1;
const SURF={a:['Asfalt','#0a4f97','#fff'],g:['Grus och mindre vägar','#f4b13d','#0d2233'],u:['Skogsväg','#2c6a53','#fff']};
function li(t,nd,s){const near=t.t=='u'&&S.find(q=>Math.abs(q.d-t.d)<150);return`<li>${ico(t.t)}<div><b>${near?'Vänd vid '+near.n:t.a}</b><span>${t.b}</span></div><em>${km(Math.max(10,nd-t.d))}</em></li>`}
function renderRoad(){
  const open=new Set([...document.querySelectorAll('#road details[open]')].map(d=>d.dataset.n));let h='',pl=-1;
  $('#legs').innerHTML=['Hela rutten',...LEG.map((l,i)=>`Etapp ${i+1}`)].map((t,i)=>`<button data-l="${i-1}" aria-pressed="${leg==i-1}">${t}</button>`).join('');
  S.forEach((s,i)=>{const L=legOf(s.d);if(leg>=0&&L!=leg)return;const a=P.at.get(s.i);
    if(L!=pl){pl=L;const d0=L?R.d[C.route.legs[L-1]]:0,d1=L<2?R.d[C.route.legs[L]]:R.d[N-1];h+=`<li class="etapp">${LEG[L][0]} till ${LEG[L][1]}, ${nf((d1-d0)/1000)} km</li>`}
    const p=i?S[i-1]:null,dd=s.d-(p?p.d:0),dt=(s.t-(p?p.t:0))*P.tf,sp=byStop[i],dn=st.done[s.no];
    h+=`<li class="${a.skip?'skip':''} ${dn?'ok':''}"><details data-n="${s.no}"${open.has(''+s.no)?' open':''}><summary><span class="num">${s.r}</span><span class="n">${s.n}<span class="sub">${a.skip?'Hoppas över, du åker förbi':s.m>40?`Gå ${s.m} m till stranden`:'Intill vägen'}</span></span><span class="leg">${!i?'Start':dd<30?'Samma plats':km(dd)+', '+(dt<1?'under 1 min':dur(dt))}</span><span class="eta">${T(a.arr)}</span></summary>
    <ol class="st">${sp.length?(sp[0].d-(p?p.d:0)>40?`<li>${ico('r')}<div><b>${i?'Kör vidare':'Starta i Klavreström'}</b><span>Följ vägen</span></div><em>${km(sp[0].d-(p?p.d:0))}</em></li>`:'')+sp.map((t,j)=>li(t,sp[j+1]?.d??s.d)).join(''):dd>30?`<li>${ico('r')}<div><b>Följ vägen</b><span>Inga svängar</span></div><em>${km(dd)}</em></li>`:''}
    ${C.gates.filter(g=>R.d[g.k]>(p?p.d:-1)&&R.d[g.k]<=s.d).map(g=>`<li class="warn">${ico('b')}<div><b>Här finns en ${g.t} på kartan</b><span>Kontrollera att den är öppen innan ni åker</span></div><em>vid km ${nf(R.d[g.k]/1000)}</em></li>`).join('')}<li>${ico(a.skip?'r':'m')}<div><b>${a.skip?'Passera':'Framme vid'} ${s.n}</b><span>${nf(s.a,s.a<10?1:0)} hektar, ${s.h} m ö.h.${a.skip?'':`, kör vidare ${T(a.dep)}`}</span></div><em></em></li>
    <li class="act" style="display:flex"><a target="_blank" rel="noopener" href="${gleg(s)}">Google Maps, från förra stoppet</a><button data-a="lake" data-i="${i}">Visa på kartan</button><button data-a="${dn?'undo':'done'}" data-i="${i}">${dn?'Ångra tagen':'Sjön tagen'}</button><button data-a="${a.skip?'include':'skip'}" data-i="${i}">${a.skip?'Ta med':'Hoppa över'}</button></li></ol></details></li>`;
    if(a.br)h+=`<li class="pause">Paus ${a.br} min</li>`});
  if(leg<0||leg==2){const l=S[NS-1];h+=`<li><details data-n="end"${open.has('end')?' open':''}><summary><span class="num">Mål</span><span class="n">Klavreström<span class="sub">Tillbaka där du började</span></span><span class="leg">${km(R.d[N-1]-l.d)}, ${dur((DRIVE-l.t)*P.tf)}</span><span class="eta">${T(P.total)}</span></summary><ol class="st">${tail.map((t,j)=>li(t,tail[j+1]?.d??R.d[N-1])).join('')}</ol></details></li>`}
  $('#road').innerHTML=h;
  // Google Maps-länkar: sjöar plus styrpunkter, varje länk börjar där den förra slutade
  const seq=[];for(const s of S){for(const v of s.v||[])seq.push({c:v,d:v[2]});if(P.on.has(s.i))seq.push({c:s.c,d:s.d,s})}
  for(const v of C.end.v)seq.push({c:v,d:v[2]});seq.push({c:C.end.c,d:R.d[N-1],s:{r:'mål'}});
  let g='<span>Google Maps, i tur och ordning:</span>',from={c:C.start,d:0},i=0;
  while(i<seq.length){let j=Math.min(i+MAXW,seq.length-1);while(j>i&&!seq[j].s)j--;if(!seq[j].s){j=i;while(!seq[j].s)j++}
    const q=seq.slice(i,j+1),e=q[q.length-1],f=q.find(x=>x.s);if(leg<0||legOf(from.d)==leg||legOf(e.d-1)==leg)g+=`<a target="_blank" rel="noopener" href="${gurl(from.c,q.slice(0,-1).filter(x=>x.d-from.d>30).slice(-MAXW).map(x=>x.c),e.c)}">${f.s.r==e.s.r?(e.s.r=='mål'?'Till målet':'Sjö '+e.s.r):`Sjö ${f.s.r}–${e.s.r}`}</a>`;from=e;i=j+1}
  $('#gmaps').innerHTML=g}
$('#legs').onclick=e=>{const b=e.target.closest('[data-l]');if(b){leg=+b.dataset.l;renderRoad()}};
const allOpen=v=>{document.querySelectorAll('#road details').forEach(d=>d.open=v);$('#openall').textContent=v?'Stäng alla':'Öppna alla'};
$('#openall').onclick=()=>allOpen(!document.querySelector('#road details[open]'));
$('#print').onclick=()=>{allOpen(true);print()};
$('#gpx').onclick=()=>{const n=D.z,at=(x,y)=>{const lo=(x+D.o[0])/n*360-180,la=Math.atan(Math.sinh(Math.PI*(1-2*(y+D.o[1])/n)))/rad;return`lat="${la.toFixed(6)}" lon="${lo.toFixed(6)}"`};
  let o='<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="100 sjöar" xmlns="http://www.topografix.com/GPX/1/1">\n';
  for(const s of P.act)o+=`<wpt lat="${s.c[0]}" lon="${s.c[1]}"><name>${s.r} ${s.n}</name></wpt>\n`;o+='<trk><name>100 sjöar på 24 timmar</name><trkseg>\n';
  for(let i=0;i<N;i++)o+=`<trkpt ${at(R.p[2*i],R.p[2*i+1])}><ele>${R.e[i]}</ele></trkpt>\n`;o+='</trkseg></trk></gpx>';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([o],{type:'application/gpx+xml'}));a.download=`100-sjoar-${C.id}.gpx`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

/* ---------- Sjölistan ---------- */
let same=false;
function renderGrid(){
  const q=$('#q').value.trim().toLowerCase(),f=$('#filt').value,o=$('#sort').value;
  const l=S.filter(s=>(!q||s.n.toLowerCase().includes(q)||(s.o||'').toLowerCase().includes(q))&&(!f||(f=='done'?st.done[s.no]:f=='skip'?!P.on.has(s.i):P.on.has(s.i)&&!st.done[s.no])));
  l.sort({r:(a,b)=>a.i-b.i,s:(a,b)=>b.a-a.a,m:(a,b)=>a.a-b.a,n:(a,b)=>a.n.localeCompare(b.n,'sv'),g:(a,b)=>b.m-a.m}[o]);
  const k=Math.min(420,$('#grid').clientWidth-24)/Math.max(...S.map(s=>Math.max(s.b[2]-s.b[0],s.b[3]-s.b[1])));
  $('#grid').className='grid'+(same?' true':'');
  $('#grid').innerHTML=l.map(s=>{const w=s.b[2]-s.b[0],h=s.b[3]-s.b[1];return`<button data-a="lake" data-i="${s.i}" class="${st.done[s.no]?'ok':P.on.has(s.i)?'':'skip'}"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true"${same?` style="width:${Math.max(2,w*k)}px;height:${Math.max(2,h*k)}px"`:''}><path vector-effect="non-scaling-stroke" fill-rule="evenodd" d="${s.path}"/></svg><span><b>${s.r}.\u00a0${s.n.replace(/(sjön|sjöarna|gölen)$/,'\u00ad$1')}</b>${nf(s.a,s.a<10?1:0)} ha, ${T(P.at.get(s.i).arr)}</span></button>`}).join('')||'<p>Ingen sjö matchar.</p>'}
$('#q').oninput=$('#sort').onchange=$('#filt').onchange=renderGrid;
$('#scale').onclick=e=>{same=!same;e.target.setAttribute('aria-pressed',same);renderGrid()};

/* ---------- Start ---------- */
let tt;function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2600)}
function refresh(){renderRoutes();plan();clock=Math.min(clock,P.total);renderPlan();renderRoad();renderGrid();drawProfBase();need()}
function renderFacts(){const f=C.facts.surf,t=f.a+f.g+f.u,big=S.reduce((a,b)=>a.a>b.a?a:b),sm=S.reduce((a,b)=>a.a<b.a?a:b),un=S.filter(s=>s.u).length;
  $('#surf').innerHTML=['a','g','u'].map(k=>`<div style="width:${f[k]/t*100}%;background:${SURF[k][1]};color:${SURF[k][2]}"><b>${nf(f[k])} km</b><span>${SURF[k][0]}</span></div>`).join('');
  $('#vlead').textContent=`${C.label}: ${nf(KM)} km med ${steps.length} svängar och vändningar, varav ${nf(f.u)} km på skogsväg. Tryck på en sjö för att se vägen dit från den förra. Alla vägbommar finns inte i kartdatan, så ha en reservsjö redo.`;
  $('#sh').textContent=`Alla ${NS} sjöar`;
  $('#slead').textContent=`Störst är ${big.n} med ${nf(big.a)} hektar, minst är ${sm.n} med ${nf(sm.a,1)}. Tryck på en sjö för att se den på kartan.`;
  $('#bonus').innerHTML=C.bonus.map(b=>`<li><b>${b.n}</b><span>vid km ${nf(b.d)}, ${b.m} m från vägen, ${nf(b.a,b.a<10?1:0)} ha</span></li>`).join('');
  $('#fnote').textContent=(C.id=='orig'?'Den gamla listan hade 111 rader. Hultasjön och Sturskasjön stod två gånger, så det är 109 olika sjöar. Felstavade namn är rättade efter kartan. ':'Rutten är framräknad av en optimerare som provat över en miljon kombinationer av sjöar och vägar runt Klavreström. ')+(un?`${un} av sjöarna saknar eget namn i kartdatan och är placerade efter den gamla listans ordning; det står på sjöns kort.`:'')}
/* ---------- Ruttväljaren ---------- */
function renderRoutes(){const cur=C;let h='';
  for(const c of ROUTES){use(c);plan();const left=1440-P.total,b=c.RB,w=b[2]-b[0],hh=b[3]-b[1];let d='M';for(let i=0;i<c.N;i+=3)d+=(R.p[2*i]-b[0]|0)+' '+(R.p[2*i+1]-b[1]|0)+' ';
    h+=`<button data-rt="${c.id}" aria-pressed="${c===cur}"><svg viewBox="-900 -900 ${w+1800} ${hh+1800}" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="${d}"/></svg><strong>${c.id=='orig'?'Ursprungliga rutten':`${c.id=='k140'?'Rekordrutten':'Korta rutten'}, ${c.NS}`}</strong><dl><dt>Sjöar</dt><dd>${P.act.length}${P.act.length<c.NS?` av ${c.NS}`:''}</dd><dt>Sträcka</dt><dd>${nf(KM)} km</dd><dt>Skogsväg</dt><dd>${nf(c.facts.surf.u)} km</dd><dt>Total tid</dt><dd>${dur(P.total)}</dd></dl><span class="res">${left>=0?dur(left)+' till godo':dur(-left)+' för sent'}</span></button>`}
  use(cur);$('#rlist').innerHTML=h;$('#rsel').innerHTML=ROUTES.map(c=>`<option value="${c.id}"${c===cur?' selected':''}>${c.label}</option>`).join('');$('#rsel').disabled=!!st.live;}
function pick(id){if(st.live)return toast('Avsluta resan innan du byter rutt.');const c=ROUTES.find(x=>x.id==id);if(!c||c===C)return;setPlay(false);closeLake();hov=null;use(c);st.rt=id;leg=-1;clock=0;save();refresh();renderFacts();signKey='';goalV=fitAll();need();toast(c.label+' vald')}
$('#rlist').onclick=e=>{const b=e.target.closest('[data-rt]');if(b){pick(b.dataset.rt);$('#rlist').querySelector(`[data-rt="${C.id}"]`)?.focus({preventScroll:true})}};$('#rsel').onchange=e=>pick(e.target.value);
renderFacts();refresh();setPlay(false);new ResizeObserver(resize).observe(cv);document.fonts?.ready.then(()=>{drawProfBase();need()});
if(st.live)goLive();requestAnimationFrame(frame);
if('serviceWorker'in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
