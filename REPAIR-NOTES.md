ANTOR RIFT — focused repair notes

This is the existing ANTOR_RIFT_UNIVERSE_V1 project, not a replacement project.

Applied repairs:
- Restored animated branded loading and maintenance screen effects.
- Added the homepage Bangladesh date/time and Debiganj weather panel.
- Switched the homepage portrait to antor-photo-1.webp (the existing photo with a hand in the pocket).
- Added Founder & Developed by S.H Antor credit in the footer.
- Removed the ChatGPT redirect and Maps/Calculator tools from the Super App.
- Added an in-site Antor AI chat UI backed by the Netlify serverless function at /.netlify/functions/ai.
- Added an embedded Google Calendar view inside the Super App.
- Removed the default sample giveaway; Giveaway navigation/cards/entry are only rendered when an active giveaway document exists in Firestore.
- Added a Download Center page with a one-click download button when VITE_DOWNLOAD_URL is configured.

Netlify environment variables:
- OPENAI_API_KEY: set the secret API key in Netlify Site configuration > Environment variables. Do NOT use a VITE_ prefix and do NOT put the secret in source code.
- VITE_DOWNLOAD_URL: set this to the actual direct-download URL. This URL has not yet been supplied in the project files, so the Download Center will show a setup message until configured.

Deploy using the existing Netlify site. Build command: npm run build. Publish directory: dist. Functions directory: netlify/functions.
