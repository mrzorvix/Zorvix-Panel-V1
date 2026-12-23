import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";
import { io } from "socket.io-client";

export const SettingsContext = createContext<any>(null);

const THEME_VAR_NAMES = [
  "--theme-100",
  "--theme-200",
  "--theme-300",
  "--theme-400",
  "--theme-500",
  "--theme-600",
  "--theme-700",
  "--theme-800",
  "--theme-900",
  "--theme-950",
  "--theme-rgb-500",
  "--theme-rgb-600",
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixHex(a: string, b: string, weight: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const r = Math.round(ar + (br - ar) * weight);
  const g = Math.round(ag + (bg - ag) * weight);
  const bl = Math.round(ab + (bb - ab) * weight);
  return `#${[r, g, bl].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
}

export function applyAccentTheme(themeName: string, customHex?: string) {
  const root = document.documentElement;
  const activeHex = typeof customHex === "string" ? customHex.trim() : "";

  if (activeHex && /^#[0-9a-fA-F]{6}$/.test(activeHex)) {
    root.setAttribute("data-theme", "custom");
    const s100 = mixHex(activeHex, "#ffffff", 0.85);
    const s200 = mixHex(activeHex, "#ffffff", 0.72);
    const s300 = mixHex(activeHex, "#ffffff", 0.55);
    const s400 = mixHex(activeHex, "#ffffff", 0.32);
    const s500 = mixHex(activeHex, "#ffffff", 0.14);
    const s600 = activeHex;
    const s700 = mixHex(activeHex, "#000000", 0.16);
    const s800 = mixHex(activeHex, "#000000", 0.32);
    const s900 = mixHex(activeHex, "#000000", 0.48);
    const s950 = mixHex(activeHex, "#000000", 0.70);

    const [r5, g5, b5] = hexToRgb(s500);
    const [r6, g6, b6] = hexToRgb(s600);

    root.style.setProperty("--theme-100", s100);
    root.style.setProperty("--theme-200", s200);
    root.style.setProperty("--theme-300", s300);
    root.style.setProperty("--theme-400", s400);
    root.style.setProperty("--theme-500", s500);
    root.style.setProperty("--theme-600", s600);
    root.style.setProperty("--theme-700", s700);
    root.style.setProperty("--theme-800", s800);
    root.style.setProperty("--theme-900", s900);
    root.style.setProperty("--theme-950", s950);
    root.style.setProperty("--theme-rgb-500", `${r5}, ${g5}, ${b5}`);
    root.style.setProperty("--theme-rgb-600", `${r6}, ${g6}, ${b6}`);
  } else {
    for (const v of THEME_VAR_NAMES) {
      root.style.removeProperty(v);
    }
    root.setAttribute("data-theme", themeName || "purple");
  }
}

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const [panelName, setPanelName] = useState<string>("Zorvix Panel");
  const [panelLogo, setPanelLogo] = useState<string>("");
  const [panelBackgroundImage, setPanelBackgroundImage] = useState<string>("");
  const [panelBackgroundBlur, setPanelBackgroundBlur] = useState<number>(10);
  const [enablePlayit, setEnablePlayit] = useState<boolean>(false);
  const [enableTutorial, setEnableTutorial] = useState<boolean>(true);
  const [enableRegistration, setEnableRegistration] = useState<boolean>(true);
  const [theme, setTheme] = useState<string>("purple");
  const [customAccentColor, setCustomAccentColor] = useState<string>("");
  const [defaultRuntime] = useState<string>("docker");

  const fetchSettings = async () => {
    try {
      const res = await axios.get("/api/settings");
      if (res.data.panelName) setPanelName(res.data.panelName);
      if (res.data.panelLogo !== undefined) setPanelLogo(res.data.panelLogo);
      if (res.data.panelBackgroundImage !== undefined) setPanelBackgroundImage(res.data.panelBackgroundImage);
      if (res.data.panelBackgroundBlur !== undefined) setPanelBackgroundBlur(res.data.panelBackgroundBlur);
      if (res.data.enablePlayit !== undefined) setEnablePlayit(res.data.enablePlayit);
      if (res.data.enableTutorial !== undefined) setEnableTutorial(res.data.enableTutorial);
      if (res.data.enableRegistration !== undefined) setEnableRegistration(res.data.enableRegistration);

      const nextTheme = res.data.theme || "purple";
      const nextCustom = res.data.customAccentColor || "";
      setTheme(nextTheme);
      setCustomAccentColor(nextCustom);
      applyAccentTheme(nextTheme, nextCustom);
    } catch {}
  };

  useEffect(() => {
    fetchSettings();
    const token = localStorage.getItem("token");
    if (!token) return;
    const socket = io({ auth: { token } });
    socket.on("settings_updated", () => {
      fetchSettings();
    });
    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (panelName) {
      document.title = panelName;
    }
  }, [panelName]);

  useEffect(() => {
    applyAccentTheme(theme || "purple", customAccentColor);
  }, [theme, customAccentColor]);

  useEffect(() => {
    if (panelLogo) {
      let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = panelLogo;
    }
  }, [panelLogo]);

  return (
    <SettingsContext.Provider
      value={{
        panelName,
        setPanelName,
        panelLogo,
        setPanelLogo,
        panelBackgroundImage,
        setPanelBackgroundImage,
        panelBackgroundBlur,
        setPanelBackgroundBlur,
        enablePlayit,
        setEnablePlayit,
        enableTutorial,
        setEnableTutorial,
        enableRegistration,
        setEnableRegistration,
        theme,
        setTheme,
        customAccentColor,
        setCustomAccentColor,
        applyAccentTheme,
        defaultRuntime,
        fetchSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
