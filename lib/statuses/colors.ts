import type { Database } from "@/lib/supabase/database.types";

export type PillColor = Database["public"]["Enums"]["pill_color"];

export const PILL_COLORS = [
  "stone", "fog", "blue", "mint", "peach", "green", "lavender", "sky", "gold", "rose", "danger",
] as const satisfies readonly PillColor[];
