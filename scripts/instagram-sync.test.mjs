import test from "node:test";
import assert from "node:assert/strict";
import { asPost, collectFeed } from "./sync-instagram.mjs";

const image = {
  id: "123", media_type: "IMAGE", timestamp: "2026-12-24T00:00:00+00:00",
  media_url: "https://scontent.cdninstagram.com/example.jpg",
  permalink: "https://www.instagram.com/p/example/?utm_source=test"
};

test("normalizes the photo and removes tracking from the permalink", () => {
  assert.deepEqual(asPost(image), {
    id: "123", image: image.media_url, permalink: "https://www.instagram.com/p/example/",
    timestamp: "2026-12-24T00:00:00.000Z"
  });
});

test("rejects unexpected media URLs and credential-bearing URLs", () => {
  assert.equal(asPost({ ...image, media_url: "https://example.com/image.jpg" }), null);
  assert.equal(asPost({ ...image, media_url: image.media_url + "?access_token=secret" }), null);
});

test("video and carousel display a still cover, not audio or video", () => {
  const cover = asPost({ ...image, media_type: "VIDEO", thumbnail_url: image.media_url, media_url: "https://scontent.cdninstagram.com/video.mp4" });
  assert.equal(cover.image, image.media_url);
  const album = asPost({ ...image, media_type: "CAROUSEL_ALBUM", children: { data: [image] } });
  assert.equal(album.image, image.media_url);
});

test("verifies the account, paginates, and sends credentials only to Meta", async () => {
  const calls = [];
  const fetchMock = async (url, options) => {
    calls.push(url.href);
    assert.equal(url.origin, "https://graph.facebook.com");
    assert.equal(options.headers.Authorization, "Bearer test-token");
    assert.ok(!url.href.includes("test-token"));
    let data;
    if (url.pathname.endsWith("/me/assigned_instagram_accounts")) data = { data: [{ id: "888", username: "unrelated" }, { id: "999", username: "earth.eternal.chronicles" }] };
    else if (!url.searchParams.has("after")) data = { data: [image], paging: { next: "https://graph.facebook.com/next", cursors: { after: "cursor" } } };
    else data = { data: [{ ...image, id: "456", timestamp: "2026-12-25T00:00:00Z" }] };
    return new Response(JSON.stringify(data));
  };
  const feed = await collectFeed("test-token", fetchMock);
  assert.deepEqual(feed.posts.map(x => x.id), ["456", "123"]);
  assert.equal(calls.length, 3);
});

test("rejects an incorrectly authorized account", async () => {
  await assert.rejects(collectFeed("test-token", async () =>
    new Response(JSON.stringify({ data: [{ id: "999", username: "wrong-account" }] }))),
    /Expected Instagram account/);
});
