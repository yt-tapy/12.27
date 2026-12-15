'use strict';
const world=(()=>{
  const canvas=$('#scene'),record=$('#record'),label=$('#label'),sleeve=$('#sleeve');
  const face=$('#face'),g=face.getContext('2d'),paper=noisePaper();
  const fan=$('#fan'),moments=new Map(),printsReady=new Map();
  const road=$('#road'),back=$('#backArt');
  const winkLight=printLights(sleeve,60),rideLight=printLights(sleeve,29);
  const tailLight=printLights(back,29);
  let w,h,cw,ch,x,y,visualRoom,radio,angle,sy,sx,small,tall,base,ratio;
  let last=0,clock=0,origin=null,mouse=[0,0],aim=[0,0],turn=0;
  let dirty=true,lastPage=-1,lastKey='',pulse=0,wave,lastView,lastT=0,started=false;
  let current=[],preview=null,peeling=false,fanOpen=0;
  const hero=$('#cover');
  printsReady.set(60,hero);
  hero.onload=()=>dirty=true;
  hero.onerror=()=>{
    // A network error is different from an unsupported format. In both
    // cases the WebP cover remains available alongside the embedded sketch.
    hero.parentElement.querySelector('source[type="image/avif"]')?.remove();
    dirty=true;
  };
  if(hero.complete&&!hero.naturalWidth)hero.onerror();
  $('#sketch').addEventListener('load',()=>dirty=true);
  const markerPositions=[
    [15,23,32,-10],[20,22,13,12],[12.7,66,18,7],[80,14,20,-12],[85,19,54,15],[85.2,62,22,9],[87,66,11,17]
  ];
  const smallMarks=[[7,13,18,0],[13,12,11,0],[84,21,25,0],[91,24,12,0],[13,66,28,0],[9,64,13,0]];
  function marks(){
    $('#marks').innerHTML=(tall?smallMarks:markerPositions).map(([a,b,size,rot],i)=>{
      const px=Math.round(size*clamp(h/860,.56,1.55));
      const path=i%3===1?'M0 -17 Q0 -2 12 -1 Q0 -1 -1 17 Q-2 0 -14 0 Q-1 0 0 -17':'M-2 -17 L1 -4 L11 -12 L4 -2 L17 0 L3 2 L10 12 L1 5 L-1 18 L-3 4 L-13 13 L-6 2 L-18 -1 L-6 -3 L-12 -12 L-3 -6Z';
      return '<svg viewBox="-20 -20 40 40" style="left:'+a+'%;top:'+b+'%;width:'+px+'px;height:'+px+'px;transform:rotate('+rot+'deg);animation-delay:-'+(i*1.7)+'s"><path d="'+path+'" stroke-width="1.6" fill="'+(i%3?'currentColor':'none')+'"/></svg>'
    }).join('');
  }
  const length=(el,W,H)=>{el.style.width=W+'px';el.style.height=H+'px'};
  function fit(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    small=w<=670&&w<=h;tall=w<=h;
    const top=document.querySelector('header').getBoundingClientRect().bottom;
    const bottom=Math.min($('.track').getBoundingClientRect().top,$('.controls').getBoundingClientRect().top);
    const room=Math.max(120,bottom-top);
    visualRoom=room;base=top+room*.5;
    ch=small?Math.min(room*.708,w*.89):tall?Math.min(room*.796,w*.829):Math.min(room*.884,w*.545);
    cw=ch*.75;radio=ch*(small?.394:.473);
    const density=window.devicePixelRatio||1;
    ratio=small?clamp(Math.min(density*1.06,1380/ch),1,3.5)
      :clamp(Math.min(density*1.15,1380/ch),1,2.4);
    length(sleeve,cw,ch);length(record,radio*2,radio*2);
    length(back,cw,ch);
    face.width=Math.round(cw*ratio);face.height=Math.round(ch*ratio);
    length($('#dial'),2*radio,2*radio);
    pressRecord(radio*2,paper);marks();wave=prepareWaveform();dirty=true;
  }
  const ready=img=>img?.complete&&img.naturalWidth>0;
  window.addEventListener('sampleloaded',()=>dirty=true);
  // Match the browser's actual <picture> selection, including embedded browsers.
  function mobileFormat(){
    return small&&window.recordBase&&hero.currentSrc.endsWith('.avif');
  }
  function detailURL(id,art){
    if(mobileFormat()){
      const key=art?artworkFiles[prints.indexOf(id)]:id;
      return asset('phone/'+key+'.avif');
    }
    return art?drawing(id):picture(id);
  }
  function load(id,art=false,thumb=false){
    const map=art?printsReady:moments,key=thumb?'s'+id:id;
    if(!map.has(key)){
      const img=new Image();img.decoding='async';img.onload=()=>dirty=true;
      img.onerror=()=>{
        dirty=true;
        img.onerror=null;
        if(!thumb&&!window.localFiles){
          if(art&&img.src.endsWith('.avif'))img.src=drawing(id);
          if(!art)img.src=picture(id,true);
        }
      };
      img.src=thumb?picture(id,true):detailURL(id,art);
      map.set(key,img);
      if(!art&&map.size>14)map.delete(map.keys().next().value);
    }
    const v=map.get(key);
    if(!art){map.delete(key);map.set(key,v)}
    return ready(v)?v:null;
  }
  function resolveFrame(id,art=false){
    const embedded=sample(id,art);
    const detail=load(id,art);
    if(detail)return detail;
    if(ready(embedded))return embedded;
    if(!art&&!window.localFiles&&!window.recordBase)return load(id,false,true);
    return null;
  }
  function prime(i){
    for(const j of [i,i+1,i+2]){
      if(j>=pages.length)continue;
      for(const id of pages[j].ids){
        if(prints.includes(id))resolveFrame(id,true);
        resolveFrame(id);
      }
    }
  }
  // Position of the subject within the negative space of each original.
  const focal={1:.41,14:.39,16:.69,19:.105,21:.67,22:.49,23:.907,24:.90,27:.994,28:.38,29:.6,30:.37,35:.46,38:.62,41:.31,44:.14,45:.46,46:.32,47:.29,49:.82,62:.43,64:.31,65:.059,68:.6,6:.8,7:1,8:.46,12:.55,17:.01,18:.31,32:.62,40:.53};
  function photograph(id,dx,dy,width,height){
    const img=resolveFrame(id);
    if(!img)return false;
    const W=img.naturalWidth,H=img.naturalHeight,k=Math.max(width/W,height/H);
    const sw=width/k,sh=height/k;
    g.drawImage(img,(W-sw)*.5,clamp((H-sh)*(focal[id]??.48),0,H-sh),sw,sh,dx,dy,width,height);
    return true;
  }
  // One continuous ragged paint boundary. It remains stable under reverse scrubbing.
  const edge=Array.from({length:520},(_,i)=>{
    const u=i/519;
    return [u*1040-20,Math.sin(i*.027)*17+Math.sin(i*.051)*18+Math.sin(i*.193)*6+Math.sin(i*1.754)*4+Math.sin(i*7.09)*5];
  });
  function wipe(v,reverse){
    const p=new Path2D();
    p.moveTo(-20,-20);const pos=-235+1220*v;
    for(const [j,d] of edge)p.lineTo(pos+(j-500)*(reverse?-.31:.29)+d,j);
    p.lineTo(-20,1030);p.closePath();return p;
  }
  function pageAt(i,t,reveal){
    const page=pages[i],ids=page.ids,id=ids[0],l=ids.length;
    if(l===1){
      if(prints.includes(id)){
        const art=resolveFrame(id,true);
        if(!art&&id===60&&!hero.complete&&reveal===0)return;
        if(art&&reveal<=.999){
          g.drawImage(art,0,0,750,1000);
          if(reveal>.001){
            g.save();const brush=wipe(reveal,id===46||id===60);
            g.clip(brush);if(photograph(id,0,0,750,1000)){
              g.lineWidth=12;g.strokeStyle='#fff4dd';g.stroke(brush);
              g.lineWidth=4;g.strokeStyle='#ed2928';g.stroke(brush);
            }g.restore();
          }
          return;
        }
      }
      if(photograph(id,0,0,750,1000))return;
    }
    if(l>1){
      const span=page.end-page.at;
      const v=clamp((t-page.at)/span);
      const border=10;
      g.fillStyle='#fff1dd';g.fillRect(0,0,750,1000);
      const hh=(1000-border*(l-1))/l;
      const step=v<.5&&span>=2.9&&!reduced.matches?ease(.27,.5,v):1;
      if(step<1){
        photograph(id,0,0,750,1000);
        g.save();g.beginPath();g.rect(0,1000*(1-step),750,1000);g.clip();
      }
      for(let j=0;j<l;j++){
        const yy=(hh+border)*j;
        if(j){g.fillStyle='#fff0db';g.fillRect(0,yy-border,750,border)}
        photograph(ids[j],0,yy,750,hh);
      }
      if(step<1)g.restore();
    }
  }
  function state(i,t){
    const {at,ids,end}=pages[i];
    if(!prints.includes(ids[0]))return 1;
    if(at>=135)return 0;
    const f=(t-at)/(end-at);
    const u=ease(.14,.445,f);
    return reduced.matches?+(u>.5):u;
  }
  function paint(i,t){
    const age=t-pages[i].at;
    const slide=(!i||reduced.matches)?1:ease(0,.42,age);
    const active=preview!==null?preview:state(i,t);
    const multi=pages[i].ids.length===2&&pages[i].end-pages[i].at>2&&age<1.51;
    const key=[i,Math.round(active*230),Math.round(slide*90),multi?Math.round(age*30):0].join('/');
    if(!dirty&&key===lastKey)return;
    // Commit a whole layout at once. Never clear the previous page or paint
    // the cream gutters while any of the required panels is still missing.
    const filled=(page,reveal)=>{
      const ids=page.ids;
      return (ids.length===1&&reveal<=.999&&prints.includes(ids[0])&&resolveFrame(ids[0],true))
        ||ids.every(id=>resolveFrame(id));
    };
    if(!filled(pages[i],active))return;
    const prior=slide<1?state(i-1,pages[i].at-.0001):0;
    lastKey=key;dirty=false;
    g.setTransform(face.width/750,0,0,face.height/1000,0,0);g.clearRect(0,0,750,1000);
    g.imageSmoothingQuality='high';
    if(slide<1&&filled(pages[i-1],prior)){
      pageAt(i-1,pages[i].at,prior);
      g.save();const path=wipe(slide,i%2===0);g.clip(path);
      pageAt(i,t,active);
      g.strokeStyle='#fff1dc';g.lineWidth=14;g.stroke(path);g.restore();
    }else pageAt(i,t,active);
  }
  function transform(el,X,Y,W,H,a,scale=1){
    el.style.transform='translate3d('+(X-W/2)+'px,'+(Y-H/2)+'px,0) rotate('+a+'rad) scale('+scale+')';
  }
  function draw(t,now=performance.now(),force=false,playing=false){
    if(!w)return;
    if(origin===null)origin=now;
    const dt=clamp((now-last)/1000,0,.12);
    if(!force&&!dirty&&dt<1/48)return;
    if(!force&&!dirty&&reduced.matches&&t===lastT&&preview===null)return;
    last=now;lastT=t;
    const i=indexAt(t);
    if(!started&&!playing&&t===0){
      if(!window.localFiles&&!window.recordBase)load(60,false,true);
    }else if(lastPage!==i){
      started=true;prime(i);lastPage=i;
    }
    const motion=!reduced.matches;
    clock+=motion?dt:0;
    mouse=mouse.map((v,i)=>motion?v+(aim[i]-v)*(1-Math.exp(-dt*6)):0);
    const intro=motion?1-(1-clamp((now-origin)/1350))**4:1;
    const kick=playing&&motion?levels[Math.floor(t*20)*3]/255||0:0;
    pulse+=(kick-pulse)*.36;
    const end=motion?ease(ending,ending+2.65,t):Number(t>=ending);
    fanOpen=end;
    paint(i,t);
    // The cover and LP separate at different depths. All sizes are CSS pixels.
    const shift=motion?Math.sin(clock*.83)*ch*.005:0;
    const initialX=w*.5-ch*(small?.088:tall?.166:.296);
    const initialY=base-(small?.135:tall?.042:.012)*ch;
    const targetX=w*.5+ch*(small?.373:tall?.335:.304);
    const targetY=base+ch*(small?.265:tall?.069:.012);
    const lean=small?-.078:-.068;
    sx=initialX+(1-intro)*ch*.126+mouse[0]*ch*.014;
    sy=initialY+(1-intro)*ch*.022+shift+mouse[1]*ch*.012;
    const stacked=w/h<.87;
    const terminal=stacked?Math.min(.837,visualRoom*.465/ch,w*.643/cw):Math.min(.947,w*.585/ch);
    const gapX=stacked?ch*terminal*.212:ch*terminal*.39;
    const gapY=stacked?ch*terminal*.394:0;
    sx+=(w*.5-gapX-sx)*end;sy+=(base-gapY-sy)*end;
    angle=lean+(1-intro)*.09+mouse[0]*.013+Math.sin(clock*.7)*.005+end*.026;
    const scale=1-(1-terminal)*end;
    x=targetX-ch*.27*(1-intro)-mouse[0]*ch*.01;
    y=targetY-shift*.4-mouse[1]*ch*.006;
    x+=(w*.5-x)*end;y+=(base-y)*end;
    const rr=radio*2;
    transform(record,x,y,rr,rr,0,1+.005*pulse);
    record.style.opacity=String(1-end);
    turn=t*tau/18+(intro-1)*.69;
    if(reduced.matches)turn=0;
    label.style.transform='rotate('+turn+'rad)';
    transform(sleeve,sx,sy,cw,ch,angle,scale);
    current=[{X:sx,Y:sy,W:cw*scale,H:ch*scale,angle,i}];
    const dial=$('#dial');
    dial.style.transform='translate('+(x-radio)+'px,'+(y-radio)+'px)';
    fan.hidden=end<.001;
    if(!fan.hidden){
      if(!road.getAttribute('src')&&!upgrades.has(road)){
        const ride=resolveFrame(29,true);
        showImage(road,detailURL(29,true),ride||sample(29,true));
      }
      const X=sx+2*gapX*end,Y=sy+2*gapY*end,a=angle+.113*end;
      transform(back,X,Y,cw,ch,a,scale);
      back.style.opacity=String(Math.min(1,end*4));
      current.push({X,Y,W:cw*scale,H:ch*scale,angle:a,id:29});
    }
    const inkLevel=preview!==null?0:1-state(i,t);
    const glint=inkLevel*(i?ease(.3,.47,t-pages[i].at):1);
    winkLight(pages[i].ids[0]===60?glint:0,clock,pulse);
    rideLight(pages[i].ids[0]===29?glint:0,clock,pulse);
    tailLight(end,clock,pulse);
    wave(t);
    lastView={i,active:state(i,t)};
  }
  function relative(X,Y,c){
    const dx=X-c.X,dy=Y-c.Y;
    return [.5+(dx*Math.cos(c.angle)+dy*Math.sin(c.angle))/c.W,.5+(dy*Math.cos(c.angle)-dx*Math.sin(c.angle))/c.H];
  }
  function hit(X,Y){
    for(const c of current){
      const [u,v]=relative(X,Y,c);
      if(u<0||u>1||v<0||v>1)continue;
      if(fanOpen>.5)return {type:'print',id:c.id||60};
      const p=pages[lastView.i];
      const slot=lastT-p.at<.82&&p.end-p.at>=3&&!reduced.matches?0:Math.floor(p.ids.length*v);
      const id=p.ids[clamp(slot,0,p.ids.length-1)];
      return {type:'photo',id,art:prints.includes(id),u};
    }
    if(fanOpen<.4&&Math.hypot(X-x,Y-y)<radio*1.02)return {type:'disc'};
    return {type:'air'};
  }
  function peel(X,Y){
    preview=clamp(relative(X,Y,current[0])[0]*.868+.066);peeling=true;
    paint(lastView.i,lastT);
  }
  function release(){
    if(!peeling)return;
    preview=null;peeling=false;dirty=true;
  }
  window.addEventListener('resize',fit);fit();
  document.fonts.ready.then(()=>{fit();dirty=true});
  function bestPreview(id,art=false){
    const current=(art?printsReady:moments).get(id);
    return ready(current)?current:sample(id,art);
  }
  return {draw,hit,fit,canvas,peel,release,bestPreview,center:()=>[x,y,radio],pointer:(X,Y)=>{aim=[X/w*2-1,Y/h*2-1]}};
})();
