import { requireSupabase } from "./supabase";
/** Thin repository layer over Supabase. RLS decides what each user can see. */
export const authRepository = {
  async signIn(email: string, password: string) {
    const { data, error } = await requireSupabase().auth.signInWithPassword({ email, password });
    if (error) throw error; return data;
  },
  async signUp(email: string, password: string, fullName: string, role: string) {
    const { data, error } = await requireSupabase().auth.signUp({
      email, password, options: { data: { full_name: fullName, role } },
    });
    if (error) throw error; return data;
  },
  async resetPassword(email: string) {
    const { error } = await requireSupabase().auth.resetPasswordForEmail(email);
    if (error) throw error;
  },
  async signOut() {
    const { error } = await requireSupabase().auth.signOut();
    if (error) throw error;
  },
  async currentProfile() {
    const db = requireSupabase();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return null;
    const { data, error } = await db.from("profiles").select("*").eq("id", user.id).single();
    if (error) throw error; return data;
  },
};
export const farmRepository = {
  async myFarms() {
    const { data, error } = await requireSupabase()
      .from("farms").select("*").order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  },
  async createFarm(name: string, country?: string, city?: string) {
    const db = requireSupabase();
    const { data: { user } } = await db.auth.getUser();
    if (!user) throw new Error("Sign in required.");
    const { data, error } = await db.from("farms")
      .insert({ name, country, city, owner_id: user.id }).select().single();
    if (error) throw error;
    const { error: mErr } = await db.from("farm_members")
      .insert({ farm_id: data.id, user_id: user.id, role: "owner" });
    if (mErr) throw mErr;
    return data;
  },
};
export const cowRepository = {
  async list(farmId: string, search = "") {
    let q = requireSupabase().from("cows").select("*")
      .eq("farm_id", farmId).neq("status", "archived").order("tag_number");
    if (search) q = q.or(`tag_number.ilike.%${search}%,name.ilike.%${search}%`);
    const { data, error } = await q;
    if (error) throw error; return data ?? [];
  },
  async get(id: string) {
    const { data, error } = await requireSupabase().from("cows").select("*").eq("id", id).single();
    if (error) throw error; return data;
  },
  async create(input: Record<string, unknown>) {
    const { data, error } = await requireSupabase().from("cows").insert(input).select().single();
    if (error) throw error; return data;
  },
  async archive(id: string) {
    const { error } = await requireSupabase().from("cows")
      .update({ status: "archived" }).eq("id", id);
    if (error) throw error;
  },
};
export const milkRepository = {
  async today(farmId: string) {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await requireSupabase().from("milk_records")
      .select("*").eq("farm_id", farmId).eq("recorded_on", today);
    if (error) throw error; return data ?? [];
  },
  async create(input: Record<string, unknown>) {
    const { data, error } = await requireSupabase().from("milk_records")
      .upsert(input, { onConflict: "farm_id,client_mutation_id" }).select().single();
    if (error) throw error; return data;
  },
};
export const marketRepository = {
  async listProducts(category?: string) {
    let q = requireSupabase().from("market_products").select("*")
      .eq("status", "published").order("created_at", { ascending: false });
    if (category) q = q.eq("category", category);
    const { data, error } = await q;
    if (error) throw error; return data ?? [];
  },
};
export const billingRepository = {
  async plans() {
    const { data, error } = await requireSupabase().from("plans")
      .select("*").eq("is_active", true).order("sort_order");
    if (error) throw error; return data ?? [];
  },
  async shamCashSettings() {
    const { data, error } = await requireSupabase().from("sham_cash_settings")
      .select("*").eq("is_active", true).maybeSingle();
    if (error) throw error; return data;
  },
  /** Creates a PENDING manual payment request. Activation happens only after
   *  a platform admin verifies the transfer outside the app and approves it. */
  async submitShamCashPayment(input: {
    planId: string; farmId?: string; amount: number; currency: string;
    senderName: string; transactionRef: string; proofPath: string;
  }) {
    const db = requireSupabase();
    const { data: { user } } = await db.auth.getUser();
    if (!user) throw new Error("Sign in required.");
    const { data, error } = await db.from("payment_requests").insert({
      plan_id: input.planId, farm_id: input.farmId ?? null, user_id: user.id,
      amount: input.amount, currency: input.currency, sender_name: input.senderName,
      transaction_ref: input.transactionRef, proof_path: input.proofPath,
      status: "pending", method: "sham_cash_manual",
    }).select().single();
    if (error) throw error; return data;
  },
  async myPayments() {
    const { data, error } = await requireSupabase().from("payment_requests")
      .select("*, plans(name_ar, code)").order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  },
};
export const founderRepository = {
  async get() {
    const { data, error } = await requireSupabase().from("founder_profile")
      .select("*").eq("is_published", true).maybeSingle();
    if (error) throw error; return data;
  },
};

