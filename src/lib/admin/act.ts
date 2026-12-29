import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import type { Permission } from "@/lib/auth/permissions";
import { authorize, Forbidden } from "@/lib/auth/session";

export type ActionState = { ok?: boolean; message?: string; errors?: Record<string, string | undefined>; secret?: string; needsCode?: boolean };
/** Shown to staff as written. Anything else is logged and replaced with a generic message. */
export class Problem extends Error {}

type Staff = Awaited<ReturnType<typeof authorize>>;

/** Every admin mutation runs through here: permission first, then work, then a fresh page. */
export async function act(permission: Permission, work: (user: Staff) => Promise<ActionState | string | void>): Promise<ActionState> {
  try {
    const result = await work(await authorize(permission));
    revalidatePath("/", "layout");
    return typeof result === "string" ? { ok: true, message: result } : (result ?? { ok: true });
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Forbidden || error instanceof Problem) return { message: error.message };
    console.error("Admin action failed:", error);
    return { message: "Something went wrong and the change may not have been saved. Reload the page to check." };
  }
}
