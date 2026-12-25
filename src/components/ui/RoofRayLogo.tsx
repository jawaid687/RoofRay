import React from 'react';

interface RoofRayLogoProps {
  /** Visual size in the header's terms; the lockup is drawn a little shorter than this. */
  size?: number;
  className?: string;
}

// House, rooftop panel and sun, beside the Roofline wordmark. Drawn from the owner's reference.
const ROOF = 'M6 98L64 50L128 112H178';
const DETAILS = 'M48 88h13v13H48ZM65 88h13v13H65ZM48 105h13v13H48ZM65 105h13v13H65ZM110 75H150L177 101H137Z';
const SUN = 'M99.4 69L92.3 62.2A30 30 0 0 1 150.9 69Z';
const RAYS = 'M121 6V21M85 19L95 29M157 19L147 30M163 51L176 49';
const WORDMARK =
  'M8 35V85 M8 54L31 43.86M40 60A20 20 0 1 0 80 60A20 20 0 1 0 40 60ZM92 60A20 20 0 1 0 132 60A20 20 0 1 0 92 60ZM148 85V30A14 14 0 0 1 162 16H168 M136 40H166 M184 35V85 M184 54L207 43.86M218 60A20 20 0 1 0 258 60A20 20 0 1 0 218 60ZM258 35V85M274 38L295 82 M313 38L283 103';

export const RoofRayLogo: React.FC<RoofRayLogoProps> = ({ size = 32, className = '' }) => (
  <svg
    height={size}
    width={(size * 474) / 120}
    viewBox="0 0 474 120"
    fill="none"
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 select-none ${className}`}
    role="img"
    aria-label="RoofRay Logo"
  >
    <g transform="translate(0 2) scale(.76)">
      <path d={ROOF} stroke="rgb(var(--color-accent))" strokeWidth="13" strokeLinecap="round" />
      <path d={DETAILS} fill="rgb(var(--color-accent))" />
      <path d={SUN} fill="rgb(var(--color-accent))" />
      <path d={RAYS} stroke="rgb(var(--color-accent))" strokeWidth="11" strokeLinecap="round" />
    </g>
    <path d={WORDMARK} transform="translate(152 0)" stroke="rgb(var(--color-accent))" strokeWidth="10" />
  </svg>
);
