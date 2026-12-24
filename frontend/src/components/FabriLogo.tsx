import React from 'react';

interface FabriLogoProps {
  className?: string;
}

/**
 * The Fabri Signature Emblem — Art & Craft Monogram
 * Sculpted architectural "F" ribbons paired with an artisan negative-space spark.
 */
export const FabriLogo: React.FC<FabriLogoProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Primary sculpted vertical spine & top cantilever */}
    <path
      d="M7 6.5C7 5.67157 7.67157 5 8.5 5H24.5C25.3284 5 26 5.67157 26 6.5C26 8.433 24.433 10 22.5 10H12V25.5C12 26.8807 10.8807 28 9.5 28C8.11929 28 7 26.8807 7 25.5V6.5Z"
      fill="currentColor"
    />
    {/* Interlocking craft crossbar */}
    <path
      d="M14 14.5H21.5C22.8807 14.5 24 15.6193 24 17C24 18.3807 22.8807 19.5 21.5 19.5H14V14.5Z"
      fill="currentColor"
    />
    {/* Artisan 4-point spark in negative space */}
    <path
      d="M22.5 20.5C22.5 23.2614 20.2614 25.5 17.5 25.5C20.2614 25.5 22.5 27.7386 22.5 30.5C22.5 27.7386 24.7386 25.5 27.5 25.5C24.7386 25.5 22.5 23.2614 22.5 20.5Z"
      fill="currentColor"
    />
  </svg>
);
