import { useEffect } from 'react';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Tracks mouse pointer movement and device orientation tilt to smoothly drive
 * CSS custom properties (--bv-px, --bv-py in range [-1, 1]) on :root for the
 * layered parallax background gradients defined in index.css.
 */
export function useBackgroundParallax(): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const root = document.documentElement;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      root.style.setProperty('--bv-px', '0');
      root.style.setProperty('--bv-py', '0');
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId: number | null = null;
    let hasRecentMouse = false;

    const tick = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;

      if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
        currentX = targetX;
        currentY = targetY;
        root.style.setProperty('--bv-px', currentX.toFixed(4));
        root.style.setProperty('--bv-py', currentY.toFixed(4));
        rafId = null;
        return;
      }

      currentX += dx * 0.085;
      currentY += dy * 0.085;
      root.style.setProperty('--bv-px', currentX.toFixed(4));
      root.style.setProperty('--bv-py', currentY.toFixed(4));
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      hasRecentMouse = true;
      targetX = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      targetY = clamp((e.clientY / h - 0.5) * 2, -1, 1);
      scheduleTick();
    };

    const handlePointerLeave = () => {
      hasRecentMouse = false;
      targetX = 0;
      targetY = 0;
      scheduleTick();
    };

    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (hasRecentMouse) return;
      if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
      // gamma: left-to-right tilt [-90, 90], centered at 0
      // beta: front-to-back tilt [-180, 180], centered around typical holding angle ~35deg
      targetX = clamp(e.gamma / 35, -1, 1);
      targetY = clamp((e.beta - 35) / 35, -1, 1);
      scheduleTick();
    };

    const handleMotionPrefChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        targetX = 0;
        targetY = 0;
        currentX = 0;
        currentY = 0;
        root.style.setProperty('--bv-px', '0');
        root.style.setProperty('--bv-py', '0');
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);

    if ('DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
    }
    motionQuery.addEventListener('change', handleMotionPrefChange);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      if ('DeviceOrientationEvent' in window) {
        window.removeEventListener('deviceorientation', handleDeviceOrientation);
      }
      motionQuery.removeEventListener('change', handleMotionPrefChange);
      root.style.setProperty('--bv-px', '0');
      root.style.setProperty('--bv-py', '0');
    };
  }, []);
}
