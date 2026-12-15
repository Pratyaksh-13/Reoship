import { useEffect, useRef } from "react";

const LINE_COUNT = 8;
const STEP_X = 24;
const MAX_TRAIL_RIPPLES = 12;

type TrailRipple = {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  seed: number;
};

export function WaterRippleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let time = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerVx = 0;
    let pointerVy = 0;
    let pointerSpeed = 0;
    let lastSpawnAt = 0;
    let contourPulse = 0;
    let waveTravelX = 0;
    const trailRipples: TrailRipple[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function onPointerMove(event: PointerEvent) {
      if (pointerX > -1000) {
        const dx = event.clientX - pointerX;
        const dy = event.clientY - pointerY;
        pointerVx = Math.max(-18, Math.min(18, dx * 0.35));
        pointerVy = Math.max(-18, Math.min(18, dy * 0.35));
        const dist = Math.hypot(dx, dy);
        pointerSpeed = Math.min(1, dist / 24);

        const now = performance.now();
        if (now - lastSpawnAt > 42 && dist > 4) {
          lastSpawnAt = now;
          if (trailRipples.length >= MAX_TRAIL_RIPPLES) trailRipples.shift();
          trailRipples.push({
            x: event.clientX,
            y: event.clientY,
            age: 0,
            maxAge: 58,
            seed: now * 0.01,
          });
        }
      }
      pointerX = event.clientX;
      pointerY = event.clientY;
    }

    function onPointerDown(event: PointerEvent) {
      if (trailRipples.length >= MAX_TRAIL_RIPPLES) trailRipples.shift();
      trailRipples.push({
        x: event.clientX,
        y: event.clientY,
        age: 0,
        maxAge: 68,
        seed: performance.now() * 0.01,
      });
    }

    function onPointerLeave() {
      pointerX = -9999;
      pointerY = -9999;
      pointerSpeed = 0;
    }

    function onStageWave() {
      contourPulse = Math.min(1.8, contourPulse + 1.35);
      waveTravelX = 0;
    }

    function drawMouseWake(ctx2d: CanvasRenderingContext2D) {
      if (pointerX <= -1000) return;

      const intensity = 0.45 + pointerSpeed * 0.55;
      for (let w = 0; w < 3; w++) {
        const radiusX = 32 + w * 26 + Math.sin(time * 2.4 + w) * 4;
        const radiusY = 18 + w * 13;
        const alpha = (0.18 - w * 0.045) * intensity;
        if (alpha <= 0.01) continue;

        ctx2d.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.2; a += 0.2) {
          const wave = Math.sin(a * 3 - time * 3.4 + w * 1.4) * (2.6 + pointerSpeed * 3.2);
          const x = pointerX + Math.cos(a) * (radiusX + wave) + pointerVx * (w + 1) * 0.25;
          const y = pointerY + Math.sin(a) * (radiusY + wave * 0.65) + pointerVy * (w + 1) * 0.25;
          if (a === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
        ctx2d.closePath();
        ctx2d.lineWidth = w === 0 ? 1.5 : 1.1;
        ctx2d.strokeStyle =
          w % 2 === 0
            ? `rgba(42, 168, 194, ${alpha.toFixed(3)})`
            : `rgba(18, 96, 166, ${alpha.toFixed(3)})`;
        ctx2d.stroke();
      }
    }

    function draw() {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden || !ctx) return;

      time += 0.014 + contourPulse * 0.02;
      contourPulse *= 0.955;
      waveTravelX = (waveTravelX + 22) % (width + 400);
      pointerVx *= 0.9;
      pointerVy *= 0.9;
      pointerSpeed *= 0.94;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < LINE_COUNT; i++) {
        const baseY = ((i + 0.7) / (LINE_COUNT + 0.4)) * height;
        const alpha = 0.065 + (i % 3) * 0.015 + contourPulse * 0.065;
        ctx.beginPath();
        ctx.lineWidth = i % 2 === 0 ? 1.45 : 1.05;
        ctx.strokeStyle =
          i % 2 === 0
            ? `rgba(18, 96, 166, ${alpha.toFixed(3)})`
            : `rgba(42, 168, 194, ${alpha.toFixed(3)})`;

        for (let x = 0; x <= width + STEP_X; x += STEP_X) {
          const nx = x * 0.0032;
          const travelCrest =
            contourPulse > 0.04
              ? Math.exp(-Math.pow((x - waveTravelX) / 180, 2)) * 18 * contourPulse
              : 0;
          const primary =
            Math.sin(nx + time * (0.9 + i * 0.07) + i * 1.1) * (13 + contourPulse * 10);
          const harmonic = Math.cos(nx * 2.1 - time * 0.65 + i * 0.7) * 5.5;
          const y = baseY + primary + harmonic - travelCrest;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      drawMouseWake(ctx);

      for (let r = trailRipples.length - 1; r >= 0; r--) {
        const rip = trailRipples[r];
        if (!rip) continue;
        rip.age += 1;
        if (rip.age >= rip.maxAge) {
          trailRipples.splice(r, 1);
          continue;
        }
        const progress = rip.age / rip.maxAge;
        const alpha = (1 - progress) * (1 - progress) * 0.21;
        const rx = 16 + progress * 72;
        const ry = 10 + progress * 42;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.25; a += 0.25) {
          const distort = Math.sin(a * 3 + rip.seed - progress * 4.5) * 3.2;
          const px = rip.x + Math.cos(a) * (rx + distort);
          const py = rip.y + Math.sin(a) * (ry + distort * 0.65);
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = `rgba(42, 168, 194, ${alpha.toFixed(3)})`;
        ctx.stroke();
      }
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("reoship:stage-wave", onStageWave);
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("reoship:stage-wave", onStageWave);
    };
  }, []);

  return <canvas ref={canvasRef} className="water-ripple-canvas" aria-hidden="true" />;
}
