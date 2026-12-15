'use strict';
// Positions are measured on the two 1086 × 1448 prints, so the lights follow
// the original pen marks even while the sleeves are tilted and being dragged.
function printLights(host,id){
  const road=id===29;
  const lights=road?[
    [126,125,39],[283,136,40],[360,194,94],[447,258,78],
    [518,279,52],[568,303,42],[603,315,30],[640,329,25],[660,343,17],
    [680,354,14],[744,375,11],[797,348,13],[845,325,27],[935,275,78],
    [580,90,43],[682,154,38]
  ]:[[77,477,34],[41,532,32]];
  const path=road?
    'M1036 112 Q780 -25 604 67 Q787 16 906 45 C1128 98 730 199 635 240 C572 274 948 191 825 271 C774 313 640 298 769 321 C941 350 960 377 724 386 C585 398 898 445 930 523 C961 592 711 544 671 582':
    'M902 1448 C689 1302 424 1186 215 941 Q30 722 0 588 M0 108 Q149 -5 367 184 Q723 -95 992 71 Q1058 103 1084 148 M1086 1070 Q902 1156 493 1317 L228 1455';
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 1086 1448');s.classList.add('glints');
  s.innerHTML='<path d="'+path+'" pathLength="1" class="flash"/>'+
    lights.map(([x,y,r])=>'<g transform="translate('+x+' '+y+') scale('+r/100+')">'+
      '<path stroke="none" fill="#fff4cb" d="M-93 0Q-5 -6 0 -106Q5 -6 93 0Q5 4 0 106Q-5 4 -93 0Z"/>'+
      '<circle fill="#fff" stroke="none" r="11"/></g>').join('');
  host.append(s);
  const stars=Array.from(s.querySelectorAll('g'));
  const ray=s.querySelector('.flash');
  let visible=true,last=-100;
  return (alpha,clock,pulse)=>{
    if(alpha<.01||reduced.matches){
      if(visible){visible=false;s.style.display='none'}
      return;
    }
    visible=true;s.style.display='block';
    if(clock-last<.038&&last>=0)return;
    last=clock;s.style.opacity=alpha;
    const t=mod(clock/(road?4.5:6.8),1);
    ray.style.strokeDashoffset=String(.13-t*1.3);
    stars.forEach((v,j)=>{
      const f=mod(clock*(road?.665:.51)-j*(road?.089:.21),1);
      const a=Math.sin(f*Math.PI)**9;
      v.style.opacity=clamp(.08+a*.84+pulse*.34);
    });
  };
}
