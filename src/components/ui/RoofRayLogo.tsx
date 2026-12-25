import React from 'react';

interface RoofRayLogoProps {
  /** Visual size in the header's terms; the wordmark is drawn a little shorter than this. */
  size?: number;
  className?: string;
}

// Roofline wordmark: the r arms rise at 23.8 degrees, Dhaka's latitude.
// Source: assets/logo-exploration/build.py
const WORDMARK =
  'M8 35V85 M8 54L31 43.86M40 60A20 20 0 1 0 80 60A20 20 0 1 0 40 60ZM92 60A20 20 0 1 0 132 60A20 20 0 1 0 92 60ZM148 85V30A14 14 0 0 1 162 16H168 M136 40H166 M184 35V85 M184 54L207 43.86M218 60A20 20 0 1 0 258 60A20 20 0 1 0 218 60ZM258 35V85M274 38L295 82 M313 38L283 103';

export const RoofRayLogo: React.FC<RoofRayLogoProps> = ({ size = 32, className = '' }) => (
  <svg
    height={size * 0.85}
    width={(size * 0.85 * 322) / 106}
    viewBox="0 6 322 106"
    fill="none"
    stroke="rgb(var(--color-accent))"
    strokeWidth="10"
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 select-none ${className}`}
    role="img"
    aria-label="RoofRay Logo"
  >
    <path d={WORDMARK} />
  </svg>
);
