export type UserRole =
  | "farmer" | "farm_owner" | "veterinarian" | "dairy_company"
  | "supplier" | "agri_manager" | "platform_admin";
export type PlanCode = "free" | "starter" | "pro" | "enterprise";
export type PaymentStatus = "pending" | "approved" | "rejected" | "cancelled";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "cancelled" | "expired";
export type CowStatus = "active" | "pregnant" | "dry" | "sick" | "sold" | "archived" | "deceased";
export type MilkSession = "morning" | "evening" | "other";
export interface Cow {
  id: string; farmId: string; tagNumber: string; name?: string | null;
  breed?: string | null; sex: "female" | "male"; birthDate?: string | null;
  weightKg?: number | null; rfid?: string | null; status: CowStatus;
  photoUrl?: string | null;
}
export interface MilkRecord {
  id?: string; farmId: string; cowId?: string | null;
  recordedOn: string; session: MilkSession; quantityLiters: number;
  fatPercent?: number | null; proteinPercent?: number | null;
  somaticCellCount?: number | null; clientMutationId?: string | null;
}
export interface PlanLimits {
  maxCows: number | null; maxFarms: number | null; maxMembers: number | null;
  /** null means unlimited. All limits are admin-editable in the database. */
  [key: string]: number | null;
}
