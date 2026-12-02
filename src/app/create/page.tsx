import CreatorStudio from "@/components/studio/CreatorStudio";
import { dbStore } from "@/lib/db/store";
import type { OccasionId, PlanId } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CreatePage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; occasion?: string }>;
}) {
  const sp = await searchParams;
  const plans = dbStore.listPlans();
  const initialPlan = (["free", "basic", "premium", "business"].includes(sp.plan || "") ? sp.plan : "premium") as PlanId;
  const initialOccasion = (sp.occasion || "christmas_party") as OccasionId;

  return <CreatorStudio plans={plans} initialPlan={initialPlan} initialOccasion={initialOccasion} />;
}
