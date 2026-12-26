# SESG website

Website and admin panel for the Sustainable Energy and Smart Grid Research Group, BRAC University.
React 18, Vite, Tailwind CSS, Three.js (react-three-fiber), Motion, Firebase Auth and Firestore.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173, reads the live database
npm run build      # output in dist/
```

## First-time admin setup

Admin access needs all three steps, done once in the [Firebase console](https://console.firebase.google.com/project/sesgrg-website).

1. **Authentication > Users > Add user**: enter an email and a strong password, then copy the new user's UID.
2. **Firestore Database > Data**: create a collection `admins` and add a document whose ID is that UID. Any field will do, for example `name`.
3. **Firestore Database > Rules**: replace everything with [firestore.rules](firestore.rules) and publish.

Until step 3 is done, anyone on the internet can change or delete the site's content.
The previous website's admin panel stops working after step 3.

To add another admin, repeat steps 1 and 2.

## Deploy on Vercel

Import the repository. Vercel detects Vite and `vercel.json` handles page addresses. No environment variables are needed.
In Firebase, add the site's domain under Authentication > Settings > Authorized domains.

## Search engines

`npm run build` also runs `scripts/seo.mjs`. It writes `sitemap.xml`, `robots.txt` and one HTML file per page with its own title,
description and share preview, using the content that is in the database at that moment. Redeploy after publishing a news article
if you want its Facebook or WhatsApp preview straight away. On a custom domain, set `SITE_URL` in Vercel, for example `https://sesg.example.org`.

After the first deploy, add the site in [Google Search Console](https://search.google.com/search-console) and submit `/sitemap.xml`.

The public contact address is `CONTACT_EMAIL` in `src/lib/utils.js`.

## Certificates

Admin > Certificates adds them one by one or many at once from an Excel (.xlsx) or CSV file. The template is `public/certificate-template.xlsx`. They are listed by course name and cohort, both taken from the file or form. Visitors verify at `/verify` with a BRACU ID.
Documents are named `{BRACU ID}-1`, `-2` and so on, so the public page can open one person's certificates
while the full list stays private. Anyone who enters a valid ID sees that person's name and courses.

## Visitor counts

Google Analytics (`src/lib/analytics.js`) counts public pages only. BRACU IDs are removed from the address before it is sent.

## Content

- Research areas, home slides, gallery photos and starter notes ship in `src/data/defaults.js`. The first admin edit copies that section into the database, which then takes over.
- News articles are limited to 1 MB each by Firestore. Use image links instead of pasting photos.
- SESG members are highlighted in publication author lists automatically, from the People page. Unusual spellings can be added to a person in the admin panel.

## Tests

```bash
npm run test                       # author name matching
npm run emulators                  # needs firebase-tools and Java 11+
npm run test:rules                 # in a second terminal
VITE_USE_EMULATOR=1 npm run dev    # use the site and admin panel without touching live data
```

3D card effect adapted from Manu Arora (21st.dev). Photos from Unsplash and Pexels. Brand icons from Simple Icons.

## Google Search Console

`public/google11d274744ee4f344.html` (Google) and `public/BingSiteAuth.xml` (Bing) prove ownership of the address. Do not delete them.

## Bing and AI assistants

`scripts/seo.mjs` writes the text of every page into its HTML, and `llms.txt`, because Bing and AI crawlers mostly do not run JavaScript. The text is taken from the database when the site is built, so deploy again after larger content changes, then run `npm run indexnow` to tell Bing and the other IndexNow search engines.
