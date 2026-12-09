import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * Subtle desktop-only radial gold cursor glow using GPU transform.
 */
export const CursorGlow: React.FC = () => {
  const glowRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (
      reducedMotion ||
      typeof window === 'undefined' ||
      window.innerWidth <= 860 ||
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return;
    }
    const el = glowRef.current;
    if (!el) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX - 180;
      targetY = e.clientY - 180;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        el.style.opacity = '1';
        el.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      });
    };
    const onLeave = () => {
      el.style.opacity = '0';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '360px',
        height: '360px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(212, 175, 55, 0.09) 0%, transparent 68%)',
        pointerEvents: 'none',
        zIndex: 40,
        opacity: 0,
        transition: 'opacity 0.3s ease',
        willChange: 'transform',
      }}
    />
  );
};
