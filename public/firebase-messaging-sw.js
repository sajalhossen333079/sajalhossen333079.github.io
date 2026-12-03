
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

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "ANTOR RIFT";

  self.registration.showNotification(title, {
    body: payload.notification?.body || "You have a new notification!",
    icon: "/images/antor-profile.jpg",
    data: {
      url: payload.data?.url || "/"
    }
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data?.url || "/")
  );
});
