import React, { useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, Choice, CowPicker, Field, SectionTitle, SuccessCard,
  cowLabel, num, todayIso } from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { cowRepository, feedRepository } from "../../src/lib/repositories";
import { deductStock, isLowStock, isValidDateString } from "@cowly/shared";

type Tab = "feed" | "consumption" | "inventory" | "suppliers";
export default function Feed() {
  const { theme } = useTheme();
  const { loading, error, farmId, data, reload } = useFarmData(async (id) => ({
    cows: await cowRepository.list(id),
    items: await feedRepository.items(id),
    suppliers: await feedRepository.suppliers(id),
    consumption: await feedRepository.consumption(id),
    inventory: await feedRepository.inventory(id),
  }));
  const cows = data?.cows ?? []; const items = data?.items ?? [];
  const [tab, setTab] = useState<Tab>("feed");
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const [name, setName] = useState(""); const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("kg"); const [threshold, setThreshold] = useState("");
  const [price, setPrice] = useState(""); const [supplierId, setSupplierId] = useState("");
  const [editId, setEditId] = useState("");
  const [consumeItem, setConsumeItem] = useState(""); const [consumeQty, setConsumeQty] = useState("");
  const [consumeDate, setConsumeDate] = useState(todayIso()); const [consumeCow, setConsumeCow] = useState("");
  const [invName, setInvName] = useState(""); const [invQty, setInvQty] = useState("");
  const [invUnit, setInvUnit] = useState(""); const [invThreshold, setInvThreshold] = useState("");
  const [invCategory, setInvCategory] = useState(""); const [invEditId, setInvEditId] = useState("");
  const [supName, setSupName] = useState(""); const [supPhone, setSupPhone] = useState("");
  const [supCountry, setSupCountry] = useState("");
  const fail = (e: unknown) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ");
  const lowCount = items.filter((i: any) => isLowStock({
    quantity: Number(i.quantity), lowStockThreshold: i.low_stock_threshold })).length;

  return (
    <Screen title="الأعلاف والمخزون" subtitle="أنواع الأعلاف والكميات والاستهلاك اليومي وتنبيهات الانخفاض">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !farmId ? <EmptyState title="لا توجد مزرعة بعد"
        body="أنشئ مزرعتك أولاً لإدارة الأعلاف والمخزون." /> : null}
      {lowCount > 0 ? <ErrorState message={`تنبيه: ${lowCount} صنف علف عند حد الانخفاض أو دونه.`} /> : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />
      <Choice label="القسم" value={tab} onChange={setTab} options={[
        ["feed", "الأعلاف"], ["consumption", "الاستهلاك"],
        ["inventory", "المخزون"], ["suppliers", "المورّدون"]]} />

      {tab === "feed" ? (<>
        <SectionTitle>{editId ? "تعديل صنف علف" : "صنف علف جديد"}</SectionTitle>
        <GlassCard>
          <Field label="الاسم *" value={name} onChangeText={setName} placeholder="مثال: علف مركز" />
          <Field label="الكمية المتوفرة *" value={qty} onChangeText={setQty} keyboardType="decimal-pad" />
          <Field label="الوحدة" value={unit} onChangeText={setUnit} placeholder="kg" />
          <Field label="حد تنبيه الانخفاض" value={threshold} onChangeText={setThreshold}
            keyboardType="decimal-pad" />
          <Field label="سعر الوحدة (اختياري)" value={price} onChangeText={setPrice}
            keyboardType="decimal-pad" />
          {(data?.suppliers ?? []).length > 0 ? (
            <Choice label="المورّد" value={supplierId} onChange={setSupplierId} options={[
              ["", "بدون مورّد"],
              ...(data!.suppliers.map((s: any): [string, string] => [s.id, s.name]))]} />
          ) : null}
        </GlassCard>
        <PrimaryButton label={editId ? "حفظ التعديل" : "إضافة الصنف"} onPress={async () => {
          setMsg(""); setOk("");
          if (!farmId) { setMsg("أنشئ مزرعة أولاً."); return; }
          const quantity = num(qty);
          if (!name.trim() || !Number.isFinite(quantity) || quantity < 0) {
            setMsg("أدخل الاسم وكمية صحيحة."); return;
          }
          const input = {
            farm_id: farmId, name: name.trim(), quantity, unit: unit.trim() || "kg",
            low_stock_threshold: threshold ? num(threshold) : null,
            unit_price: price ? num(price) : null,
            supplier_id: supplierId || null, purchased_on: todayIso(),
          };
          try {
            if (editId) await feedRepository.updateItem(editId, input);
            else await feedRepository.addItem(input);
            setOk("تم حفظ صنف العلف."); setName(""); setQty(""); setEditId(""); reload();
          } catch (e) { fail(e); }
        }} />
        <SectionTitle>الأصناف</SectionTitle>
        {items.length === 0
          ? <EmptyState title="لا يوجد مخزون أعلاف" body="أضف أول صنف علف وكميته." /> : null}
        {items.map((i: any) => {
          const low = isLowStock({ quantity: Number(i.quantity),
            lowStockThreshold: i.low_stock_threshold });
          return (
            <GlassCard key={i.id}>
              <Text style={{ color: low ? theme.danger : theme.text, fontFamily: fonts.arabicBold }}>
                {i.name}{low ? " — مخزون منخفض" : ""}</Text>
              <BodyText>{`المتوفر: ${i.quantity} ${i.unit}${
                i.low_stock_threshold != null ? ` · حد التنبيه: ${i.low_stock_threshold}` : ""}${
                i.unit_price != null ? ` · سعر الوحدة: ${i.unit_price}` : ""}`}</BodyText>
              <PrimaryButton label="تعديل" onPress={() => {
                setEditId(i.id); setName(i.name); setQty(String(i.quantity));
                setUnit(i.unit); setThreshold(i.low_stock_threshold ?? "");
                setPrice(i.unit_price ?? ""); setSupplierId(i.supplier_id ?? "");
              }} />
            </GlassCard>
          );
        })}
      </>) : null}

      {tab === "consumption" ? (<>
        <SectionTitle>تسجيل استهلاك يومي</SectionTitle>
        {items.length === 0
          ? <EmptyState title="لا أصناف أعلاف" body="أضف صنف علف أولاً ثم سجّل استهلاكه." />
          : (<>
            <GlassCard>
              <Choice label="صنف العلف" value={consumeItem || items[0].id} onChange={setConsumeItem}
                options={items.map((i: any): [string, string] =>
                  [i.id, `${i.name} (${i.quantity} ${i.unit})`])} />
              <Field label="الكمية المستهلكة *" value={consumeQty} onChangeText={setConsumeQty}
                keyboardType="decimal-pad" />
              <Field label="التاريخ (YYYY-MM-DD)" value={consumeDate} onChangeText={setConsumeDate} />
              <CowPicker cows={cows} value={consumeCow} onChange={setConsumeCow} allowNone />
            </GlassCard>
            <PrimaryButton label="تسجيل الاستهلاك وخصمه من المخزون" onPress={async () => {
              setMsg(""); setOk("");
              const item = items.find((i: any) => i.id === (consumeItem || items[0].id));
              const quantity = num(consumeQty);
              if (!farmId || !item || !isValidDateString(consumeDate)) {
                setMsg("تحقق من الصنف والتاريخ."); return;
              }
              try {
                const newStock = deductStock(Number(item.quantity), quantity);
                await feedRepository.recordConsumption(farmId, item.id, quantity,
                  consumeDate, consumeCow || null, newStock);
                setOk(`تم التسجيل. المتبقي من ${item.name}: ${newStock} ${item.unit}.`);
                setConsumeQty(""); reload();
              } catch (e) { fail(e); }
            }} />
          </>)}
        <SectionTitle>سجل الاستهلاك</SectionTitle>
        {(data?.consumption ?? []).map((c: any) => (
          <GlassCard key={c.id}>
            <BodyText>{`${c.consumed_on} · ${items.find((i: any) => i.id === c.feed_item_id)?.name ?? "علف"}: ${c.quantity}${
              c.cow_id ? ` · ${cowLabel(cows, c.cow_id)}` : ""}`}</BodyText>
          </GlassCard>
        ))}
      </>) : null}

      {tab === "inventory" ? (<>
        <SectionTitle>{invEditId ? "تعديل صنف مخزون" : "صنف مخزون جديد"}</SectionTitle>
        <GlassCard>
          <Field label="الاسم *" value={invName} onChangeText={setInvName} />
          <Field label="الفئة" value={invCategory} onChangeText={setInvCategory} />
          <Field label="الكمية *" value={invQty} onChangeText={setInvQty} keyboardType="decimal-pad" />
          <Field label="الوحدة" value={invUnit} onChangeText={setInvUnit} />
          <Field label="حد تنبيه الانخفاض" value={invThreshold} onChangeText={setInvThreshold}
            keyboardType="decimal-pad" />
        </GlassCard>
        <PrimaryButton label={invEditId ? "حفظ التعديل" : "إضافة الصنف"} onPress={async () => {
          setMsg(""); setOk("");
          const quantity = num(invQty);
          if (!farmId || !invName.trim() || !Number.isFinite(quantity) || quantity < 0) {
            setMsg("أدخل الاسم وكمية صحيحة."); return;
          }
          const input = { farm_id: farmId, name: invName.trim(),
            category: invCategory.trim() || null, quantity,
            unit: invUnit.trim() || null,
            low_stock_threshold: invThreshold ? num(invThreshold) : null };
          try {
            if (invEditId) await feedRepository.updateInventory(invEditId, input);
            else await feedRepository.addInventory(input);
            setOk("تم حفظ صنف المخزون."); setInvName(""); setInvQty(""); setInvEditId(""); reload();
          } catch (e) { fail(e); }
        }} />
        <SectionTitle>المخزون</SectionTitle>
        {(data?.inventory ?? []).length === 0
          ? <EmptyState title="لا أصناف مخزون" body="أضف معدات ومستلزمات مزرعتك هنا." /> : null}
        {(data?.inventory ?? []).map((i: any) => {
          const low = isLowStock({ quantity: Number(i.quantity),
            lowStockThreshold: i.low_stock_threshold });
          return (
            <GlassCard key={i.id}>
              <Text style={{ color: low ? theme.danger : theme.text, fontFamily: fonts.arabicBold }}>
                {i.name}{low ? " — مخزون منخفض" : ""}</Text>
              <BodyText>{`${i.category ?? ""} · المتوفر: ${i.quantity} ${i.unit ?? ""}`}</BodyText>
              <PrimaryButton label="تعديل" onPress={() => {
                setInvEditId(i.id); setInvName(i.name); setInvQty(String(i.quantity));
                setInvUnit(i.unit ?? ""); setInvCategory(i.category ?? "");
                setInvThreshold(i.low_stock_threshold ?? "");
              }} />
            </GlassCard>
          );
        })}
      </>) : null}

      {tab === "suppliers" ? (<>
        <SectionTitle>مورّد جديد</SectionTitle>
        <GlassCard>
          <Field label="الاسم *" value={supName} onChangeText={setSupName} />
          <Field label="الهاتف" value={supPhone} onChangeText={setSupPhone} />
          <Field label="الدولة" value={supCountry} onChangeText={setSupCountry} />
        </GlassCard>
        <PrimaryButton label="إضافة المورّد" onPress={async () => {
          setMsg(""); setOk("");
          if (!farmId || !supName.trim()) { setMsg("أدخل اسم المورّد."); return; }
          try {
            await feedRepository.addSupplier({ farm_id: farmId, name: supName.trim(),
              phone: supPhone.trim() || null, country: supCountry.trim() || null });
            setOk("تمت إضافة المورّد."); setSupName(""); reload();
          } catch (e) { fail(e); }
        }} />
        <SectionTitle>المورّدون</SectionTitle>
        {(data?.suppliers ?? []).length === 0
          ? <EmptyState title="لا مورّدين بعد" body="أضف مورّدي الأعلاف والمستلزمات." /> : null}
        {(data?.suppliers ?? []).map((s: any) => (
          <GlassCard key={s.id}>
            <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{s.name}</Text>
            <BodyText>{`${s.phone ?? ""} ${s.country ?? ""}`}</BodyText>
          </GlassCard>
        ))}
      </>) : null}
    </Screen>
  );
}
