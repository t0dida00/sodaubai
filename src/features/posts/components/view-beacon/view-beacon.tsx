"use client";

import { useEffect } from "react";

/**
 * Counts one view of the post when its page is shown (for the admin's hot keywords). Once per post and browser tab
 * (sessionStorage), keepalive so it is not cut short by a navigation; never shown, never retried.
 */
export function ViewBeacon({ id }: { id: string }) {
  useEffect(() => {
    const key = `viewed:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage unavailable (private mode): count the view anyway
    }
    fetch(`/api/posts/${encodeURIComponent(id)}/view`, { method: "POST", keepalive: true }).catch(() => {});
  }, [id]);
  return null;
}
