import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { AdminSession, Editor } from "@/types/admin";
import { AdminApiError, adminApi } from "./admin-api";

/*
 * Editor session: the backend's session token is kept in an httpOnly cookie scoped to /admin, so browser scripts never
 * see it and public pages never send it. Pages call getEditor(); server actions call requireToken().
 */

export const SESSION_COOKIE = "sodaubai_admin";
export const LOGIN_PATH = "/admin/login";
export const HOME_PATH = "/admin";

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

export async function saveSession(session: AdminSession) {
  (await cookies()).set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    expires: new Date(session.expiresAt),
  });
}

/** Deletes the cookie; only allowed in server actions and route handlers. */
export async function clearSession() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
}

/** The session token, or a redirect to the login page if there is none. */
export async function requireToken() {
  const token = await getSessionToken();
  if (!token) redirect(LOGIN_PATH);
  return token;
}

/**
 * The logged-in editor and their token, or a redirect to the login page if the session is missing or expired.
 * Memoized per request, so the header and the page share one backend call.
 */
export const getEditor = cache(async (): Promise<{ editor: Editor; token: string }> => {
  const token = await requireToken();
  try {
    return { editor: await adminApi.me(token), token };
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 401) redirect(LOGIN_PATH);
    throw error;
  }
});
