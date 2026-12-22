import React from "react";

interface ZorvixLogoProps {
  size?: number;
  className?: string;
}

export function ZorvixLogo({ size = 32, className = "" }: ZorvixLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Zorvix Panel logo"
    >
      <defs>
        <linearGradient id="zorvix-bg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1c1230" />
          <stop offset="100%" stopColor="#09060f" />
        </linearGradient>
        <linearGradient id="zorvix-accent" x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e9d5ff" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#7e22ce" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="11"
        fill="url(#zorvix-bg)"
        stroke="#a855f7"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <path
        d="M14 14.5H34L16.5 33.5H34"
        stroke="url(#zorvix-accent)"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
