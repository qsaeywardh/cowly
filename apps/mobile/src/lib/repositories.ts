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
