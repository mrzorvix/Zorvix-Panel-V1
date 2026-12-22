import React, { useEffect } from "react";
import { useSettings } from "../context/SettingsContext";
import defaultMcBg from "../assets/images/mc_real_panel_1797943067496.jpg";

export function GlobalBackground() {
  const { panelBackgroundImage, panelBackgroundBlur } = useSettings();

  const resolvedBg = panelBackgroundImage || defaultMcBg;
  const resolvedBlur = panelBackgroundImage ? (panelBackgroundBlur || 0) : 0;

  useEffect(() => {
    document.documentElement.classList.add("has-bg-image");
    return () => {
      document.documentElement.classList.remove("has-bg-image");
    };
  }, [resolvedBg]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center bg-no-repeat transition-all duration-500"
      style={{
        backgroundImage: `url("${resolvedBg}")`,
        filter: resolvedBlur ? `blur(${resolvedBlur}px)` : undefined,
        transform: resolvedBlur ? "scale(1.08)" : "scale(1.01)",
      }}
    >
      <div
        className={
          panelBackgroundImage
            ? "absolute inset-0 bg-[#09080c]/58 backdrop-brightness-75"
            : "absolute inset-0 bg-[#09080c]/62"
        }
      />
    </div>
  );
}
