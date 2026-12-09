"use client";

import { useSyncExternalStore } from "react";

/** Sent when the hash is changed without navigating (setHash): `hashchange` does not fire then. */
const HASH_EVENT = "sodaubai:hash";

/** Puts #id in the URL without scrolling or a new history entry, and tells useHash. */
export function setHash(id: string) {
  if (window.location.hash === `#${id}`) return;
  window.history.replaceState(null, "", `#${id}`);
  window.dispatchEvent(new Event(HASH_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(HASH_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(HASH_EVENT, onChange);
  };
}

/** The URL's #fragment (e.g. "#posts"), followed as it changes; "" on the server and before hydration. */
export function useHash() {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
}
