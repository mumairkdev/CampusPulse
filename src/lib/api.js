"use client";

import { useCallback, useEffect, useState } from "react";

export function sessionChanged() {
  if (!("BroadcastChannel" in window)) return;
  const channel = new BroadcastChannel("campuspulse-session");
  channel.postMessage("changed");
  channel.close();
}

export async function api(path, { method = "GET", body, signal } = {}) {
  let response;
  try {
    response = await fetch("/api" + path, {
      method,
      credentials: "include",
      cache: "no-store",
      signal,
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("Cannot reach CampusPulse. Check your connection and try again.");
  }

  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (response.status === 401 && path !== "/login" && window.location.pathname !== "/login") {
    window.location.replace("/login");
  }
  if (!response.ok || !data) {
    const detail = data?.detail;
    const message = Array.isArray(detail)
      ? detail.map(({ loc, msg }) => loc.slice(1).join(" ") + " " + msg).join(". ")
      : detail;
    throw new Error(message || "CampusPulse is unavailable. Try again shortly.");
  }
  return data;
}

// Cancel previous requests when filters change, or a screen is hidden.
export function useApi(path, interval = 0) {
  const [result, setResult] = useState({});
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const update = useCallback((data) => {
    setResult({ path, data });
    refresh();
  }, [path, refresh]);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let timer;
    const load = async () => {
      try {
        const data = await api(path, { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ path, data });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ path, error: error.message });
      } finally {
        if (interval && !controller.signal.aborted) timer = setTimeout(load, interval);
      }
    };
    load();
    window.addEventListener("focus", refresh);
    window.addEventListener("complaints-changed", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("complaints-changed", refresh);
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, interval, revision]);

  return { ...(path && result.path === path ? result : {}), refresh, update };
}

export function readImage(file) {
  if (!file?.size) return null;
  if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 3 * 1024 * 1024) {
    throw new Error("Choose a PNG or JPEG up to 3 MB.");
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}
