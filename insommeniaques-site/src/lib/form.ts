import { revalidatePath } from "next/cache";
import type { Result } from "@/app/(admin)/admin/ActionForm";

export const text = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
export const files = (f: FormData, k: string) => f.getAll(k).filter((v): v is File => v instanceof File && v.size > 0);
export const done = (ok: string): Result => { revalidatePath("/", "layout"); return { ok }; };
export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
