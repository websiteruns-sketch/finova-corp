"use client";

import { getSupabase } from "./supabase/client";

// Downscale an image file to a JPEG Blob (keeps uploads small).
export function downscaleToBlob(file, max = 512) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process image"))), "image/jpeg", 0.85);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Upload using a one-shot signed URL minted by the server. Used by the guest
// chat, where the visitor has no session and the bucket refuses anonymous
// inserts. `mint(ext)` asks our API for { path, token, publicUrl }.
export async function uploadSigned(bucket, data, { contentType, ext = "bin" } = {}, mint) {
  const slot = await mint(ext);
  if (!slot?.token) throw new Error(slot?.error || "Could not start the upload");
  const supabase = getSupabase();
  const { error } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(slot.path, slot.token, data, { contentType });
  if (error) throw error;
  return slot.publicUrl;
}

// Upload a Blob/File to a public bucket and return its public URL.
export async function uploadPublic(bucket, data, { contentType, ext = "bin" } = {}) {
  const supabase = getSupabase();
  const name = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(name, data, {
    contentType,
    upsert: false,
  });
  if (error) throw error;
  const { data: pub } = supabase.storage.from(bucket).getPublicUrl(name);
  return pub.publicUrl;
}
