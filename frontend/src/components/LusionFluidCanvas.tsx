import React, { useEffect, useRef } from 'react';

/**
 * Real-time 60fps Lusion-Inspired 3D Fluid Ribbon & Particle Mesh Canvas
 * Fixed behind all non-Hero sections, reacting organically to cursor movement
 * and adapting seamlessly to Bright / Dark mode.
 */
export const LusionFluidCanvas: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mousePosRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mousePosRef.current = {
        x: e.clientX / Math.max(window.innerWidth, 1),
        y: e.clientY / Math.max(window.innerHeight, 1),
      };
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2));
    let height = (canvas.height = window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
      height = canvas.height = window.innerHeight * Math.min(window.devicePixelRatio || 1, 2);
    };
    window.addEventListener('resize', handleResize);

    // 3D particle nodes forming an undulating kinetic wave field
    const count = 42;
    const nodes = Array.from({ length: count }, (_, i) => ({
      baseX: (i % 7) / 6,
      baseY: Math.floor(i / 7) / 5,
      phase: i * 0.45,
      radius: 1.5 + (i % 3) * 0.9,
    }));

    let time = 0;
    let smoothMouseX = 0.5;
    let smoothMouseY = 0.5;

    const render = () => {
      time += 0.016;
      smoothMouseX += (mousePosRef.current.x - smoothMouseX) * 0.06;
      smoothMouseY += (mousePosRef.current.y - smoothMouseY) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const accentRGB = isDarkMode ? '217, 38, 56' : '123, 20, 39';
      const neutralRGB = isDarkMode ? '255, 255, 255' : '17, 17, 17';

      // Draw 3 Lusion-style fluid sine ribbons across the canvas
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        const yBase = height * (0.28 + r * 0.22);
        const amp = height * (0.06 + r * 0.015);
        for (let x = 0; x <= width; x += 18) {
          const normX = x / width;
          const distToMouse = Math.abs(normX - smoothMouseX);
          const mouseLift = Math.exp(-distToMouse * 4) * (smoothMouseY - 0.5) * 90;
          const y =
            yBase +
            Math.sin(normX * 4.5 + time * (0.7 + r * 0.2) + r * 1.4) * amp +
            Math.cos(normX * 2.2 - time * 0.5) * (amp * 0.4) +
            mouseLift;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          r === 1
            ? `rgba(${accentRGB}, ${isDarkMode ? 0.18 : 0.12})`
            : `rgba(${neutralRGB}, ${isDarkMode ? 0.06 : 0.05})`;
        ctx.lineWidth = r === 1 ? 1.8 : 1.1;
        ctx.stroke();
      }

      // Compute projected node positions & draw subtle constellation links
      const projected = nodes.map((n) => {
        const px = n.baseX * width + Math.sin(time + n.phase) * 26;
        const py = n.baseY * height + Math.cos(time * 0.8 + n.phase) * 22;
        const dx = px - smoothMouseX * width;
        const dy = py - smoothMouseY * height;
        const dist = Math.hypot(dx, dy);
        const repel = Math.max(0, 1 - dist / (width * 0.25)) * 28;
        return {
          x: px + (dx / (dist || 1)) * repel,
          y: py + (dy / (dist || 1)) * repel,
          r: n.radius,
          dist,
        };
      });

      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < width * 0.16) {
            const alpha = (1 - d / (width * 0.16)) * (isDarkMode ? 0.12 : 0.08);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${neutralRGB}, ${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const nearMouse = p.dist < width * 0.18;
        ctx.beginPath();
        ctx.arc(p.x, p.y, nearMouse ? p.r * 1.6 : p.r, 0, Math.PI * 2);
        ctx.fillStyle = nearMouse
          ? `rgba(${accentRGB}, ${isDarkMode ? 0.75 : 0.65})`
          : `rgba(${neutralRGB}, ${isDarkMode ? 0.22 : 0.16})`;
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [isDarkMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[1] opacity-90"
    />
  );
};
