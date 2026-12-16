import { authClient } from "@/lib/auth-client";

const apiBase = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export async function api(path, { method = "GET", body, auth = false } = {}) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) {
    throw new Error("Use an API path beginning with a single slash.");
  }

  const headers = new Headers({ Accept: "application/json" });
  let payload;

  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  if (auth) {
    const { data, error } = await authClient.token();
    if (error || !data?.token) {
      throw new Error(error?.message || "Please sign in again.");
    }
    headers.set("Authorization", `Bearer ${data.token}`);
  }

  const response = await fetch(`${apiBase}/api${path}`, {
    method,
    headers,
    body: payload,
    cache: "no-store",
    redirect: "error",
  });

  if (response.ok && (response.status === 204 || response.status === 205 ||
      method.toUpperCase() === "HEAD")) {
    return null;
  }

  const raw = await response.text();
  let data;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      if (response.ok) throw new Error("The API returned an invalid JSON response.");
    }
  }

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status}).`);
  }

  return data ?? null;
}

export async function uploadImage(file) {
  const key = process.env.NEXT_PUBLIC_IMGBB_KEY;
  if (!key) throw new Error("Image uploads are unavailable. Enter a photo URL instead.");

  if (!(file instanceof File) || !file.type.startsWith("image/") || file.size === 0) {
    throw new Error("Choose an image file to upload.");
  }

  if (file.size > 32_000_000) {
    throw new Error("Choose an image under 32 MB.");
  }

  const url = new URL("https://api.imgbb.com/1/upload");
  url.searchParams.set("key", key);
  const form = new FormData();
  form.set("image", file);

  const response = await fetch(url, { method: "POST", body: form });
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success || !data?.data?.url) {
    throw new Error(data?.error?.message || "Image upload failed. Please try again.");
  }

  return data.data.url;
}
