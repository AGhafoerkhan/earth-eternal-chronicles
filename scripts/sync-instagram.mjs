import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ACCOUNT = "earth.eternal.chronicles";
const BASE = "https://graph.facebook.com/v27.0/";
const FEED = new URL("../public/instagram-feed.json", import.meta.url);

const mediaFields = [
  "id", "media_type", "media_url", "thumbnail_url",
  "permalink", "timestamp",
  "children{media_type,media_url,thumbnail_url}"
].join(",");

function imageUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password ||
        !/(^|\.)(cdninstagram\.com|fbcdn\.net)$/i.test(url.hostname)) return null;
    // Never publish an API access token or authorization code as part of a URL.
    for (const key of url.searchParams.keys()) {
      if (/^(access_token|authorization|client_secret|code)$/i.test(key)) return null;
    }
    return url.href;
  } catch { return null; }
}

function permalink(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !["www.instagram.com", "instagram.com"].includes(url.hostname)) return null;
    const match = url.pathname.match(/^\/(p|reel|tv)\/([A-Za-z0-9_-]+)\/?$/);
    return match ? `https://www.instagram.com/${match[1]}/${match[2]}/` : null;
  } catch { return null; }
}

function still(media) {
  if (media.media_type === "IMAGE") return imageUrl(media.media_url);
  if (media.media_type === "VIDEO") return imageUrl(media.thumbnail_url);
  if (media.media_type === "CAROUSEL_ALBUM") {
    for (const child of media.children?.data ?? []) {
      const image = still(child);
      if (image) return image;
    }
    return null;
  }
  return null;
}

export function asPost(media) {
  const image = still(media);
  const link = permalink(media.permalink);
  const timestamp = new Date(media.timestamp);
  if (!image || !link || !/^\d+$/.test(String(media.id)) || Number.isNaN(timestamp.getTime())) return null;
  return { id: String(media.id), image, permalink: link, timestamp: timestamp.toISOString() };
}

export async function collectFeed(token, fetchImpl = fetch) {
  async function get(path, params) {
    const url = new URL(path, BASE);
    // Token goes only to Meta, never to the browser or repository.
    if (url.origin !== "https://graph.facebook.com") throw new Error("Unexpected API host");
    for (const [key, value] of Object.entries(params || {})) url.searchParams.set(key, value);
    const res = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      redirect: "error", signal: AbortSignal.timeout(25000)
    });
    let payload;
    try { payload = await res.json(); } catch { throw new Error(`Instagram API returned HTTP ${res.status} without JSON`); }
    if (!res.ok || payload.error) {
      const code = Number.isInteger(payload.error?.code) ? " (code " + payload.error.code + ")" : "";
      throw new Error(`Instagram API request failed: HTTP ${res.status}${code}. Check token validity and permissions.`);
    }
    return payload;
  }
  // Unified Login tokens represent a business integration system user.
  // Never treat /me as an Instagram professional account.
  let account;
  let accountAfter;
  const seenAccountCursors = new Set();
  for (let page = 0; page < 20; page++) {
    const params = { fields: "id,username", limit: "50" };
    if (accountAfter) params.after = accountAfter;
    const assigned = await get("me/assigned_instagram_accounts", params);
    if (!Array.isArray(assigned.data)) throw new Error("Invalid assigned-account response.");
    account = assigned.data.find(item =>
      typeof item?.username === "string" && item.username.toLowerCase() === ACCOUNT &&
      /^\d+$/.test(String(item.id))
    );
    if (account || !assigned.paging?.next) break;
    accountAfter = assigned.paging?.cursors?.after;
    if (typeof accountAfter !== "string" || !accountAfter || seenAccountCursors.has(accountAfter)) {
      throw new Error("Unexpected account pagination response.");
    }
    seenAccountCursors.add(accountAfter);
  }
  if (!account) throw new Error("Expected Instagram account is not assigned to this token.");
  const posts = new Map();
  let after;
  const visited = new Set();
  for (let page = 0; page < 20; page++) {
    const params = { fields: mediaFields, limit: "50" };
    if (after) params.after = after;
    const response = await get(`${account.id}/media`, params);
    if (!Array.isArray(response.data)) throw new Error("Invalid Instagram media response; preserving previous feed.");
    for (const media of response.data) {
      const post = asPost(media);
      if (post) posts.set(post.id, post);
    }
    if (!response.paging?.next) break;
    after = response.paging?.cursors?.after;
    if (typeof after !== "string" || !after || visited.has(after)) throw new Error("Unexpected media pagination response; preserving previous feed.");
    visited.add(after);
    if (page === 19) throw new Error("Media pagination exceeded configured safety limit; preserving previous feed.");
  }
  return {
    account: ACCOUNT,
    posts: [...posts.values()].sort((a, b) => b.timestamp.localeCompare(a.timestamp) || a.id.localeCompare(b.id))
  };
}

async function main() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  if (!token) {
    console.log("Instagram account has not been connected; leaving feed unchanged.");
    return;
  }
  const feed = await collectFeed(token);
  const data = JSON.stringify(feed, null, 2) + "\n";
  const previous = await readFile(FEED, "utf8").catch(() => "");
  if (data !== previous) await writeFile(FEED, data);
  console.log(`Read ${feed.posts.length} public Instagram post covers.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message.replaceAll(process.env.INSTAGRAM_ACCESS_TOKEN || "NO_TOKEN_TO_REDACT", "[redacted]") : "Instagram sync failed.");
    process.exitCode = 1;
  });
}
