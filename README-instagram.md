# Instagram archive — EARTH.ETERNAL.CHRONICLES

The gallery reads a public JSON manifest from the site's GitHub repository. GitHub Actions polls the official Meta Instagram API at approximately 30-minute intervals (13 and 43 minutes past each hour), plus on manual dispatch. The photos and carousel/reel still covers retain their original framing and link back to the original Instagram post. No video or audio is downloaded or played.

## Instagram setup

1. Create a Business-type Meta app for Earth Eternal Chronicles and add the Instagram product.
2. Use **API setup with Unified login**. Connect your dedicated Meta business portfolio and add the public Creator account `earth.eternal.chronicles` to the app (accept any tester invitation in Instagram).
3. Generate an access token for that account. Unified Login uses a business integration system user token and the graph.facebook.com API. The sync needs only `instagram_basic` for profile/media reads. Meta’s default Unified Login configuration may include additional permissions; deselect optional messaging, publishing, ad and comment permissions wherever possible and share only this account. Meta may require further review or configuration depending on the account/app.
4. Save the token directly into the GitHub repository's Actions secrets as `INSTAGRAM_ACCESS_TOKEN` (Settings > Secrets and variables > Actions > New repository secret). Never commit it, put it in a browser-visible variable, send it through chat, or print it to the terminal.
5. On the repository's Actions page, run **Sync Instagram archive** manually and confirm success.

Unified Login token expiration depends on the configuration used to create it. Check the expiration displayed by Meta and renew the GitHub secret if necessary. Even tokens without a fixed expiry can be revoked. The workflow retains its previous manifest if an API call fails. GitHub may delay scheduled jobs; public repositories without activity for 60 days can have schedules disabled. Enable the workflow again if needed. No Firebase billing-plan change or Instagram publishing permission is needed by this integration.

## Run tests and build

```bash
node --test scripts/instagram-sync.test.mjs
npm ci
npm run build
npx -y firebase-tools@latest deploy --only hosting --project earth-eternal-chronicles
```

The account is checked before accepting feed data. Only public post permalinks and authorized image/cover URLs are written to public/instagram-feed.json. The access token stays in GitHub Actions. Temporary Instagram image URLs may expire; the gallery links to the original post if a cover stops loading. The manifest must be public so the static site can fetch it without a private token.

The static website needs one initial redeploy to install the new gallery. Subsequent posts are reflected without a Firebase redeploy because the browser reads the public manifest from GitHub. The gallery refreshes every five minutes while open. This integration is tested with mock Meta responses; genuine API access requires the account's authorization token.
