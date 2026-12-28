import { motionReduced } from '../utils/motion'
import React, { useEffect, useRef } from 'react';
import {createFluid,type FluidInput} from './fluidSimulation'
/**
 * Lusion-inspired real-time GPGPU Navier-Stokes fluid trail & chromatic cursor wake
 * running cleanly behind page sections with zero circle cursor element.
 */
export const FluidBackgroundCanvas: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isDarkRef = useRef(isDarkMode);
  const [ready, setReady] = React.useState(false);
  // Avoid allocating a second WebGL context during scroll-only navigation.
  useEffect(() => {
    const warm = () => {
      if (window.scrollY < window.innerHeight * .15) return;
      detach();
      setReady(true);
    };
    const detach = () => {
      window.removeEventListener('pointermove', warm);
      window.removeEventListener('pointerdown', warm);
    };
    window.addEventListener('pointermove', warm, { passive: true });
    window.addEventListener('pointerdown', warm, { passive: true });
    return detach;
  }, []);

  useEffect(() => {
    isDarkRef.current = isDarkMode;
  }, [isDarkMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !ready) return;

    if (motionReduced()) return;


    const touch = matchMedia('(pointer: coarse)').matches;
    const canvas=document.createElement('canvas');
    let frame=0, covered=false;
    let x=innerWidth/2, y=innerHeight/2, pointer=false, reset=true, burst=false;
    const snapshot = ():FluidInput => ({
      width:innerWidth,height:innerHeight,dpr:devicePixelRatio,touch,dark:isDarkRef.current,
      scroll:scrollY,hidden:covered || document.hidden || scrollY<innerHeight*.65,
      x,y,pointer,reset,burst
    });
    const simulation=createFluid(canvas,snapshot());
    if (!simulation) return;
    canvas.style.cssText='display:block;width:100%;height:100%';
    canvas.dataset.fluid='local';
    container.appendChild(canvas);
    function send(){
      frame=0;
      simulation?.update(snapshot());
      burst=reset=false;
    }
    function queue(){
      if(!frame)frame=requestAnimationFrame(send);
    }
    function move(point:{clientX:number;clientY:number},start=false){
      reset ||= !pointer || start;
      pointer=true;
      x=point.clientX; y=point.clientY;
      burst ||= start && scrollY>=innerHeight*.65;
      queue();
    }
    const mouse=(e:MouseEvent)=>move(e);
    const down=(e:PointerEvent)=>move(e,true);
    const finger=(e:TouchEvent)=>{if(e.touches[0])move(e.touches[0],e.type==='touchstart')};
    const events=new AbortController();
    const options={passive:true,signal:events.signal};
    window.addEventListener('mousemove',mouse,options);
    window.addEventListener('pointerdown',down,options);
    window.addEventListener('touchstart',finger,options);
    window.addEventListener('touchmove',finger,options);
    window.addEventListener('resize',queue,options);
    window.addEventListener('scroll',queue,options);
    document.addEventListener('visibilitychange',queue,options);
    const train = document.querySelector('#process .sticky');
    const observer=new IntersectionObserver(([entry])=>{
      const hidden=entry.isIntersecting && entry.intersectionRect.height >=
        Math.min(entry.boundingClientRect.height,entry.rootBounds?.height ?? innerHeight)-2;
      if(covered!==hidden){covered=hidden;reset=true;queue()}
    },{threshold:Array.from({length:101},(_,i)=>i/100)});
    if(train)observer.observe(train);
    return ()=>{
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      simulation?.dispose();
      canvas.remove();
    };
  }, [ready]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[1]"
    />
  );
};
