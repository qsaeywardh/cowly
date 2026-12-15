import React from "react";
import { Text, View } from "react-native";
import Svg, { Rect, Text as SvgText } from "react-native-svg";
import { useTheme, fonts } from "../theme";
import { BodyText } from "./forms";
import { GlassCard } from "./ui";

/** Lightweight bar chart over real aggregated data (react-native-svg).
 * Empty/all-zero series render an honest empty state, never fake bars. */
export function BarChart({ title, points, unit }: {
  title: string;
  points: { label: string; value: number; value2?: number }[];
  unit?: string;
}) {
  const { theme } = useTheme();
  const max = Math.max(0, ...points.flatMap((p) => [p.value, p.value2 ?? 0]));
  if (!points.length || max <= 0) {
    return (
      <GlassCard>
        <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{title}</Text>
        <BodyText>لا توجد بيانات مسجلة بعد لعرض الرسم.</BodyText>
      </GlassCard>
    );
  }
  const W = 320, H = 150, base = 122, top = 18;
  const slot = W / points.length;
  const barW = Math.max(3, Math.min(18, slot * (points.some((p) => p.value2 != null) ? 0.32 : 0.55)));
  const height = (v: number) => Math.max(1, (v / max) * (base - top));
  const labelEvery = points.length > 14 ? 5 : points.length > 7 ? 2 : 1;
  return (
    <GlassCard>
      <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{title}</Text>
      <BodyText>{`الأعلى: ${max}${unit ? ` ${unit}` : ""}`}</BodyText>
      <View style={{ alignItems: "center" }}>
        <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          {points.map((p, i) => {
            const cx = i * slot + slot / 2;
            const dual = p.value2 != null;
            return (
              <React.Fragment key={`${p.label}-${i}`}>
                <Rect x={dual ? cx - barW - 1 : cx - barW / 2}
                  y={base - height(p.value)} width={barW} height={height(p.value)}
                  rx={3} fill={theme.primary} />
                {dual ? (
                  <Rect x={cx + 1} y={base - height(p.value2!)} width={barW}
                    height={height(p.value2!)} rx={3} fill={theme.accent} />
                ) : null}
                {i % labelEvery === 0 ? (
                  <SvgText x={cx} y={base + 16} fontSize={9} fill={theme.muted}
                    textAnchor="middle">{p.label}</SvgText>
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>
      </View>
      {points.some((p) => p.value2 != null) ? (
        <BodyText>الأخضر: الإيرادات · الذهبي: المصروفات</BodyText>
      ) : null}
    </GlassCard>
  );
}
