import { createHash } from "node:crypto";
import { getFirebaseAdminServices, isAllowedSiteOrigin, jsonResponse } from "./_shared/firebase-admin.js";

export default async (request) => {
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);
  if (!isAllowedSiteOrigin(request)) return jsonResponse({ error: "Origin not allowed." }, 403);

  try {
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const userAgent = typeof body.userAgent === "string" ? body.userAgent.slice(0, 240) : "";
    if (token.length < 40 || token.length > 4096) return jsonResponse({ error: "Invalid FCM registration token." }, 400);

    const { db, FieldValue } = getFirebaseAdminServices();
    const tokenId = createHash("sha256").update(token).digest("hex");
    await db.collection("pushTokens").doc(tokenId).set({
      token,
      enabled: true,
      userAgent,
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp()
    }, { merge: true });

    return jsonResponse({ ok: true, message: "This device is subscribed to ANTOR RIFT notifications." });
  } catch (error) {
    console.error("register-push-token:", error);
    return jsonResponse({ error: error.message || "Could not register this device." }, 500);
  }
};
