import { getFirebaseAdminServices, isAllowedSiteOrigin, jsonResponse } from "./_shared/firebase-admin.js";

const OWNER_UID = "iG90zkJYecMxn6TznMcsmWEo0gB2";
const PERMISSION_BY_TYPE = {
  giveaway: ["manageGiveaways"],
  announcement: ["manageAnnouncements", "manageUpdates"],
  game: ["manageGames"]
};

function allowedToPublish(uid, adminData, type) {
  if (uid === OWNER_UID) return true;
  if (!adminData || adminData.enabled !== true) return false;
  if (adminData.role === "coFounder") return true;
  const required = PERMISSION_BY_TYPE[type] || [];
  return Array.isArray(adminData.permissions) && required.some(permission => adminData.permissions.includes(permission));
}

export default async (request) => {
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);
  if (!isAllowedSiteOrigin(request)) return jsonResponse({ error: "Origin not allowed." }, 403);

  try {
    const authHeader = request.headers.get("authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) return jsonResponse({ error: "Admin authentication is required." }, 401);

    const body = await request.json();
    const type = typeof body.type === "string" ? body.type : "";
    if (!Object.hasOwn(PERMISSION_BY_TYPE, type)) return jsonResponse({ error: "Unsupported notification type." }, 400);

    const title = typeof body.title === "string" ? body.title.trim().slice(0, 100) : "";
    const messageBody = typeof body.body === "string" ? body.body.trim().slice(0, 220) : "";
    const rawUrl = typeof body.url === "string" ? body.url : "/";
    const url = rawUrl.startsWith("/") && !rawUrl.startsWith("//") ? rawUrl.slice(0, 300) : "/";
    if (!title || !messageBody) return jsonResponse({ error: "Notification title and message are required." }, 400);

    const { auth, db, messaging } = getFirebaseAdminServices();
    const decoded = await auth.verifyIdToken(idToken);
    const adminSnapshot = await db.collection("admins").doc(decoded.uid).get();
    const adminData = adminSnapshot.exists ? adminSnapshot.data() : null;
    if (!allowedToPublish(decoded.uid, adminData, type)) {
      return jsonResponse({ error: "Your account does not have permission to publish this notification." }, 403);
    }

    const snapshot = await db.collection("pushTokens").where("enabled", "==", true).get();
    const tokenDocs = snapshot.docs.filter(doc => typeof doc.data().token === "string" && doc.data().token.length > 30);
    const siteUrl = process.env.URL || "https://antor-rift.netlify.app";
    const clickLink = new URL(url, siteUrl).href;
    let successCount = 0;
    let failureCount = 0;
    const invalidDocs = [];

    for (let offset = 0; offset < tokenDocs.length; offset += 500) {
      const batchDocs = tokenDocs.slice(offset, offset + 500);
      const tokens = batchDocs.map(doc => doc.data().token);
      if (!tokens.length) continue;

      const result = await messaging.sendEachForMulticast({
        tokens,
        notification: { title, body: messageBody },
        data: { type, url },
        webpush: {
          fcmOptions: { link: clickLink },
          notification: {
            icon: "/icons/icon-192.png",
            badge: "/icons/icon-192.png",
            tag: `antor-rift-${type}-${Date.now()}`,
            renotify: false,
            data: { url }
          }
        }
      });

      successCount += result.successCount;
      failureCount += result.failureCount;
      result.responses.forEach((item, index) => {
        const code = item.error?.code || "";
        if (code.includes("registration-token-not-registered") || code.includes("invalid-registration-token")) {
          invalidDocs.push(batchDocs[index].ref.delete());
        }
      });
    }

    if (invalidDocs.length) await Promise.allSettled(invalidDocs);
    return jsonResponse({
      ok: true,
      targetCount: tokenDocs.length,
      successCount,
      failureCount,
      removedInvalidTokens: invalidDocs.length
    });
  } catch (error) {
    console.error("send-push-notification:", error);
    const status = error.code === "auth/id-token-expired" || error.code === "auth/argument-error" ? 401 : 500;
    return jsonResponse({ error: error.message || "Could not send the notification." }, status);
  }
};
