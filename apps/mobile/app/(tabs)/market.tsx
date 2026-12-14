import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { marketRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";
export const MARKET_CATEGORIES = ["الأعلاف", "معدات الحلب", "المعدات الزراعية",
  "مستلزمات الأبقار", "أجهزة الاستشعار", "خدمات بيطرية", "خدمات زراعية",
  "منتجات الألبان", "أبقار وعجول"];
export default function Market() {
  const { theme } = useTheme();
  const [products, setProducts] = useState<any[]>([]);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(isSupabaseConfigured);
  useEffect(() => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    marketRepository.listProducts().then(setProducts)
      .catch((e) => setError(e instanceof Error ? e.message : "تعذّر تحميل السوق"))
      .finally(() => setLoading(false));
  }, []);
  return (
    <Screen title="سوق COWLY" subtitle={MARKET_CATEGORIES.join(" · ")}>
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && products.length === 0 ? (
        <EmptyState title="لا توجد منتجات منشورة بعد"
          body="ستظهر هنا المنتجات التي ينشرها البائعون وتراجعها إدارة المنصة." />
      ) : null}
      {products.map((p) => (
        <GlassCard key={p.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{p.name}</Text>
          <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>
            {p.price} {p.currency} · {p.country ?? ""}</Text>
        </GlassCard>
      ))}
    </Screen>
  );
}