// ---------- Phase 2: health, breeding, feed, finance, market, notifications ----------
async function currentUserId(): Promise<string> {
  const { data: { user } } = await requireSupabase().auth.getUser();
  if (!user) throw new Error("سجّل الدخول أولاً.");
  return user.id;
}
async function listByFarm(table: string, farmId: string, orderCol: string, ascending = false) {
  const { data, error } = await requireSupabase().from(table).select("*")
    .eq("farm_id", farmId).order(orderCol, { ascending }).limit(200);
  if (error) throw error; return data ?? [];
}
async function insertRow(table: string, input: Record<string, unknown>) {
  const { data, error } = await requireSupabase().from(table).insert(input).select().single();
  if (error) throw error; return data;
}
async function updateRow(table: string, id: string, input: Record<string, unknown>) {
  const { data, error } = await requireSupabase().from(table)
    .update(input).eq("id", id).select().single();
  if (error) throw error; return data;
}

export const healthRepository = {
  records: (farmId: string) => listByFarm("health_records", farmId, "recorded_on"),
  vaccinations: (farmId: string) => listByFarm("vaccinations", farmId, "next_due_on", true),
  treatments: (farmId: string) => listByFarm("treatments", farmId, "created_at"),
  visits: (farmId: string) => listByFarm("vet_visits", farmId, "scheduled_at", true),
  async approvedVets(farmId: string) {
    const { data, error } = await requireSupabase().from("vet_farm_links")
      .select("veterinarian_id, profiles(full_name)").eq("farm_id", farmId).eq("status", "approved");
    if (error) throw error; return data ?? [];
  },
  addVaccination: (input: Record<string, unknown>) => insertRow("vaccinations", input),
  addTreatment: (input: Record<string, unknown>) => insertRow("treatments", input),
  addVisit: (input: Record<string, unknown>) => insertRow("vet_visits", input),
  async completeVisit(id: string, report?: string) {
    return updateRow("vet_visits", id, { status: "completed", report: report || null });
  },
};

export const breedingRepository = {
  list: (farmId: string) => listByFarm("breeding_events", farmId, "event_date"),
  add: (input: Record<string, unknown>) => insertRow("breeding_events", input),
  async setCowStatus(cowId: string, status: string) {
    const { error } = await requireSupabase().from("cows").update({ status }).eq("id", cowId);
    if (error) throw error;
  },
};

export const feedRepository = {
  items: (farmId: string) => listByFarm("feed_items", farmId, "name", true),
  suppliers: (farmId: string) => listByFarm("suppliers", farmId, "name", true),
  consumption: (farmId: string) => listByFarm("feed_consumption", farmId, "consumed_on"),
  inventory: (farmId: string) => listByFarm("inventory_items", farmId, "name", true),
  addItem: (input: Record<string, unknown>) => insertRow("feed_items", input),
  updateItem: (id: string, input: Record<string, unknown>) => updateRow("feed_items", id, input),
  addSupplier: (input: Record<string, unknown>) => insertRow("suppliers", input),
  addInventory: (input: Record<string, unknown>) => insertRow("inventory_items", input),
  updateInventory: (id: string, input: Record<string, unknown>) =>
    updateRow("inventory_items", id, input),
  /** Records consumption then deducts stock (validated by shared deductStock).
   *  Two writes, not one transaction — an atomic RPC is Phase 3 hardening. */
  async recordConsumption(farmId: string, feedItemId: string, quantity: number,
    consumedOn: string, cowId: string | null, newStock: number) {
    const row = await insertRow("feed_consumption", {
      farm_id: farmId, feed_item_id: feedItemId, cow_id: cowId,
      quantity, consumed_on: consumedOn,
    });
    await updateRow("feed_items", feedItemId, { quantity: newStock });
    return row;
  },
};

export const financeRepository = {
  list: (farmId: string) => listByFarm("finance_transactions", farmId, "occurred_on"),
  invoices: (farmId: string) => listByFarm("invoices", farmId, "created_at"),
  async add(input: Record<string, unknown>) {
    return insertRow("finance_transactions", { ...input, created_by: await currentUserId() });
  },
  async addInvoice(input: Record<string, unknown>) {
    return insertRow("invoices", { ...input, issuer_id: await currentUserId() });
  },
  async setInvoiceStatus(id: string, status: string) {
    return updateRow("invoices", id, { status });
  },
};

