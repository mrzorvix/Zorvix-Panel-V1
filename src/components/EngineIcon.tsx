import React from "react";

interface EngineIconProps {
  type?: string;
  size?: number;
  className?: string;
}

/**
 * Recognizable colored SVG icons for Minecraft engines and app runtimes.
 */
export function EngineIcon({ type, size = 28, className = "" }: EngineIconProps) {
  const key = (type || "minecraft").toLowerCase();

  if (key.includes("paper")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Paper">
        <rect width="32" height="32" rx="8" fill="#1b2638" />
        <path d="M9 8h10l5 5v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z" fill="#e2e8f0" />
        <path d="M19 8v5h5" fill="#94a3b8" />
        <path d="M17.5 15l-3.5 5h3l-1 4 4.5-6h-3l1.5-3h-1.5z" fill="#2563eb" />
      </svg>
    );
  }

  if (key.includes("purpur")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Purpur">
        <rect width="32" height="32" rx="8" fill="#2a163d" />
        <rect x="7" y="7" width="18" height="18" rx="2" fill="#9333ea" />
        <rect x="7" y="7" width="9" height="9" fill="#c084fc" fillOpacity="0.55" />
        <rect x="16" y="16" width="9" height="9" fill="#581c87" fillOpacity="0.65" />
        <rect x="16" y="7" width="9" height="9" fill="#a855f7" fillOpacity="0.35" />
      </svg>
    );
  }

  if (key.includes("spigot") || key.includes("bukkit")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Spigot">
        <rect width="32" height="32" rx="8" fill="#322110" />
        <path d="M9 12h14v4H18v4h-4v-4H9v-4z" fill="#f59e0b" />
        <rect x="12" y="8" width="8" height="4" rx="1" fill="#fbbf24" />
        <path d="M16 21c0 0-2.5 2.4-2.5 3.8a2.5 2.5 0 0 0 5 0C18.5 23.4 16 21 16 21z" fill="#38bdf8" />
      </svg>
    );
  }

  if (key.includes("fabric")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Fabric">
        <rect width="32" height="32" rx="8" fill="#29241e" />
        <path d="M10 9l12-2 2 16-12 2L10 9z" fill="#e7dcc9" />
        <path d="M10 9l12-2v4l-12 2V9z" fill="#c7b69b" />
        <path d="M13 16l7-1.2M13.5 19.5l6.5-1.1" stroke="#6b5d47" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (key.includes("forge") || key.includes("neoforge")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Forge">
        <rect width="32" height="32" rx="8" fill="#1e2433" />
        <path d="M7 12h18v3c-2.5 1.2-5 1.8-6 2.8V21h3v3H10v-3h3v-3.2c-1-1-3.5-1.6-6-2.8v-3z" fill="#cbd5e1" />
        <path d="M9 12h14v2H9v-2z" fill="#f97316" />
      </svg>
    );
  }

  if (key.includes("velocity")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Velocity">
        <rect width="32" height="32" rx="8" fill="#0d2830" />
        <path d="M7 10h5l4 10 4-10h5l-6.8 14h-4.4L7 10z" fill="#22d3ee" />
      </svg>
    );
  }

  if (key.includes("bungee") || key.includes("waterfall")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="BungeeCord">
        <rect width="32" height="32" rx="8" fill="#2b2016" />
        <circle cx="11" cy="11" r="3" fill="#f59e0b" />
        <circle cx="21" cy="11" r="3" fill="#f59e0b" />
        <circle cx="16" cy="22" r="3" fill="#fbbf24" />
        <path d="M11 11l5 11 5-11M11 11h10" stroke="#fcd34d" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (key.includes("node")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Node.js">
        <rect width="32" height="32" rx="8" fill="#14261a" />
        <path d="M16 6l9 5.2v9.6L16 26l-9-5.2v-9.6L16 6z" fill="#22c55e" fillOpacity="0.2" stroke="#22c55e" strokeWidth="2" />
        <text x="16" y="19.5" textAnchor="middle" fill="#4ade80" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          JS
        </text>
      </svg>
    );
  }

  if (key.includes("python")) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Python">
        <rect width="32" height="32" rx="8" fill="#162231" />
        <path d="M16 7c-4 0-4 2-4 3.5V13h5v1H10c-2 0-3 1.4-3 3.5S8 21 10 21h2v-2.2c0-1.6 1.2-2.8 3-2.8h4c1.5 0 2.5-1 2.5-2.5v-3C21.5 8.5 19.5 7 16 7z" fill="#3b82f6" />
        <circle cx="13.8" cy="10.2" r="1" fill="#fff" />
        <path d="M16 25c4 0 4-2 4-3.5V19h-5v-1h7c2 0 3-1.4 3-3.5S24 11 22 11h-2v2.2c0 1.6-1.2 2.8-3 2.8h-4c-1.5 0-2.5 1-2.5 2.5v3C10.5 23.5 12.5 25 16 25z" fill="#facc15" />
        <circle cx="18.2" cy="21.8" r="1" fill="#1e293b" />
      </svg>
    );
  }

  // Default: Minecraft Grass Block
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-label="Minecraft">
      <rect width="32" height="32" rx="8" fill="#182018" />
      <rect x="6" y="6" width="20" height="20" rx="2" fill="#6b4423" />
      <rect x="6" y="6" width="20" height="7" rx="1" fill="#4f9d3a" />
      <rect x="6" y="12" width="4" height="3" fill="#4f9d3a" />
      <rect x="13" y="12" width="5" height="2" fill="#4f9d3a" />
      <rect x="21" y="12" width="5" height="3" fill="#4f9d3a" />
      <rect x="9" y="17" width="4" height="3" fill="#523217" />
      <rect x="19" y="20" width="4" height="3" fill="#523217" />
      <rect x="10" y="7" width="3" height="2" fill="#6ec254" />
      <rect x="19" y="8" width="4" height="2" fill="#6ec254" />
    </svg>
  );
}
