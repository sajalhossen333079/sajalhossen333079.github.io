# ANTOR RIFT UNIVERSAL — Version 1.0

A rebuilt React + Vite + Firebase release of the ANTOR RIFT Gaming Universe. This package restores the existing website direction and brings the public site, staff dashboard, role permissions, and Owner-only maintenance control into one project.

## Included in Version 1

- Responsive public website with Home, About, Games, Live, Apply, Giveaways, Fun Zone, Updates and Contact sections.
- Gaming catalogue with starter games and dashboard management.
- Community application form stored in Firestore, with optional EmailJS notifications.
- Giveaway announcements and public giveaway-entry form; entries are private to authorized reviewers.
- News/announcement publishing and leadership profile management.
- Firebase Email/Password admin sign-in.
- Role model:
  - **Founder / Owner** — the protected Owner account (`OWNER_UID` in `src/main.jsx`); full control.
  - **Co-Founder** — full website/dashboard access, and can manage Higher Admin, Admin and Staff accounts.
  - **Higher Admin / Admin / Staff** — only the individual permissions assigned by Owner or Co-Founder.
- **Maintenance Mode** — only the Founder/Owner can enable, disable or edit it. Co-Founder cannot bypass this restriction, including through direct Firestore writes.
- Firestore security rules deny access by default and separately protect applications, giveaway entries, admin records and maintenance settings.
- Original ANTOR RIFT logo and restored image assets.

## 1. Requirements and run locally

Install Node.js LTS. Open this folder in a terminal and run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

To create a production build:

```bash
npm run build
npm run preview
```

## 2. Firebase connection

The package is preconfigured for the existing Firebase web project `antor-rift-gaming-platform` using the Web App config recovered from the previous project. Firebase browser API keys identify the Web App; **Firestore Rules are what protect the data**. Never add a Firebase Admin SDK service-account key to this frontend.

In Firebase Console:

1. Open the `antor-rift-gaming-platform` project.
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. In **Authentication → Users**, create the accounts for the people who need a dashboard login.
4. Open **Firestore Database** and make sure the database exists.
5. Publish this project's `firestore.rules` in **Firestore Database → Rules**.

The Owner UID is currently set to `iG90zkJYecMxn6TznMcsmWEo0gB2`. This is intentionally fixed in the app and rules so another account cannot grant itself Owner status. Do not change it unless the actual Firebase Auth Owner account is being changed deliberately in both files.

## 3. Assign staff permissions

1. Sign in through the site's **Admin** shortcut using the Owner's Firebase Email/Password account.
2. Open **Staff Access**.
3. In Firebase Console → Authentication → Users, copy the target user's **UID** and paste it into the Staff Access form.
4. Select a role and the exact permissions that account should receive, then save.

Role notes:

- Founder is the Owner account and is not created as an ordinary staff record.
- Only the Owner can appoint, edit or remove the Co-Founder.
- Co-Founder receives full site/dashboard access, but cannot control Maintenance Mode.
- Co-Founder may manage Higher Admin, Admin and Staff accounts.
- Higher Admin, Admin and Staff work only within the checked permissions.
- Disabling a staff record immediately removes its permissions.

Permission options included: Manage Announcements, View Applications, Manage Applications, Manage Giveaways, Manage Games, Manage Updates, Manage Leadership Profiles, View Contact Messages and Manage Contact Messages.

## 4. Maintenance Mode security

Open **Admin → Maintenance Mode** while signed in as the Owner. Only the Owner can edit the visitor message, expected return text, or enabled state. The Firestore rules enforce this independently of the interface: `/site/maintenance` writes require the Owner UID.

## 5. Optional EmailJS setup

Contact and application email notifications are optional. Copy `.env.example` to `.env` and fill in the four values from EmailJS:

- `VITE_EMAILJS_SERVICE_ID`
- `VITE_EMAILJS_CONTACT_TEMPLATE_ID`
- `VITE_EMAILJS_APPLICATION_TEMPLATE_ID`
- `VITE_EMAILJS_PUBLIC_KEY`

Restart Vite after editing `.env`. Do not put an EmailJS private key in this frontend project. If EmailJS is not configured, Firebase application submission still works; contact email sending displays a setup notice.

## 6. Deploy to Firebase Hosting

Install Firebase CLI, then run:

```bash
npm install -g firebase-tools
firebase login
npm run build
firebase deploy --only firestore:rules,hosting
```

The included `.firebaserc` points to `antor-rift-gaming-platform`. Check the selected Firebase project before deploying.

## Firestore collections used

`games`, `giveaways`, `giveawayEntries`, `announcements`, `leadership`, `admins`, `applications`, `contactMessages`, and `site` (`settings` and `maintenance` documents).

## Important production notes

- Do not publish open rules such as `allow read, write: if true`.
- The Firebase config in `src/firebase.js` is the public Web App config from the existing project, not an Admin SDK secret.
- Add Firebase App Check, abuse protection, a privacy notice and giveaway terms before collecting information from the public.
- Public application and giveaway forms collect names/contact details; publish a clear privacy policy before production use.
- The app stores profile image links as URLs; direct image upload is not part of Version 1.
- Test the Owner, Co-Founder, Higher Admin and Admin accounts separately after publishing the rules.