export const milkBulkRepository = {
  async recent(farmId: string, fromDate: string) {
    const { data, error } = await requireSupabase().from("milk_records").select("*")
      .eq("farm_id", farmId).gte("recorded_on", fromDate).order("recorded_on");
    if (error) throw error; return data ?? [];
  },
};

export const cowPhotoRepository = {
  /** Uploads to the private cow-images bucket under the uploader's folder
   *  (the bucket RLS policy requires that prefix), then stores the path on
   *  the cow and as an attachment row. */
  async upload(cowId: string, farmId: string, localUri: string) {
    const db = requireSupabase();
    const userId = await currentUserId();
    const ext = (localUri.split(".").pop() ?? "jpg").split("?")[0].toLowerCase();
    const path = `${userId}/${cowId}-${Date.now()}.${ext}`;
    const response = await fetch(localUri);
    const body = await response.arrayBuffer();
    const { error } = await db.storage.from("cow-images")
      .upload(path, body, { contentType: `image/${ext === "jpg" ? "jpeg" : ext}` });
    if (error) throw error;
    const { error: cowErr } = await db.from("cows").update({ photo_url: path }).eq("id", cowId);
    if (cowErr) throw cowErr;
    await db.from("cow_attachments").insert({
      cow_id: cowId, farm_id: farmId, storage_path: path, kind: "photo", created_by: userId,
    });
    return path;
  },
  async signedUrl(path: string): Promise<string | null> {
    if (/^https?:\/\//.test(path)) return path;
    const { data, error } = await requireSupabase().storage
      .from("cow-images").createSignedUrl(path, 3600);
    if (error) return null;
    return data?.signedUrl ?? null;
  },
};

export const marketOrderRepository = {
  /** Creates one order per seller group with its items. Prices come from the
   *  published product rows the buyer saw; the seller confirms afterwards. */
  async submitCart(groups: { sellerId: string; currency: string; total: number;
    items: { productId: string; quantity: number; unitPrice: number }[] }[]) {
    const buyerId = await currentUserId();
    const created: any[] = [];
    for (const g of groups) {
      const order = await insertRow("market_orders", {
        buyer_id: buyerId, seller_id: g.sellerId, status: "pending",
        total: g.total, currency: g.currency,
      });
      const { error } = await requireSupabase().from("market_order_items").insert(
        g.items.map((i) => ({ order_id: order.id, product_id: i.productId,
          quantity: i.quantity, unit_price: i.unitPrice })));
      if (error) throw error;
      created.push(order);
    }
    return created;
  },
  async myOrders() {
    const userId = await currentUserId();
    const { data, error } = await requireSupabase().from("market_orders")
      .select("*, market_order_items(quantity, unit_price, market_products(name))")
      .eq("buyer_id", userId).order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  },
  async addProduct(input: Record<string, unknown>) {
    // Seller products enter review; only admin publishes (RLS enforces this).
    return insertRow("market_products", {
      ...input, seller_id: await currentUserId(), status: "pending_review",
    });
  },
  async myProducts() {
    const userId = await currentUserId();
    const { data, error } = await requireSupabase().from("market_products")
      .select("*").eq("seller_id", userId).order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  },
};

export const notificationRepository = {
  async list() {
    const userId = await currentUserId();
    const { data, error } = await requireSupabase().from("notifications")
      .select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
    if (error) throw error; return data ?? [];
  },
  async markRead(id: string) {
    const { error } = await requireSupabase().from("notifications")
      .update({ read_at: new Date().toISOString() }).eq("id", id);
    if (error) throw error;
  },
  async preferences() {
    const userId = await currentUserId();
    const { data, error } = await requireSupabase().from("notification_preferences")
      .select("*").eq("user_id", userId).maybeSingle();
    if (error) throw error; return data;
  },
  async savePreferences(pushEnabled: boolean, kinds: Record<string, boolean>) {
    const userId = await currentUserId();
    const { data, error } = await requireSupabase().from("notification_preferences")
      .upsert({ user_id: userId, push_enabled: pushEnabled, kinds,
        updated_at: new Date().toISOString() }, { onConflict: "user_id" })
      .select().single();
    if (error) throw error; return data;
  },
};
