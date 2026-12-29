import React, { useEffect, useRef, useState } from 'react';

interface TiltFrameProps {
  children: React.ReactNode;
  className?: string;
  /** Maximum tilt angle in degrees (kept calm and restrained for studio aesthetic). */
  maxTilt?: number;
}

/**
 * Calm GPU-accelerated 3D perspective tilt on pointer hover.
 * Automatically disables on touch-only pointers and when prefers-reduced-motion is enabled.
 */
export function TiltFrame({ children, className = '', maxTilt = 5 }: TiltFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [canTilt, setCanTilt] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    setCanTilt(!reduced && finePointer);
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canTilt || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTilt;
    const rx = -(py - 0.5) * 2 * maxTilt;
    ref.current.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`;
  };

  const handleLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={className}
      style={{
        transition: canTilt ? 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)' : undefined,
        transformStyle: canTilt ? 'preserve-3d' : undefined,
        willChange: canTilt ? 'transform' : undefined,
      }}
    >
      {children}
    </div>
  );
}
