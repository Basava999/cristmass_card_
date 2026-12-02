import { cookies } from "next/headers";
import DashboardClient from "@/components/dashboard/DashboardClient";
import { dbStore } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const uid = cookieStore.get("santalive_uid")?.value;
  const user =
    (uid && dbStore.getUserById(uid)) ||
    dbStore.getUserById("user-demo-creator") ||
    dbStore.getOrCreateUser("creator@santalive.app", "Demo Creator");

  const rawCards = dbStore.listCardsByOwner(user.id);
  const cards = rawCards.map((c) => ({ ...c, passwordHash: null }));

  return <DashboardClient initialUser={user} initialCards={cards} />;
}
