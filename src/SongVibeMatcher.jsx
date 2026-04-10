import { useState, useRef } from "react";
import "./SongVibeMatcher.css";

const EXAMPLES = [
  "Blinding Lights – The Weeknd",
  "Redbone – Childish Gambino",
  "Mr. Brightside – The Killers",
  "Midnight Rain – Taylor Swift",
  "Resonance – HOME",
];

export default function SongVibeMatcher() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | result | error
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  async function findVibes(songQuery) {
    const q = (songQuery || query).trim();
    if (!q) return;

    console.log("Searching for:", q);
    console.log("API Key:", import.meta.env.VITE_GEMINI_API_KEY ? "Loaded ✓" : "MISSING ✗");

    setStatus("loading");
    setResult(null);

    const prompt = `You are a music recommendation expert. The user wants songs similar to: "${q}"

    Analyze the mood, genre, tempo, instrumentation, and emotional feel of that song, then recommend exactly 6 similar songs.

    Respond ONLY with a valid JSON object — no markdown, no backticks, no preamble:
    {
      "query_song": "Song Title",
      "query_artist": "Artist Name",
      "vibe_summary": "2-3 word vibe (e.g. 'dark synth-pop')",
      "vibe_tags": ["tag1", "tag2", "tag3", "tag4"],
      "recommendations": [
        {
          "title": "Song Title",
          "artist": "Artist Name",
          "year": 2020,
          "why": "One sentence on why this matches the vibe."
        }
      ]
    }`;

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${import.meta.env.VITE_GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        console.error("API Error:", JSON.stringify(data, null, 2));
        setStatus("error");
        return;
      }

      const text = data.candidates[0].content.parts[0].text;
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
      setStatus("result");
    } catch (err) {
      console.error("Parse/fetch error:", err);
      setStatus("error");
    }
  }

  function reset() {
    setStatus("idle");
    setResult(null);
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  return (
    <div className="app">
      {/* Background layers */}
      <div className="bg-grid" />
      <div className="bg-glow-top" />
      <div className="bg-glow-bottom" />

      <div className="content">

        {/* Header */}
        <header className="header">
          <div className="header-badge">
            <span className="badge-dot" />
            AI Music Discovery
          </div>
          <h1 className="header-title">
            <span className="title-line1">Find your</span>
            <span className="title-line2" data-text="next obsession">next obsession</span>
          </h1>
          <p className="header-sub">
            Drop a song. We'll decode its DNA and surface everything that hits the same.
          </p>
        </header>

        {/* Search */}
        <section className="search-section">
          <div className="search-box">
            <span className="search-label">Enter a song or artist</span>
            <div className="search-input-row">
              <input
                ref={inputRef}
                className="song-input"
                type="text"
                placeholder="e.g. Dreams by Fleetwood Mac"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && findVibes()}
                disabled={status === "loading"}
              />
              <button
                className="find-btn"
                onClick={() => findVibes()}
                disabled={status === "loading" || !query.trim()}
              >
                <span>{status === "loading" ? "Scanning…" : "Find Similar"}</span>
              </button>
            </div>

            <div className="example-pills">
              <span className="ex-label">Try:</span>
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  className="pill"
                  onClick={() => { setQuery(ex); findVibes(ex); }}
                  disabled={status === "loading"}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Loading */}
        {status === "loading" && (
          <div className="loading-section">
            <div className="loading-eq">
              {[20, 34, 14, 44, 28, 38, 16, 30].map((h, i) => (
                <div key={i} className="eq-bar" style={{ height: h }} />
              ))}
            </div>
            <p className="loading-text">Analyzing vibe…</p>
          </div>
        )}

        {/* Error */}
        {status === "error" && (
          <div>
            <div className="error-box">
              <p className="error-label">Signal lost</p>
              Couldn't decode that one. Try including the artist name or rephrasing.
            </div>
            <div style={{ marginTop: 20 }}>
              <button className="reset-btn" onClick={reset}>← Try again</button>
            </div>
          </div>
        )}

        {/* Results */}
        {status === "result" && result && (
          <div>
            <div className="results-header">
              <p className="results-eyebrow">Results for</p>
              <h2 className="results-title">
                Songs like{" "}
                <span className="highlight">{result.query_song}</span>
                {result.query_artist ? ` by ${result.query_artist}` : ""}
              </h2>
              <div className="vibe-row">
                <span className="vibe-chip">{result.vibe_summary}</span>
                {result.vibe_tags?.map((t) => (
                  <span key={t} className="vibe-tag">{t}</span>
                ))}
              </div>
            </div>

            <div className="songs-list">
              {result.recommendations?.map((song, i) => (
                <div key={i} className="song-card">
                  <div className="song-index">
                    <span className="song-number">{String(i + 1).padStart(2, "0")}</span>
                    <div className="song-tick" />
                  </div>
                  <div className="song-body">
                    <div className="song-top">
                      <span className="song-title">{song.title}</span>
                      <span className="song-artist">{song.artist}</span>
                      {song.year && <span className="song-year">{song.year}</span>}
                    </div>
                    <p className="song-why">{song.why}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="results-footer">
              <span className="footer-text">6 tracks matched</span>
              <button className="reset-btn" onClick={reset}>← New search</button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
