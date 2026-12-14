import React, { createContext, useContext, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
export const palette = {
  deepForest: "#123D2D", emerald: "#1D7652", softSage: "#A7C4AF",
  ivory: "#F7F8F3", whiteGlass: "rgba(255,255,255,0.65)",
  darkBackground: "#101C17", gold: "#C6AA72",
};
export interface Theme {
  dark: boolean; background: string; surface: string; glass: string;
  text: string; muted: string; primary: string; accent: string; border: string;
  danger: string; radius: number;
}
const light: Theme = {
  dark: false, background: palette.ivory, surface: "#FFFFFF",
  glass: palette.whiteGlass, text: "#14231B", muted: "#5A6B60",
  primary: palette.emerald, accent: palette.gold,
  border: "rgba(18,61,45,0.14)", danger: "#B3261E", radius: 20,
};
const dark: Theme = {
  dark: true, background: palette.darkBackground, surface: "#182820",
  glass: "rgba(255,255,255,0.08)", text: "#F2F5EF", muted: "#A7C4AF",
  primary: "#2E9E6B", accent: palette.gold,
  border: "rgba(167,196,175,0.22)", danger: "#F2B8B5", radius: 20,
};
const Ctx = createContext<{ theme: Theme; toggle: () => void }>(
  { theme: light, toggle: () => {} });
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [override, setOverride] = useState<boolean | null>(null);
  const isDark = override ?? scheme === "dark";
  const value = useMemo(() => ({
    theme: isDark ? dark : light,
    toggle: () => setOverride(!isDark),
  }), [isDark]);
  return React.createElement(Ctx.Provider, { value }, children);
}
export const useTheme = () => useContext(Ctx);
export const fonts = {
  arabic: "IBMPlexSansArabic_400Regular",
  arabicBold: "IBMPlexSansArabic_700Bold",
  latin: "Inter_400Regular",
};
