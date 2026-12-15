'use strict';
// The track repeats in 1.5s phrases. Numbers after each cue are photo IDs,
// shown together like the two stacked views in photo 37.
const cues=[
  [0,60], [6,68,65], [9,59], [12,45,1],
  [15,43], [18,47,44], [21,16], [24,46],
  [30,67], [33,62,14], [36,61], [39,63],
  [42,2], [45,49,21], [48,64,19], [51,28],
  [54,30,27], [57,23,24], [58.5,20,25,26], [60,22,48],
  [63,29], [69,56,57], [72,58], [75,4],
  [78,9], [81,7,5], [84,6,8], [87,3,51,50],
  [88.5,52,53,54], [90,66], [93,13,12], [96,10],
  [99,11], [102,18,17], [105,15], [108,36,39],
  [111,42,35], [114,37], [117,32,40], [120,33],
  [123,38,41], [126,34], [129,55], [135,55],
  [138,46], [139.5,60], [141,29], [144,60]
];
const duration=153.36, ending=144;
const pages=cues.map(([at,...ids],i)=>({at,ids,end:cues[i+1]?.[0]??duration}));
const roll=[...new Set(pages.flatMap(p=>p.ids))];
const prints=[60,29,55,46];
const artworkFiles=['wink','ride','cover','shadows'];
const $=s=>document.querySelector(s);
const mod=(i,n)=>((i%n)+n)%n;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
const pad=n=>String(n).padStart(2,'0');
const indexAt=t=>{
  for(let i=pages.length-1;i>0;i--)if(t>=pages[i].at)return i;
  return 0;
};
const asset=path=>window.localFiles?.[path]||(window.recordBase||'')+path;
const picture=(id,thumb=false)=>asset('photos/'+id+(thumb?'s':'')+'.webp');
const drawing=id=>asset('art/'+artworkFiles[prints.indexOf(id)]+'.webp');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const tau=2*Math.PI;

// The web build streams compact copies in play order within the HTML itself.
// The separate offline build already has full-resolution data URIs.
const samples=new Map();
function receiveSamples(batch){
  for(const [key,src] of Object.entries(batch)){
    const img=samples.get(key)||new Image();
    samples.set(key,img);
    img.onload=()=>window.dispatchEvent(new Event('sampleloaded'));
    img.src=src;
  }
}
function sample(id,art=false){
  if(art&&id===60)return $('#sketch');
  if(!window.recordBase)return null;
  const key=(art?'a':'')+id;
  if(!samples.has(key))samples.set(key,new Image());
  return samples.get(key);
}
// A delayed download must not replace a more recently selected photo.
const upgrades=new WeakMap();
function showImage(img,source,preview){
  upgrades.delete(img);
  if(!preview||!window.recordBase){img.src=source;return}
  const full=new Image();
  upgrades.set(img,full);
  const showPreview=()=>{if(upgrades.get(img)===full)img.src=preview.currentSrc||preview.src};
  if(preview.src)showPreview();
  else preview.addEventListener('load',showPreview,{once:true});
  full.onload=()=>{
    if(upgrades.get(img)===full){
      img.src=full.src;
      upgrades.delete(img);
    }
  };
  const delays=[360,1500];
  let attempt=0;
  full.onerror=()=>{
    if(attempt>=delays.length||upgrades.get(img)!==full)return;
    const retry=new URL(source,document.baseURI);
    retry.searchParams.set('retry',String(attempt+1));
    setTimeout(()=>{
      const dialog=img.closest('dialog');
      if(img.isConnected&&(!dialog||dialog.open)&&upgrades.get(img)===full)full.src=retry.href;
    },delays[attempt++]);
  };
  full.src=source;
}
