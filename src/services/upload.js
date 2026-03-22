const UPLOAD_API = import.meta.env.VITE_UPLOAD_API || "";

export async function uploadFile(file) {
  if (!UPLOAD_API) {
    console.warn("VITE_UPLOAD_API not set; upload skipped");
    throw new Error("Upload Service not configured");
  }
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${UPLOAD_API.replace(/\/$/, "")}/api/upload/`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText || "Upload failed");
  }
  const data = await res.json();
  return data.url || null;
}

export function isUploadConfigured() {
  return !!UPLOAD_API;
}
