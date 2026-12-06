/* ANTOR RIFT PWA + Firebase Cloud Messaging service worker.
   Keep this as the single root-scope worker: it handles in-app updates,
   offline fallback, and push notifications together. */
importScripts("https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAiugg8fDx1mbM0sc3ZPdt5AacgOOVuGsU",
  authDomain: "antor-rift-gaming-platform.firebaseapp.com",
  projectId: "antor-rift-gaming-platform",
  storageBucket: "antor-rift-gaming-platform.firebasestorage.app",
  messagingSenderId: "326073566144",
  appId: "1:326073566144:web:032ecdf11ea466f7cf3e25",
  measurementId: "G-NZDL3SQ32E"
});

const messaging = firebase.messaging();
const CACHE_NAME = "antor-rift-offline-v3";
const OFFLINE_URL = "/offline.html";

messaging.onBackgroundMessage((payload) => {
  const notification = payload.notification || {};
  const data = payload.data || {};
  const title = notification.title || data.title || "ANTOR RIFT";
  const body = notification.body || data.body || "You have a new community update.";
  const url = typeof data.url === "string" && data.url.startsWith("/") && !data.url.startsWith("//")
    ? data.url
    : "/";

  return self.registration.showNotification(title, {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: data.tag || "antor-rift-community-update",
    renotify: false,
    data: { url }
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = event.notification.data?.url || "/";
  const targetUrl = new URL(
    typeof rawUrl === "string" && rawUrl.startsWith("/") && !rawUrl.startsWith("//") ? rawUrl : "/",
    self.location.origin
  ).href;

  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        if ("navigate" in client) await client.navigate(targetUrl);
        return client.focus();
      }
    }
    return clients.openWindow(targetUrl);
  })());
});

self.addEventListener("install", event => {
  // Do not skipWaiting here: the app shows its own Update button first.
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.add(OFFLINE_URL)));
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("antor-rift-offline-") && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Always ask Netlify for the latest page; use the offline page only when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(OFFLINE_URL);
        return cached || new Response("You are offline. Connect to the internet and try again.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      })
    );
  }
});
