"use client";

import { useEffect, useState } from "react";

const FEED_URL = "https://raw.githubusercontent.com/AGhafoerkhan/earth-eternal-chronicles/main/public/instagram-feed.json";
const PROFILE_URL = "https://www.instagram.com/earth.eternal.chronicles/";
const ACCOUNT = "earth.eternal.chronicles";

function validPost(post) {
  if (!post || typeof post.id !== "string" ||
      typeof post.image !== "string" || typeof post.permalink !== "string") return false;
  try {
    const image = new URL(post.image);
    const link = new URL(post.permalink);
    const cdn = /(^|\.)(cdninstagram\.com|fbcdn\.net)$/i.test(image.hostname);
    return image.protocol === "https:" && cdn && !image.username && !image.password &&
      !image.searchParams.has("access_token") &&
      link.protocol === "https:" && link.hostname === "www.instagram.com" &&
      /^\/(p|reel|tv)\/[A-Za-z0-9_-]+\/$/.test(link.pathname) && !link.search;
  } catch {
    return false;
  }
}

function PhotoLink({ post }) {
  const [unavailable, setUnavailable] = useState(false);
  const label = "View original Instagram post";
  return (
    <a className="chronicle-photo" href={post.permalink} target="_blank"
      rel="noopener noreferrer" aria-label={label}>
      {!unavailable ? (
        // These are changing, external image URLs. Do not copy Instagram media into the build.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image} alt={post.alt || "Photograph from Earth Eternal Chronicles"}
          loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setUnavailable(true)} />
      ) : <span className="photo-fallback">VIEW ON INSTAGRAM ↗</span>}
    </a>
  );
}

export default function InstagramGallery() {
  const [posts, setPosts] = useState([]);
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    let disposed = false;
    let active;
    const load = async () => {
      active?.abort();
      active = new AbortController();
      try {
        const response = await fetch(FEED_URL, { signal: active.signal, cache: "no-cache", credentials: "omit" });
        if (!response.ok) return;
        const feed = await response.json();
        if (!disposed && feed.account === ACCOUNT && Array.isArray(feed.posts)) {
          setPosts(feed.posts.filter(validPost));
        }
      } catch {
        // Keep the last successfully loaded feed if the network is unavailable.
      }
    };
    void load();
    const interval = setInterval(load, 5 * 60 * 1000);
    return () => { disposed = true; active?.abort(); clearInterval(interval); };
  }, []);

  if (posts.length === 0) {
    return (
      <div className="canvas" aria-label="Photographic canvas">
        <div className="plane" aria-hidden="true" />
        <span>EMPTY CANVAS</span>
      </div>
    );
  }

  return (
    <div className="chronicle-feed">
      <div className={posts.length === 1 ? "chronicle-grid single" : "chronicle-grid"}>
        {posts.slice(0, visibleCount).map(post =>
          <PhotoLink key={post.id + ":" + post.image} post={post} />
        )}
      </div>
      {visibleCount < posts.length && (
        <button className="chronicle-more" type="button" onClick={() => setVisibleCount(value => value + 12)}>
          VIEW MORE
        </button>
      )}
      <a className="chronicle-origin" href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
        VIEW ALL ON INSTAGRAM ↗
      </a>
    </div>
  );
}
