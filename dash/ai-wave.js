// One diagonal patch runs corner to corner, then softly resets in the northwest without a pause. Stop drawing off-page; reduced-motion visitors get a static frame.
(() => {
 const section=document.getElementById('v-ai'),canvas=document.getElementById('ai-wave'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let width=0,height=0,frame=0,last=0,started=null;
 const active=()=>!section.hidden&&!document.hidden;
 function draw(time){
  if(!width||!height)return;
  ctx.clearRect(0,0,width,height);ctx.fillStyle=document.documentElement.dataset.theme==='dark'?'#ffffff':'#0a0a0a';
  const gap=width<500?24:28,diagonal=Math.hypot(width,height),vx=width/diagonal,vy=height/diagonal;
  const band=Math.max(70,Math.min(120,width*.11)),spread=Math.max(120,Math.min(width,height)*.42);
  const progress=motion.matches ? .5 : ((time-started)/5000)%1,front=progress*diagonal;
  const edge=motion.matches ? 1 : Math.min(1,progress/.035,(1-progress)/.035);
  const fade=edge*edge*(3-2*edge);
  for(let level=0;level<5;level++){
   ctx.beginPath();ctx.globalAlpha=(level+1)*.06*fade;
   for(let y=12;y<height;y+=gap)for(let x=12;x<width;x+=gap){
    const offset=(x*vx+y*vy-front)/band,cross=(-x*vy+y*vx)/spread;
    const k=Math.exp(-.5*(offset*offset+cross*cross));
    if(k<.06)continue;
    if(Math.min(4,Math.floor(k*5))!==level)continue;
    const lift=offset*Math.exp(-.5*offset*offset)*12;
    const radius=.75+k*.9,px=x+vx*lift,py=y+vy*lift;ctx.moveTo(px+radius,py);ctx.arc(px,py,radius,0,Math.PI*2);
   }
   ctx.fill();
  }
  ctx.globalAlpha=1;
 }
 function tick(time){frame=0;if(!active()||motion.matches)return;if(time-last>=33){draw(time);last=time;}frame=requestAnimationFrame(tick);}
 function update(){cancelAnimationFrame(frame);frame=0;if(!active()){started=null;return;}const now=performance.now();if(started===null)started=now;draw(now);if(!motion.matches)frame=requestAnimationFrame(tick);}
 function size(){const box=section.getBoundingClientRect();if(!box.width||!box.height)return;const ratio=Math.min(devicePixelRatio||1,1.5);width=box.width;height=box.height;canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);update();}
 new ResizeObserver(size).observe(section);
 new MutationObserver(()=>{if(active())size();else update();}).observe(section,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 document.addEventListener('visibilitychange',update);motion.addEventListener('change',update);size();
})();
