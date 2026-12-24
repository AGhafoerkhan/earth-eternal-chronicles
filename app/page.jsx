export default function Home() {
  return (
    <main className="shell" id="top">
      <header className="topbar">
        <a className="wordmark" href="#top" aria-label="Earth Eternal Chronicles, home">
          EARTH.ETERNAL.CHRONICLES
        </a>
        <a href="#archive" className="index-link">INDEX <span aria-hidden="true">↗</span></a>
      </header>

      <section className="statement" aria-labelledby="statement-title">
        <h1 id="statement-title">Everything is connected.<br /><em>Not everything is seen.</em></h1>
      </section>

      <section className="chronicles" id="archive" aria-labelledby="chronicles-title">
        <header className="section-bar">
          <h2 id="chronicles-title">001 — VISUAL CHRONICLES</h2>
          <span>2026 — ∞</span>
        </header>
        <div className="canvas" aria-label="Empty photographic canvas">
          <div className="plane" aria-hidden="true" />
          <span>EMPTY CANVAS</span>
        </div>
      </section>

      <footer>
        <a href="https://www.instagram.com/earth.eternal.chronicles/" target="_blank" rel="noopener noreferrer">INSTAGRAM <span aria-hidden="true">↗</span></a>
      </footer>
    </main>
  );
}
