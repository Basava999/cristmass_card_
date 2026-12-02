import PricingAdminClient from "@/components/admin/PricingAdminClient";
import { dbStore } from "@/lib/db/store";
import { BULK_PACKS } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default function AdminPricingPage() {
  const plans = dbStore.listPlans();
  const coupons = dbStore.listCoupons();
  return <PricingAdminClient initialPlans={plans} initialCoupons={coupons} bulkPacks={BULK_PACKS} />;
}
