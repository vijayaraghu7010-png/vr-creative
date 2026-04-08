import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

const COVER_BUCKET = "book-covers";
const PDF_BUCKET = "book-pdfs";

export async function uploadBookAsset(
  bucket: typeof COVER_BUCKET | typeof PDF_BUCKET,
  path: string,
  file: File,
) {
  const supabase = createAdminClient();
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType: file.type || undefined,
    upsert: true,
  });

  if (error) {
    throw new Error(error.message);
  }

  return path;
}

export async function removeBookAsset(
  bucket: typeof COVER_BUCKET | typeof PDF_BUCKET,
  path?: string | null,
) {
  if (!path) {
    return;
  }

  const supabase = createAdminClient();
  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) {
    throw new Error(error.message);
  }
}

export function getPublicCoverUrl(path?: string | null) {
  if (!path) {
    return null;
  }

  const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey);
  const { data } = supabase.storage.from(COVER_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function getSignedPdfUrl(path: string, expiresIn = 60 * 60) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.storage
    .from(PDF_BUCKET)
    .createSignedUrl(path, expiresIn);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "Unable to create signed PDF URL.");
  }

  return data.signedUrl;
}
