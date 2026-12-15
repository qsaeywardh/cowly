import React, { useCallback, useEffect, useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, SectionTitle, SuccessCard } from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { sellerOrderRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";
import { allowedOrderTransitions, ORDER_STATUS_AR, type OrderStatus }
  from "@cowly/shared";

const ACTION_AR: Record<string, string> = {
  confirmed: "تأكيد الطلب", shipped: "تحديد كقيد الشحن",
  delivered: "تأكيد التسليم", cancelled: "إلغاء الطلب",
};
export default function SellerOrders() {
  const { theme } = useTheme();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const load = useCallback(async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    setLoading(true);
    try { setOrders(await sellerOrderRepository.incoming()); }
    catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر تحميل الطلبات. سجّل الدخول أولاً."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const pending = orders.filter((o) => o.status === "pending").length;
  return (
    <Screen title="طلبات البيع الواردة"
      subtitle={pending ? `${pending} طلب بانتظار تأكيدك` : "أكّد الطلبات واشحنها وسلّمها"}>
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />
      {!loading && orders.length === 0 ? (
        <EmptyState title="لا طلبات واردة بعد"
          body="عندما يطلب مشترٍ منتجاتك المنشورة ستظهر طلباته هنا لتأكيدها وشحنها." />
      ) : null}
      <SectionTitle>الطلبات</SectionTitle>
      {orders.map((o) => (
        <GlassCard key={o.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {o.total} {o.currency} · {ORDER_STATUS_AR[o.status as OrderStatus] ?? o.status}
          </Text>
          <BodyText>{`${String(o.created_at).slice(0, 10)}\n${(o.market_order_items ?? [])
            .map((i: any) => `• ${i.market_products?.name ?? "منتج"} × ${i.quantity} بسعر ${i.unit_price}`)
            .join("\n")}`}</BodyText>
          {allowedOrderTransitions(o.status as OrderStatus, "seller").map((next) => (
            <PrimaryButton key={next} label={ACTION_AR[next]} onPress={async () => {
              setMsg(""); setOk("");
              try {
                await sellerOrderRepository.transition(o.id, next);
                setOk(`أصبحت حالة الطلب: ${ORDER_STATUS_AR[next]}، وأُعلم المشتري.`);
                load();
              } catch (e) {
                setMsg(e instanceof Error ? e.message : "تعذّر تحديث حالة الطلب");
              }
            }} />
          ))}
        </GlassCard>
      ))}
    </Screen>
  );
}
