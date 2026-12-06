import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

let cachedServices;

export function getFirebaseAdminServices() {
  if (cachedServices) return cachedServices;

  const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawServiceAccount) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is missing in Netlify environment variables.");
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(rawServiceAccount);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Paste the complete service-account JSON in Netlify.");
  }

  if (typeof serviceAccount.private_key === "string") {
    serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id || "antor-rift-gaming-platform";
  const app = getApps().length
    ? getApps()[0]
    : initializeApp({ credential: cert(serviceAccount), projectId });

  cachedServices = {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
    messaging: getMessaging(app),
    FieldValue
  };
  return cachedServices;
}

export function isAllowedSiteOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const allowedUrls = [process.env.URL, process.env.DEPLOY_PRIME_URL, "https://antor-rift.netlify.app"].filter(Boolean);
  for (const value of allowedUrls) {
    try { if (new URL(origin).origin === new URL(value).origin) return true; } catch {}
  }
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}
