import { useEffect, useState } from "react";

const API_BASE = "http://localhost:4000";

const architectureSteps = [
  "File System",
  "Parallel File Access",
  "OpenMP Threads",
  "Keyword Search",
  "Final Report"
];

function App() {
  const [keyword, setKeyword] = useState("Hadoop");
  const [threads, setThreads] = useState(4);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [health, setHealth] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((res) => res.json())
      .then((data) => setHealth(data))
      .catch(() => {
        setHealth({ status: "down", executableExists: false, dataFolderExists: false });
      });
  }, []);

  async function runSearch(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE}/api/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword, threads: Number(threads) })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Search failed");
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <header>
        <h1>Parallel File Search System (Distributed DFS Simulation)</h1>
        <p>
          C + OpenMP backend search engine with React visualization layer for architecture and results.
        </p>
      </header>

      <section className="panel architecture">
        <h2>Architecture</h2>
        <div className="architecture-flow">
          {architectureSteps.map((step, index) => (
            <div key={step} className="step">
              <span>{step}</span>
              {index < architectureSteps.length - 1 ? <b>→</b> : null}
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>System Health</h2>
        <div className="health-grid">
          <div><strong>API:</strong> {health?.status || "checking..."}</div>
          <div><strong>Search EXE:</strong> {health?.executableExists ? "present" : "missing"}</div>
          <div><strong>Data Folder:</strong> {health?.dataFolderExists ? "present" : "missing"}</div>
        </div>
      </section>

      <section className="panel">
        <h2>Run Search</h2>
        <form onSubmit={runSearch} className="search-form">
          <label>
            Keyword
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} required />
          </label>

          <label>
            Threads
            <input
              type="number"
              min="1"
              value={threads}
              onChange={(e) => setThreads(e.target.value)}
              required
            />
          </label>

          <button type="submit" disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {error ? <p className="error">{error}</p> : null}
      </section>

      {result ? (
        <section className="panel">
          <h2>Final Report</h2>
          <div className="metrics">
            <div>Total files scanned: {result.report.totalFilesScanned}</div>
            <div>Files with matches: {result.report.filesWithMatches}</div>
            <div>Total matches: {result.report.totalMatches}</div>
            <div>OpenMP threads used: {result.report.openMpThreadsUsed}</div>
          </div>

          <h3>Matches for "{result.keyword}"</h3>
          {result.matches.length === 0 ? (
            <p>No matches found.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>File</th>
                  <th>Line</th>
                </tr>
              </thead>
              <tbody>
                {result.matches.map((match, index) => (
                  <tr key={`${match.file}-${match.line}-${index}`}>
                    <td>{match.file}</td>
                    <td>{match.line}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}
    </div>
  );
}

export default App;
