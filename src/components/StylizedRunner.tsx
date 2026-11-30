import React from 'react';

interface StylizedRunnerProps {
  className?: string;
}

/**
 * Stylized gold SVG runner for the engineering journey.
 * Isolated as a standalone component so an animated metallic runner
 * can replace it without touching the scroll choreography.
 */
export const StylizedRunner: React.FC<StylizedRunnerProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 120"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient id="runner-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff3c4" />
        <stop offset="50%" stopColor="#d4af37" />
        <stop offset="100%" stopColor="#8a6518" />
      </linearGradient>
    </defs>
    {/* Head */}
    <circle cx="76" cy="24" r="9" fill="url(#runner-gold)" />
    {/* Torso */}
    <path
      d="M68 35 L52 62 L62 66 L76 41 Z"
      fill="url(#runner-gold)"
    />
    {/* Forward arm */}
    <path
      d="M73 39 L94 46 L102 36"
      fill="none"
      stroke="url(#runner-gold)"
      strokeWidth="6.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Trailing arm */}
    <path
      d="M68 40 L48 48 L38 62"
      fill="none"
      stroke="url(#runner-gold)"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Forward leg */}
    <path
      d="M58 63 L76 76 L72 102"
      fill="none"
      stroke="url(#runner-gold)"
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Trailing leg */}
    <path
      d="M54 63 L34 78 L20 92"
      fill="none"
      stroke="url(#runner-gold)"
      strokeWidth="6.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
