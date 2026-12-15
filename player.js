'use strict';
(() => {
  const song=$('#song'), seek=$('#seek'), play=$('#play'),sound=$('#sound');
  const gallery=$('#gallery'),poster=$('#poster'), heart=$('#heart');
  const canvas=world.canvas, slider=$('#dial');
  let t=0,origin=0,running=false,failed=false,synced=false;
  let series=0,drag=null,seeking=false,lastSec=-1,frame=0,auto=null,printNo=0;
  let lastUpdate=0,lastProgress=0,lastSoundTime=-1,restart=0;
  function control(button,name,label){
    button.querySelector('use').setAttribute('href','#i-'+name);
    button.setAttribute('aria-label',label);button.title=label;
  }
  function updateButtons(){
    const end=t>=duration;
    control(play,running?'pause':end?'again':'play',running?'暂停':end?'重播':'播放');
    control(sound,song.muted||failed?'muted':'speaker',failed?'重试音乐':song.muted?'打开声音':'静音');
    sound.setAttribute('aria-pressed',song.muted||failed);
    document.body.classList.toggle('audible',running&&!song.muted&&synced&&!failed);
    $('#offline').hidden=!failed||song.muted;

  }
  function updateTime(){
    seek.value=t;
    const s=Math.floor(t);
    if(s===lastSec)return;
    lastSec=s;
    $('#elapsed').textContent=pad(Math.floor(s/60))+':'+pad(s%60);
    slider.setAttribute('aria-valuenow',s);
    slider.setAttribute('aria-valuetext',$('#elapsed').textContent);
    if(s>=ending-1)updateButtons();
  }
  function repaint(){
    world.draw(t,performance.now(),true,running);
    updateTime();updateButtons();
  }
  function align(){
    if(!song.readyState||!Number.isFinite(song.duration))return;
    const goal=Math.min(song.duration-.05,t);
    if(Math.abs(goal-song.currentTime)>.14)song.currentTime=Math.max(0,goal);
  }
  function unplug(){
    series++;synced=false;failed=true;origin=performance.now()-t*1000;
    song.pause();updateButtons();
  }
  function startSound(){
    if(!running||song.muted)return;
    const mine=++series;
    lastProgress=performance.now();lastSoundTime=-1;
    if(failed||song.error)song.load();
    failed=false;synced=false;
    align();
    song.play().then(()=>{
      if(mine!==series||!running)return;
      align();synced=true;failed=false;lastProgress=performance.now();updateButtons();
    }).catch(()=>{if(mine===series)unplug()});
  }
  song.addEventListener('error',()=>{if(running&&!song.muted)unplug()});
  song.addEventListener('ended',()=>{if(running&&t>=duration-2)stop(true)});
  function pauseAudio(){
    series++;synced=false;song.pause();restart=0;
  }
  function stop(atEnd=false){
    running=false;if(atEnd)t=duration;
    pauseAudio();repaint();
  }
  function begin(){
    if(t>=duration-.03)t=0;
    origin=performance.now()-t*1000;
    running=true;
    startSound();repaint();
  }
  function jump(value,finish=true){
    t=clamp(value,0,duration);lastProgress=performance.now();origin=lastProgress-t*1000;
    if(finish){
      if(t>=duration){stop(true);return}
      if(running&&!synced&&!failed&&!song.muted)startSound();
      else if(!failed)align();
    }
    repaint();
  }
  function step(delta){
    const dest=mod(indexAt(t)+delta,pages.length);
    const page=pages[dest];
    const hold=page.ids.length===2&&page.end-page.at>=3?1.58:.55;
    jump(dest===pages.length-1?duration:dest===0?0:page.at+hold);
  }
  heart.onclick=()=>openPhoto(58);
  $('#note').onclick=()=>openPhoto(34);
  play.onclick=()=>running?stop():begin();
  $('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
  sound.onclick=()=>{
    const retry=failed&&!song.muted;
    song.muted=retry?false:!song.muted;
    if(song.muted)pauseAudio();
    else if(running)startSound();
    else{failed=false;begin()}
    origin=performance.now()-t*1000;updateButtons();
  };
  const full=$('#full');
  if(!document.fullscreenEnabled)full.hidden=true;
  full.onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{full.hidden=true}
  };
  document.addEventListener('fullscreenchange',()=>{
    control(full,document.fullscreenElement?'shrink':'zoom',document.fullscreenElement?'退出全屏':'全屏');
    world.fit();repaint();
  });
  function beginSeek(){
    if(seeking)return;
    seeking=true;pauseAudio();
  }
  function endSeek(){
    if(!seeking)return;
    seeking=false;jump(t,true);
  }
  seek.oninput=()=>{beginSeek();jump(Number(seek.value),false)};
  seek.onchange=endSeek;
  seek.onpointerup=seek.onpointercancel=seek.onblur=endSeek;
  const point=e=>{
    const b=canvas.getBoundingClientRect();
    return [e.clientX-b.left,e.clientY-b.top];
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    const [X,Y]=point(e),[cx,cy,r]=world.center();
    const hit=world.hit(X,Y);
    drag={id:e.pointerId,X,Y,hit,angle:Math.atan2(Y-cy,X-cx),pos:t,linear:hit.type!=='disc'||Math.hypot(X-cx,Y-cy)<r*.33,moved:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    const [X,Y]=point(e);
    world.pointer(X,Y);
    if(!drag){
      const hit=world.hit(X,Y);
      canvas.style.cursor=hit.type==='disc'?'grab':hit.type==='air'?'default':'pointer';
      return;
    }
    if(drag.id!==e.pointerId)return;
    const [cx,cy,r]=world.center();
    const dx=X-drag.X,dy=Y-drag.Y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    if(!drag.moved){drag.moved=true;beginSeek()}
    canvas.style.cursor='grabbing';
    if(drag.hit.art){
      world.peel(X,Y);return;
    }
    const a=Math.atan2(Y-cy,X-cx);
    let diff=mod(a-drag.angle+Math.PI,tau)-Math.PI;
    if(Math.hypot(X-cx,Y-cy)<r*.14)diff=0;
    const raw=drag.linear?drag.pos-dx*35/Math.max(240,innerWidth*.64):drag.pos+diff*18/tau;
    const progress=clamp(raw,0,duration);
    if(!drag.linear)drag.pos=progress;
    drag.angle=a;
    jump(progress,false);
  };
  function drop(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {moved,hit}=drag;drag=null;
    canvas.style.cursor='default';
    if(moved){world.release();endSeek()}
    else if(e.type==='pointerup'){
      if(hit.type==='disc'||hit.type==='photo'&&!running&&t<.05)play.click();
      else if(hit.type==='photo')openPhoto(hit.id);
      else if(hit.type==='print')openPrint(hit.id);
    }
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=drop;
  canvas.onpointerleave=()=>world.pointer(innerWidth/2,innerHeight/2);
  const bars=[...document.querySelectorAll('.meters i')];
  function loop(now){
    if(running&&!seeking){
      const fallback=clamp((now-origin)/1000,0,duration);
      if(failed||song.muted) t=fallback;
      else if(!synced){
        if(now-lastProgress>8500)unplug();
      }else{
        if(!song.seeking&&song.readyState>=2&&Math.abs(song.currentTime-lastSoundTime)>.01){
          t=clamp(song.currentTime,0,duration);
          lastSoundTime=t;lastProgress=now;origin=now-t*1000;
        }else if(now-lastProgress>2600){
          if(restart++===0){song.pause();song.load();startSound()}
          else unplug();
        }
      }
      if(t>=duration||(synced&&song.ended))stop(true);
      if(now-lastUpdate>45){
        if(!reduced.matches){
          const k=clamp(Math.floor(20*t)*3,0,levels.length-3);
          bars.forEach((b,i)=>b.style.transform='scaleY('+(.26+levels[k+Math.abs(i-2)]/236)+')');
        }
        updateTime();lastUpdate=now;
      }
    }
    if(!gallery.open&&!poster.open)world.draw(t,now,false,running||seeking);
    requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(running)stop();if(auto)toggleFilm()}
  });
  function photo(offset){
    frame=mod(frame+offset,roll.length);
    const img=new Image();
    img.alt='合影与生活照片 '+pad(frame+1);
    showImage(img,picture(roll[frame]),world.bestPreview(roll[frame]));
    img.style.setProperty('--offset',Math.sign(offset)*80+'px');
    $('#frames').replaceChildren(img);
    $('#frameNo').textContent=pad(frame+1)+'  /  '+roll.length;
    if(!window.recordBase){
      const ahead=new Image();ahead.src=picture(roll[mod(frame+1,roll.length)],false);
    }
  }
  function openPhoto(id){
    frame=Math.max(0,roll.indexOf(id));photo(0);
    gallery.showModal();
  }
  $('#album').onclick=()=>openPhoto(pages[indexAt(t)].ids[0]);
  function toggleFilm(){
    if(auto){clearInterval(auto);auto=null}
    else{photo(1);auto=setInterval(()=>photo(1),3500)}
    control($('#filmPlay'),auto?'pause':'play',auto?'暂停放映':'自动放映');
  }
  $('#filmPlay').onclick=toggleFilm;
  gallery.addEventListener('close',()=>{if(auto)toggleFilm();repaint()});
  function print(delta){
    printNo=mod(printNo+delta,prints.length);
    const file=asset('art/1227-'+(printNo+1)+'.jpg');
    showImage($('#print'),file,world.bestPreview(prints[printNo],true));
    $('#download').href=file;$('#download').download='12.27-'+(printNo+1)+'.jpg';
  }
  function openPrint(id){
    printNo=Math.max(0,prints.indexOf(id));print(0);poster.showModal();
  }
  $('#save').onclick=()=>openPrint(pages[indexAt(t)].ids[0]);
  for(const dialog of [poster,gallery]){
    const move=delta=>{if(auto)toggleFilm();if(dialog===gallery)photo(delta);else print(delta)};
    const close=dialog.querySelector('.close');
    close.onclick=()=>dialog.close();
    // Browsers can suppress the synthetic click immediately after a fling.
    close.addEventListener('touchend',e=>{
      if(e.touches.length||e.changedTouches.length!==1)return;
      const finger=e.changedTouches[0];
      if(!close.contains(document.elementFromPoint(finger.clientX,finger.clientY)))return;
      if(e.cancelable)e.preventDefault();
      dialog.close();
    },{passive:false});
    dialog.querySelector('.back').onclick=()=>move(-1);
    dialog.querySelector('.forth').onclick=()=>move(1);
    let down=null,swipedAt=-Infinity;
    const room=dialog.querySelector('.room');
    room.addEventListener('click',e=>{if(e.target===room&&performance.now()-swipedAt>330)dialog.close()});
    room.addEventListener('touchstart',e=>{
      down=e.touches.length===1&&!e.target.closest('button,a')?e.touches[0]:null;
    },{passive:true});
    room.addEventListener('touchcancel',()=>{down=null},{passive:true});
    room.addEventListener('touchend',e=>{
      if(!down)return;
      const end=e.changedTouches[0];
      const dx=end.clientX-down.clientX,dy=end.clientY-down.clientY;
      if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)){
        swipedAt=performance.now();move(dx>0?-1:1);
      }
      down=null;
    },{passive:true});
    dialog.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
    };
  }
  document.addEventListener('keydown',e=>{
    if(poster.open||gallery.open||e.target===seek)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();step(e.key==='ArrowRight'?1:-1);
    }else if(e.code==='Space'&&!e.target.closest('button,a')){
      e.preventDefault();play.click();
    }else if(e.target===slider){
      if(e.key==='Home')jump(0);if(e.key==='End')jump(duration);
    }
  });
  window.addEventListener('resize',repaint);
  repaint();requestAnimationFrame(loop);
})();
