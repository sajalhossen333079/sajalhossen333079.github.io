ANTOR RIFT — PUSH NOTIFICATION + PLAYER TIME/WEATHER UPDATE
==========================================================

এই Patch-এ যা আছে
-----------------
1) Header-এ ENABLE NOTIFICATIONS বাটন। ব্যবহারকারী নিজে Allow করলে তার ডিভাইসের FCM token নিবন্ধিত হবে।
2) Admin থেকে Giveaway / Announcement (Updates) / Game publish করলে opt-in করা সব ডিভাইসে push notification পাঠানো হবে।
3) Permission না দেওয়া বা unsupported browser-এ কোনো notification পাঠানো হবে না।
4) একই public/sw.js PWA Auto Update + Offline fallback + Firebase background push সামলাবে। আলাদা root-scope worker register করা হয়নি।
5) আগের MP3 Music Player এবং গোল GIF Sticker অক্ষত রাখা হয়েছে।
6) Player মাঝখানে, বাম পাশে Asia/Dhaka বাংলাদেশ সময়, ডান পাশে Debiganj weather। Home page-এর নিচের পুরোনো Time/Weather card সরানো হয়েছে।
7) Firestore Rules-এ public write খোলা হয়নি। Push token server-side Netlify Function দিয়ে Admin SDK-তে লেখা হয়।

ফাইল বসানোর জায়গা
-----------------
src/main.jsx                                  → Patch-এর src/main.jsx
src/style.css                                 → Patch-এর src/style.css
src/firebase.js                               → Patch-এর src/firebase.js
public/sw.js                                  → Patch-এর public/sw.js
netlify/functions/register-push-token.js      → Patch-এর একই path
netlify/functions/send-push-notification.js   → Patch-এর একই path
netlify/functions/_shared/firebase-admin.js   → Patch-এর একই path
package.json                                  → Patch-এর package.json
netlify.toml                                  → Patch-এর netlify.toml
.nvmrc                                        → Patch-এর .nvmrc

public/offline.html, public/_headers, public/manifest.webmanifest, public/icons/ — আগের ফাইলগুলো থাকলে সেগুলো অক্ষত রাখবে।
public/music/ এবং অন্যান্য public/images ফোল্ডার ডিলিট করবে না।

STEP 1 — Firebase Web Push VAPID Public Key
-------------------------------------------
1. Firebase Console খুলে project: antor-rift-gaming-platform নির্বাচন করো।
2. Project settings (⚙) → Cloud Messaging → Web configuration → Web Push certificates-এ যাও।
3. Generate key pair চাপো।
4. যে PUBLIC key দেখাবে সেটি কপি করো। Private key নয়; শুধু Public key লাগবে।
5. Project root-এ .env নামে ফাইল বানাও (যদি আগে থাকে, শেষে যোগ করো):

   VITE_FIREBASE_VAPID_KEY=PASTE_PUBLIC_KEY_HERE

6. এই Public key Netlify-তেও Build environment variable হিসেবে যোগ করতে হবে (Step 3)।

STEP 2 — Install server dependency
----------------------------------
Project folder-এ PowerShell খুলে চালাও:

   npm install

এতে firebase-admin package ইনস্টল হবে এবং package-lock.json আপডেট হবে।

STEP 3 — Netlify Environment Variables
--------------------------------------
Netlify → antor-rift site → Site configuration → Environment variables.

A) Build-time public VAPID key:
   Name:  VITE_FIREBASE_VAPID_KEY
   Value: Firebase Console থেকে কপি করা Web Push PUBLIC key
   Scope: Builds (All scopes দিলে চলে)

B) Server-only Firebase Admin service account:
   Firebase Console → Project settings → Service accounts → Generate new private key.
   Download করা JSON ফাইলটি নিজের PC-তে নিরাপদে রাখবে।
   JSON-এর সম্পূর্ণ contents Netlify Environment Variable-এ paste করবে:

   Name:  FIREBASE_SERVICE_ACCOUNT_JSON
   Value: পুরো service-account JSON object
   Scope: Functions (বা All scopes)

C) Optional (recommended):
   Name:  FIREBASE_PROJECT_ID
   Value: antor-rift-gaming-platform
   Scope: Functions

