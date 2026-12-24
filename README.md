# EARTH.ETERNAL.CHRONICLES

Everything is connected. Not everything is seen.

An independent photographic archive, built with Next.js, React, and CSS. The canvas is intentionally empty until the artist supplies a photograph.

## Develop

Use Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Build and preview

```bash
npm run build
npm run preview
```

The static Next.js export is generated in `out/`.

## Publish to Firebase Hosting

Choose or create a dedicated Firebase project in the Firebase console. Do not select the unrelated Angelito project. The project ID determines the default .web.app address.

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use --add
npm run deploy
```

Select the dedicated project when prompted. The included Firebase configuration serves the exported files from `out/`. No Firebase SDK, database, authentication, or billing upgrade is required for this initial static homepage.

## GitHub

Commit the source files and generated package-lock.json after installing dependencies. Do not commit `node_modules/`, `.next/`, `out/` or credentials. Firebase Hosting can be deployed from the CLI; automated GitHub deployment can be configured later once access is working.
