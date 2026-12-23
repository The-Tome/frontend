import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import config from "../src/firebase";
export const auth = getAuth(initializeApp(config));
if (import.meta.env.DEV && import.meta.env.VITE_AUTH_EMULATOR === "true")
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
export async function api(path, body, method) {
  const response = await fetch("/api" + path, {
    method: method ?? (body ? "POST" : "GET"),
    headers: {
      Authorization: "Bearer " + (await auth.currentUser.getIdToken()),
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok)
    throw Error(
      response.status === 409
        ? "Conflict. Check the username, existing invitation, or board version."
        : `Request failed (${response.status})`,
    );
  return response.headers.get("content-type")?.includes("application/json")
    ? JSON.parse(text)
    : null;
}
