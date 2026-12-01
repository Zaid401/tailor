"use server";

import { revalidatePath } from "next/cache";

import { databaseError, fail, ok, SESSION_EXPIRED, validationFailed, type ActionResult } from "@/lib/action-result";
import { getAuthedClient } from "@/lib/auth";
import { settingsSchema, type SettingsFormValues } from "@/lib/validations/settings";

const BUCKET = "shop-assets";
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

function revalidateShopViews() {
  revalidatePath("/", "layout");
}

export async function updateSettings(values: SettingsFormValues): Promise<ActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const parsed = settingsSchema.safeParse(values);
  if (!parsed.success) return validationFailed(parsed.error);
  const v = parsed.data;

  const { error } = await auth.supabase.from("shop_settings").upsert(
    {
      user_id: auth.user.id,
      shop_name: v.shopName,
      owner_name: v.ownerName,
      phone: v.phone,
      address: v.address,
      default_measurement_unit: v.defaultUnit,
    },
    { onConflict: "user_id" },
  );
  if (error) return databaseError(error, "Could not save settings.");

  revalidateShopViews();
  return ok(undefined, "Settings saved");
}

/** Path of a logo inside the bucket, from its public URL (only our own folder). */
function storagePathFromUrl(url: string | null, userId: string): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx < 0) return null;
  const path = decodeURIComponent(url.slice(idx + marker.length).split("?")[0]);
  return path.startsWith(`${userId}/`) ? path : null;
}

export async function uploadLogo(formData: FormData): Promise<ActionResult<{ url: string }>> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return fail("Choose an image to upload.");
  const ext = LOGO_TYPES[file.type];
  if (!ext) return fail("Logo must be a PNG, JPG or WebP image.");
  if (file.size > MAX_LOGO_BYTES) return fail("Logo must be 2 MB or smaller.");

  const { data: current } = await auth.supabase.from("shop_settings").select("logo_url").maybeSingle();

  const path = `${auth.user.id}/logo-${Date.now()}.${ext}`;
  const { error: uploadError } = await auth.supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (uploadError) return fail("Could not upload the logo. Please try again.");

  const { data: pub } = auth.supabase.storage.from(BUCKET).getPublicUrl(path);

  const { error } = await auth.supabase
    .from("shop_settings")
    .update({ logo_url: pub.publicUrl })
    .eq("user_id", auth.user.id);
  if (error) {
    await auth.supabase.storage.from(BUCKET).remove([path]);
    return databaseError(error, "Could not save the logo.");
  }

  const oldPath = storagePathFromUrl(current?.logo_url ?? null, auth.user.id);
  if (oldPath) await auth.supabase.storage.from(BUCKET).remove([oldPath]);

  revalidateShopViews();
  return ok({ url: pub.publicUrl }, "Logo updated");
}

export async function removeLogo(): Promise<ActionResult> {
  const auth = await getAuthedClient();
  if (!auth) return SESSION_EXPIRED;

  const { data: current } = await auth.supabase.from("shop_settings").select("logo_url").maybeSingle();
  const { error } = await auth.supabase.from("shop_settings").update({ logo_url: null }).eq("user_id", auth.user.id);
  if (error) return databaseError(error, "Could not remove the logo.");

  const oldPath = storagePathFromUrl(current?.logo_url ?? null, auth.user.id);
  if (oldPath) await auth.supabase.storage.from(BUCKET).remove([oldPath]);

  revalidateShopViews();
  return ok(undefined, "Logo removed");
}