খুব গুরুত্বপূর্ণ:
- Service-account JSON / private_key কখনো GitHub-এ commit করবে না, website code-এ রাখবে না, বা chat-এ পাঠাবে না।
- শুধু Netlify-এর server-side environment variable-এ রাখবে।
- Firebase Cloud Messaging API (HTTP v1) project-এ enabled থাকতে হবে। Service account-এর FCM send permission না থাকলে Google Cloud IAM-এ Firebase Cloud Messaging API Admin role দিতে হবে।
- Environment variables যোগ/পরিবর্তন করার পর নতুন deploy করতে হবে।

STEP 4 — Build
--------------
PowerShell:

   npm run build

Vite build check করবে। Netlify deploy-এর সময় Netlify Functions-ও bundle করবে।

STEP 5 — Deploy একই Netlify Site-এ
----------------------------------
Git connected থাকলে:

   git add .
   git commit -m "Add ANTOR RIFT push notifications and player widgets"
   git push origin main

Netlify যেন একই antor-rift site থেকে deploy করে। URL পরিবর্তন করবে না।

STEP 6 — Device-এ permission
----------------------------
1. antor-rift.netlify.app খুলবে।
2. Header-এ ENABLE NOTIFICATIONS চাপবে।
3. Browser permission prompt এলে Allow চাপবে।
4. সফল হলে বাটনে NOTIFICATIONS ON দেখাবে।
5. প্রত্যেক বন্ধুকে নিজের ফোনে একবার এই কাজ করতে হবে। তাদের token আলাদা করে register হবে।

Admin থেকে notification কখন যাবে
--------------------------------
- Giveaway publish → Giveaway notification
- Announcement/Updates publish → Announcement notification
- Game add → New Game notification
- Delete, music change, বা visitor giveaway-entry submit করলে broadcast notification পাঠানো হয় না।

টেস্ট করার নিয়ম
---------------
1. নিজের ফোনে app install/open করে Enable Notifications → Allow করো।
2. App-টি background-এ রেখে Admin Dashboard থেকে একটি test Announcement publish করো।
3. ফোনে ANTOR RIFT notification আসার কথা। App খোলা থাকলে notification toast হিসেবে দেখাবে।
4. Admin UI-তে publish message-এ কতটি subscribed device-এ push পাঠানো হয়েছে দেখাবে।

গুরুত্বপূর্ণ সীমাবদ্ধতা
---------------------
- Web Push শুধু HTTPS + সমর্থিত browser/service worker-এ কাজ করে। antor-rift.netlify.app HTTPS হওয়ায় hosting দিকটি ঠিক আছে।
- iPhone/iPad-এ Web Push পেতে iOS/iPadOS 16.4+ এবং Home Screen-এ installed web app লাগতে পারে।
- User যদি permission Block করে, website থেকে দ্বিতীয়বার prompt দেখানো যায় না; browser Site settings থেকে Allow করতে হবে।
- Permission Allow করলেই নিশ্চিত delivery guarantee নয়: device internet, OS notification settings, browser support এবং FCM service ঠিক থাকতে হবে।
- এই implementation token-গুলো `pushTokens` collection-এ server-side সংরক্ষণ করে। Client-side Firestore rules-এ public writes যোগ করা হয়নি।

Troubleshooting
---------------
- “VAPID public key is missing” → .env + Netlify VITE_FIREBASE_VAPID_KEY ঠিক করো, আবার deploy করো।
- “FIREBASE_SERVICE_ACCOUNT_JSON is missing” → Netlify Functions environment variable যোগ করো, তারপর redeploy.
- “No subscribed devices” → যে ফোনে notification দরকার, সেই ফোনে Enable Notifications → Allow করতে হবে।
- “Cloud Messaging API” / permission error → Google Cloud project-এ FCM HTTP v1 API enable এবং service account IAM role পরীক্ষা করো।
- শুধু `npm run dev`-এ register/send endpoint কাজ নাও করতে পারে, কারণ Netlify Functions তখন চালু থাকে না। Push backend পরীক্ষা করতে deployed Netlify site ব্যবহার করো অথবা Netlify CLI dev server চালাও.
