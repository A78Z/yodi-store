import { unstable_cache } from "next/cache";
import { getVisibleUnivers, toMenuCategories } from "@/lib/catalog";
import { databaseName } from "@/lib/db-name";
import type { Category } from "@/lib/types/types";

// Rayons rendus par le serveur (pas de clignotement), relus au plus une fois par minute.
const load = unstable_cache(
  async () => toMenuCategories(await getVisibleUnivers()),
  ["menu-categories", databaseName() ?? "production"],
  { revalidate: 60 },
);

export async function getMenuCategories(): Promise<Category[]> {
  try { return await load(); } catch { return []; } // le menu réessaie alors côté navigateur
}
