import React, { useCallback, useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, Choice, Field, SectionTitle, SuccessCard, num }
  from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { favoriteRepository, marketOrderRepository, marketRepository, productPhotoRepository, sellerOrderRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";
import { allowedOrderTransitions, cartTotal, filterFavorites, groupCartBySeller, toggleFavoriteId, MAX_PRODUCT_PHOTOS, type CartLine, type OrderStatus } from "@cowly/shared";
import { router } from "expo-router";

export const MARKET_CATEGORIES: [string, string][] = [
  ["feed", "الأعلاف"], ["milking_equipment", "معدات الحلب"],
  ["farm_equipment", "المعدات الزراعية"], ["cow_supplies", "مستلزمات الأبقار"],
  ["sensors", "أجهزة الاستشعار"], ["vet_services", "خدمات بيطرية"],
  ["agri_services", "خدمات زراعية"], ["dairy_products", "منتجات الألبان"],
  ["cattle", "أبقار وعجول"],
];
const catLabel = (c: string) => MARKET_CATEGORIES.find(([v]) => v === c)?.[1] ?? c;
const ORDER_STATUS: Record<string, string> = {
  pending: "بانتظار تأكيد البائع", confirmed: "مؤكد", shipped: "قيد الشحن",
  delivered: "تم التسليم", cancelled: "ملغى",
};
export default function Market() {
  const { theme } = useTheme();
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [myProducts, setMyProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [category, setCategory] = useState("");
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [pName, setPName] = useState(""); const [pCategory, setPCategory] = useState("feed");
  const [pPrice, setPPrice] = useState(""); const [pCurrency, setPCurrency] = useState("SYP");
  const [pStock, setPStock] = useState(""); const [pCountry, setPCountry] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favOnly, setFavOnly] = useState(false);
  const [pPhotos, setPPhotos] = useState<string[]>([]);
  const load = useCallback(async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      setProducts(await marketRepository.listProducts());
      setOrders(await marketOrderRepository.myOrders().catch(() => []));
      setMyProducts(await marketOrderRepository.myProducts().catch(() => []));
      setFavoriteIds(new Set(await favoriteRepository.myFavoriteIds().catch(() => [])));
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تحميل السوق");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const byCategory = category ? products.filter((p) => p.category === category) : products;
  const visible = favOnly ? filterFavorites(byCategory, favoriteIds) : byCategory;
  const toggleFavorite = async (productId: string) => {
    const next = toggleFavoriteId(favoriteIds, productId);
    setFavoriteIds(next); setError("");
    try { await favoriteRepository.setFavorite(productId, next.has(productId)); }
    catch (e) {
      setFavoriteIds(favoriteIds);
      setError(e instanceof Error ? e.message : "تعذّر تحديث المفضلة. سجّل الدخول أولاً.");
    }
  };
  const addToCart = (p: any) => {
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === p.id);
      if (existing) return prev.map((l) => l.productId === p.id
        ? { ...l, quantity: Math.min(l.quantity + 1, p.stock || l.quantity + 1) } : l);
      return [...prev, { productId: p.id, sellerId: p.seller_id, name: p.name,
        unitPrice: Number(p.price), currency: p.currency, quantity: 1 }];
    });
  };
  const changeQty = (productId: string, delta: number) =>
    setCart((prev) => prev.map((l) => l.productId === productId
      ? { ...l, quantity: l.quantity + delta } : l).filter((l) => l.quantity > 0));
  return (
    <Screen title="سوق COWLY" subtitle="منتجات وخدمات منشورة بعد مراجعة إدارة المنصة">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      <SuccessCard message={ok} />
      <Choice label="الفئة" value={category} onChange={setCategory}
        options={[["", "الكل"], ...MARKET_CATEGORIES]} />
      <Choice label="العرض" value={favOnly ? "fav" : "all"}
        onChange={(v) => setFavOnly(v === "fav")}
        options={[["all", "كل المنتجات"], ["fav", "المفضلة فقط"]]} />
      {!loading && visible.length === 0 ? (
        <EmptyState title={favOnly ? "لا منتجات مفضلة بعد" : "لا توجد منتجات منشورة بعد"}
          body={favOnly ? "اضغط «أضف إلى المفضلة» على أي منتج ليظهر هنا."
            : "ستظهر هنا المنتجات التي ينشرها البائعون وتراجعها إدارة المنصة."} />
      ) : null}
      {visible.map((p) => (
        <GlassCard key={p.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{p.name}</Text>
          <BodyText>{`${catLabel(p.category)} · ${p.price} ${p.currency}${
            p.country ? ` · ${p.country}` : ""} · المتوفر: ${p.stock}`}</BodyText>
          {p.description ? <BodyText>{p.description}</BodyText> : null}
          {(p.image_paths ?? []).length > 0 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {(p.image_paths as string[]).map((path) => {
                const url = productPhotoRepository.publicUrl(path);
                return url ? <Image key={path} source={{ uri: url }}
                  style={{ width: 96, height: 96, borderRadius: 12 }} /> : null;
              })}
            </View>) : null}
          <PrimaryButton
            label={favoriteIds.has(p.id) ? "إزالة من المفضلة" : "أضف إلى المفضلة"}
            onPress={() => toggleFavorite(p.id)} />
          <PrimaryButton label={p.stock > 0 ? "أضف إلى السلة" : "غير متوفر"}
            disabled={p.stock <= 0} onPress={() => addToCart(p)} />
        </GlassCard>
      ))}

      <SectionTitle>سلة الطلب</SectionTitle>
      {cart.length === 0
        ? <EmptyState title="السلة فارغة" body="أضف منتجات من القائمة أعلاه ثم أرسل طلب الشراء." />
        : (<>
          {cart.map((l) => (
            <GlassCard key={l.productId}>
              <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{l.name}</Text>
              <BodyText>{`${l.quantity} × ${l.unitPrice} ${l.currency} = ${
                l.quantity * l.unitPrice} ${l.currency}`}</BodyText>
              <PrimaryButton label="+" onPress={() => changeQty(l.productId, 1)} />
              <PrimaryButton label="−" onPress={() => changeQty(l.productId, -1)} />
            </GlassCard>
          ))}
          <GlassCard>
            <BodyText>{cartTotal(cart).map((t) => `الإجمالي: ${t.total} ${t.currency}`).join("\n")}</BodyText>
          </GlassCard>
          <PrimaryButton label="إرسال طلب الشراء" onPress={async () => {
            setError(""); setOk("");
            try {
              const groups = groupCartBySeller(cart).map((lines) => ({
                sellerId: lines[0].sellerId, currency: lines[0].currency,
                total: cartTotal(lines)[0].total,
                items: lines.map((l) => ({ productId: l.productId,
                  quantity: l.quantity, unitPrice: l.unitPrice })),
              }));
              const created = await marketOrderRepository.submitCart(groups);
              setCart([]);
              setOk(`أُرسل طلبك (${created.length} طلب) وبانتظار تأكيد البائع.`);
              load();
            } catch (e) {
              setError(e instanceof Error ? e.message : "تعذّر إرسال الطلب. سجّل الدخول أولاً.");
            }
          }} />
        </>)}

      <PrimaryButton label="طلبات البيع الواردة إليّ"
        onPress={() => router.push("/services/seller-orders" as never)} />
      <SectionTitle>طلباتي</SectionTitle>
      {orders.length === 0
        ? <EmptyState title="لا طلبات بعد" body="ستظهر هنا طلبات الشراء التي ترسلها وحالتها." /> : null}
      {orders.map((o) => (
        <GlassCard key={o.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {o.total} {o.currency} · {ORDER_STATUS[o.status] ?? o.status}</Text>
          <BodyText>{`${String(o.created_at).slice(0, 10)}\n${(o.market_order_items ?? [])
            .map((i: any) => `• ${i.market_products?.name ?? "منتج"} × ${i.quantity}`)
            .join("\n")}`}</BodyText>
          {allowedOrderTransitions(o.status as OrderStatus, "buyer").includes("cancelled") ? (
            <PrimaryButton label="إلغاء الطلب" onPress={async () => {
              setError(""); setOk("");
              try {
await sellerOrderRepository.transition(o.id, "cancelled");
                setOk("أُلغي الطلب وأُعلم البائع."); load();
              } catch (e) {
                setError(e instanceof Error ? e.message : "تعذّر إلغاء الطلب");
              }
            }} />
          ) : null}
        </GlassCard>
      ))}

      <SectionTitle>بيع منتج</SectionTitle>
      <BodyText>يُرسل منتجك لمراجعة إدارة المنصة قبل نشره في السوق.</BodyText>
      <GlassCard>
        <Field label="اسم المنتج *" value={pName} onChangeText={setPName} />
        <Choice label="الفئة" value={pCategory} onChange={setPCategory}
          options={MARKET_CATEGORIES} />
        <Field label="السعر *" value={pPrice} onChangeText={setPPrice} keyboardType="decimal-pad" />
        <Field label="العملة" value={pCurrency} onChangeText={setPCurrency} />
        <Field label="الكمية المتوفرة" value={pStock} onChangeText={setPStock}
          keyboardType="numeric" />
        <Field label="الدولة" value={pCountry} onChangeText={setPCountry} />
        <Field label="الوصف" value={pDesc} onChangeText={setPDesc} multiline />
        <BodyText>{`صور المنتج (${pPhotos.length}/${MAX_PRODUCT_PHOTOS})`}</BodyText>
        {pPhotos.length > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {pPhotos.map((uri, i) => (
              <View key={`${uri}-${i}`}>
                <Image source={{ uri }} style={{ width: 80, height: 80, borderRadius: 12 }} />
                <PrimaryButton label="حذف" onPress={() =>
                  setPPhotos(pPhotos.filter((_, j) => j !== i))} />
              </View>))}
          </View>) : null}
        <PrimaryButton label="إضافة صور من المعرض" disabled={pPhotos.length >= MAX_PRODUCT_PHOTOS}
          onPress={async () => {
            setError("");
            const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!perm.granted) { setError("يلزم إذن الوصول إلى الصور."); return; }
            const r = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["images"], allowsMultipleSelection: true,
              selectionLimit: MAX_PRODUCT_PHOTOS - pPhotos.length, quality: 0.8,
            });
            if (!r.canceled) {
              setPPhotos([...pPhotos, ...r.assets.map((a) => a.uri)]
                .slice(0, MAX_PRODUCT_PHOTOS));
            }
          }} />
      </GlassCard>
      <PrimaryButton label="إرسال المنتج للمراجعة" onPress={async () => {
        setError(""); setOk("");
        const price = num(pPrice); const stock = pStock ? Math.trunc(num(pStock)) : 0;
        if (!pName.trim() || !Number.isFinite(price) || price < 0
          || !Number.isFinite(stock) || stock < 0) {
          setError("أدخل اسم المنتج وسعراً وكمية صحيحة."); return;
        }
        try {
          const imagePaths = await productPhotoRepository.uploadPhotos(pPhotos);
          await marketOrderRepository.addProduct({
            name: pName.trim(), category: pCategory, price,
            currency: pCurrency.trim() || "SYP", stock,
            country: pCountry.trim() || null, description: pDesc.trim() || null,
            image_paths: imagePaths,
          });
          setOk("أُرسل منتجك لمراجعة الإدارة قبل النشر.");
          setPName(""); setPPrice(""); setPPhotos([]); load();
        } catch (e) {
          setError(e instanceof Error ? e.message : "تعذّر إرسال المنتج. سجّل الدخول أولاً.");
        }
      }} />
      {myProducts.length > 0 ? <SectionTitle>منتجاتي</SectionTitle> : null}
      {myProducts.map((p) => (
        <GlassCard key={p.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{p.name}</Text>
          <BodyText>{`${p.price} ${p.currency} · الحالة: ${
            p.status === "published" ? "منشور" : p.status === "pending_review"
              ? "بانتظار المراجعة" : p.status}`}</BodyText>
        </GlassCard>
      ))}
    </Screen>
  );
}
