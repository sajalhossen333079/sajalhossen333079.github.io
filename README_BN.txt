ANTOR RIFT — IN-APP UPDATE PATCH (MP3 PLAYER VERSION)

এই patch বর্তমান MP3 Music Player, Loading Screen ও Maintenance Screen অক্ষত রেখে PWA in-app update system যোগ করে।

PATCH FOLDER থেকে project root-এ ফাইল বসাও:
- src/main.jsx              -> src/main.jsx
- src/style.css             -> src/style.css
- index.html                -> index.html
- vite.config.js            -> vite.config.js
- public/sw.js               -> public/sw.js
- public/_headers            -> public/_headers
- public/manifest.webmanifest -> public/manifest.webmanifest
- public/offline.html        -> public/offline.html
- public/icons/*             -> public/icons/*

Project root বলতে package.json যেখানে আছে সেই folder.

তারপর:
1) npm run build
2) Build সফল হলে dist folder deploy করো Netlify-তে (অথবা Git push করো যদি Netlify Git থেকে deploy করে)।
3) পুরোনো installed app একবার internet-এ খুলে নতুন version load হতে দাও। প্রথমবার update-system নিজেই ফোনে পৌঁছাতে হবে।
4) এরপর প্রতিটি নতুন deploy-এর পর installed app অনলাইনে থাকলে সর্বোচ্চ প্রায় 45 সেকেন্ডে UPDATE AVAILABLE prompt পাবে; app আবার foreground-এ আনলেও check করবে। UPDATE NOW চাপলে একই ইনস্টল করা app-এর ভেতরেই নতুন site code reload হবে—আলাদা app download/reinstall লাগবে না।

IMPORTANT:
- Existing PWA identity preserve করা হয়েছে: manifest id '/', name 'ANTOR RIFT UNIVERSAL', short_name 'ANTOR RIFT', scope '/'.
- Phone launcher icon/OS shortcut icon browser/OS cache-এর কারণে সঙ্গে সঙ্গে নাও বদলাতে পারে; website/app UI update হয়।
- Update detect/download করতে internet লাগবে।
- এই patch APK বানায় না এবং নতুন APK ডাউনলোড করায় না; এটি একই HTTPS Netlify origin-এর installed PWA আপডেট করে।
- যদি বন্ধুর app আলাদা APK/WebView wrapper হয়, সেটি কীভাবে বানানো হয়েছিল (PWA install নাকি APK wrapper) তা আলাদা করে যাচাই করতে হবে।
