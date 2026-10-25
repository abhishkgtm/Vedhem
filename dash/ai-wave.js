// A seamless diagonal travelling wave. Stop drawing off-page; reduced-motion visitors get a static frame.
(() => {
 const section=document.getElementById('v-ai'),canvas=document.getElementById('ai-wave'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let width=0,height=0,frame=0,last=0;
 const active=()=>!section.hidden&&!document.hidden;
 function draw(time){
  if(!width||!height)return;
  ctx.clearRect(0,0,width,height);ctx.fillStyle=document.documentElement.dataset.theme==='dark'?'#ffffff':'#0a0a0a';
  const gap=width<500?24:28,t=motion.matches?0:time*.0012;
  for(let level=0;level<5;level++){
   ctx.beginPath();ctx.globalAlpha=.09+level*.045;
   for(let y=12;y<height;y+=gap)for(let x=12;x<width;x+=gap){
    const phase=(x+y)*.013-t;
    const wave=Math.sin(phase)*.8+Math.sin(phase*2)*.2,k=Math.max(0,Math.min(1,(wave+1)*.5));
    if(Math.min(4,Math.floor(k*5))!==level)continue;
    const radius=.75+k*.9,px=x+wave*11,py=y+wave*11;ctx.moveTo(px+radius,py);ctx.arc(px,py,radius,0,Math.PI*2);
   }
   ctx.fill();
  }
  ctx.globalAlpha=1;
 }
 function tick(time){frame=0;if(!active()||motion.matches)return;if(time-last>=33){draw(time);last=time;}frame=requestAnimationFrame(tick);}
 function update(){cancelAnimationFrame(frame);frame=0;if(!active())return;draw(performance.now());if(!motion.matches)frame=requestAnimationFrame(tick);}
 function size(){const box=section.getBoundingClientRect();if(!box.width||!box.height)return;const ratio=Math.min(devicePixelRatio||1,1.5);width=box.width;height=box.height;canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);update();}
 new ResizeObserver(size).observe(section);
 new MutationObserver(()=>{if(active())size();else update();}).observe(section,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 document.addEventListener('visibilitychange',update);motion.addEventListener('change',update);size();
})();
