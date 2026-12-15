'use strict';
// Two fixed, cached canvases. Light stays put over the grooves. The printed
// label and the tiny subdivisions on the run-out ring turn with the music.
function randomSequence(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function noisePaper(){
  const tile=document.createElement('canvas');tile.width=tile.height=352;
  const random=randomSequence(1227),g=tile.getContext('2d'),p=g.createImageData(352,352);
  for(let i=0;i<p.data.length;i+=4){
    const v=(random()+random())*126;
    p.data[i]=p.data[i+1]=p.data[i+2]=v;p.data[i+3]=160;
  }
  g.putImageData(p,0,0);
  for(let i=0;i<140;i++){
    g.fillStyle=random()>.4?'#fff8ee65':'#04163845';
    g.fillRect(random()*352,random()*352,random()*2,.3+random());
  }
  $('#grit').style.backgroundImage='url('+tile.toDataURL()+')';
  return tile;
}
// Based on their interlaced white and black snakes made from fuse beads.
function printSnakes(g){
  const navy='#151938',white='#fff0d6',red='#f02e2d';
  g.save();g.scale(5.62,5.62);g.translate(-36,-35);
  g.lineJoin=g.lineCap='round';
  const stroke=(d,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d))};
  const solid=(d,c)=>{g.fillStyle=c;g.fill(new Path2D(d))};
  function snake(d,c,spots,k=8){
    stroke(d,navy,k+1.4); stroke(d,c,k);
    g.setLineDash([.8,2.65]);stroke(d,spots,1.15);g.setLineDash([]);
  }
  snake('M28 22C24 14 10 12 10 26C9 40 34 31 46 39C56 46 43 54 36 51Q32 50 28 48',white,navy);
  snake('M44 22C51 10 67 21 59 32C53 41 15 36 24 51C27 56 39 52 35 58C33 62 27 62 26 67',navy,white);
  stroke('M32 55 Q38.5 57 33 61L26 67L24 71',navy,1.4);
  snake('M48 44C49 54 31 55 29 48',white,navy,6.6);
  function flower(x,y,s){
    g.save();g.translate(x,y);g.scale(s,s);
    for(let j=0;j<5;j++){
      solid('M0 0Q-5-6 0-7Q4-5 0 0',white);g.rotate(tau/5);
    }
    stroke('M0 0h.1',red,2.6);g.restore();
  }
  flower(16,11,.88);flower(54,11,.95);flower(49,45,.8);
  for(const flip of [false,true]){
    g.save();if(flip){g.translate(72,0);g.scale(-1,1)}
    const head='M21 18C31 14 34 21 34.5 27Q34 30 30 28L23 25Q20 24 21 18Z';
    stroke(head,navy,1.3);solid(head,flip?navy:white);
    stroke('M28 21l.9 2',flip?white:navy,2.7);
    stroke('M28 21l.1.2',red,.9);
    stroke('M33 27l2.7 2',white,.9);
    solid('M6 39Q1 35 3 34Q4 33 6 35Q8 32 9 35Q9 36 6 39',white);
    g.restore();
  }
  g.restore();
}
function pressRecord(size,paper){
  const side=clamp(Math.ceil(size*(devicePixelRatio||1)*1.24),920,1840);
  const setup=sel=>{
    const c=$(sel);c.width=c.height=side;
    const g=c.getContext('2d');g.scale(side/2000,side/2000);g.translate(1000,1000);return g;
  };
  const g=setup('#disc'),l=setup('#label'),random=randomSequence(365);
  function fill(c,r,color){
    c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
  }
  function ring(c,r,color,w=1,a=0,b=tau){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke();
  }
  function fan(stops,angle){
    const f=g.createConicGradient(angle,0,0);
    stops.forEach(([at,c])=>f.addColorStop(at,c));return f;
  }
  fill(g,1000,'#0e0d12');
  ring(g,996,fan([[0,'#9598ad'],[.12,'#161214'],[.28,'#8a7581'],[.42,'#0a090c'],[.69,'#c7daf4'],[.81,'#404254'],[.92,'#a8b3ca'],[1,'#9598ad']],0),4);
  ring(g,988,'#050404',6);ring(g,983,'#6f686c',1.4);
  const shade=fan([
    [0,'#151417'],[.06,'#0a090c'],[.124,'#18171c'],[.164,'#41414b'],[.18,'#6b6e77'],[.19,'#8a8e9c'],
    [.199,'#53535b'],[.245,'#18181b'],[.272,'#121116'],[.318,'#0c0b0d'],[.395,'#25252d'],
    [.436,'#13121a'],[.51,'#0b0b0e'],[.565,'#1b1918'],[.636,'#36363f'],[.672,'#818390'],
    [.69,'#c1c1c3'],[.714,'#69656c'],[.736,'#4b4a50'],[.77,'#1a191c'],[.85,'#09080a'],
    [.926,'#14141b'],[.959,'#30303a'],[.98,'#28282d'],[1,'#151417']
  ],-.23);
  fill(g,979,shade);
  for(let i=418;i<974;i+=3.1+random()*1.7){
    ring(g,i,'rgba(1,2,6,'+(.33+.43*random())+')',1.82+random());
    ring(g,i+1.6,'rgba(226,227,248,'+(.06+.18*random())+')',.9+random()*.6);
  }
  for(const a of [442,536,643,745,850,966]){
    ring(g,a,'#05050ab5',10);ring(g,a-5,'#797b8354',1.5);ring(g,a+6,'#adb0bb88',1.7);
  }
  ring(g,389,'#09090dab',95);ring(g,399,'#93939b50',1.3);
  ring(g,371,'#77798861',1.6);ring(g,354,'#050409da',9);
  for(let i=0;i<365;i++){
    l.rotate(tau/365);
    l.fillStyle=i%5?'#f8eac349':'#f8eac384';l.fillRect(-.85,-418,1.7,i%5?5:11);
  }
  for(let i=0;i<23;i++){
    const ang=random()*tau;
    ring(l,452+random()*515,'rgba(255,239,210,'+(.04+random()*.11)+')',1.4,ang,ang+.14+random()*.32);
  }
  fill(l,348,'#eb3130');
  l.save();l.beginPath();l.arc(0,0,347,0,tau);l.clip();l.globalCompositeOperation='overlay';
  l.globalAlpha=.58;l.fillStyle=l.createPattern(paper,'repeat');l.fillRect(-350,-350,700,700);l.restore();
  ring(l,346,'#ffdfb272',2.5);ring(l,324,'#fff1d3cf',2.4);
  ring(l,234,'#ffeacf9e',1.5);ring(l,229,'#f49b7959',2);
  printSnakes(l);
  function arcType(txt,reverse){
    l.save();l.fillStyle='#fff0d6';l.textAlign='center';l.textBaseline='middle';l.font=(reverse?'bold 41px Pen, sans-serif':'47px Brush,serif');
    [...txt].forEach((char,i)=>{
      l.save();l.rotate((i-(txt.length-1)/2)*(reverse?-.118:.239));
      l.fillText(char,0,reverse?278:-276);l.restore();
    });l.restore();
  }
  arcType('刘昭睿 × 王思淼',false);arcType('12.27   /   365',true);
  for(const direction of [-1,1]){
    l.save();l.translate(277*direction,0);l.rotate(.25);
    l.strokeStyle='#fff4df';l.lineWidth=5.4;
    l.stroke(new Path2D('M-28 2L28 -2 M0 -32L-1 30 M-18 -21L16 22 M19 -23L-20 19'));
    l.restore();
  }
}
function prepareWaveform(){
  const c=$('#wave'),g=c.getContext('2d'),box=c.getBoundingClientRect();
  const dpr=Math.min(devicePixelRatio||1,2.5);
  c.width=Math.round(box.width*dpr);c.height=Math.round(box.height*dpr);
  const n=Math.max(24,Math.floor(box.width/4.3)),step=c.width/n;
  const values=[];
  for(let i=0;i<n;i++){
    const start=Math.floor(i*levels.length/n/3)*3,end=Math.floor((i+1)*levels.length/n/3)*3;
    let sum=0;
    for(let j=start;j<end;j+=3)sum+=.46*levels[j]+.34*levels[j+1]+.20*levels[j+2];
    values.push(.1+sum*3/Math.max(3,end-start)/233);
  }
  let last=-1;
  return t=>{
    const upto=Math.floor(n*t/duration);if(last===upto)return;
    last=upto;g.clearRect(0,0,c.width,c.height);
    values.forEach((v,i)=>{
      const height=Math.min(.93,v*v*1.6+.11)*c.height;
      g.fillStyle=i<upto?'#fff3d9':'#ffefd687';
      g.fillRect(step*(i+.29),(c.height-height)*.5,step*.45,height);
    });
  };
}
