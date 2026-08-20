"use client";
import { useEffect, useState } from "react";

export default function Home() {
  const [reports, setReports] = useState([]),
    [file, setFile] = useState(null),
    [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(""),
    [tool, setTool] = useState(null),
    [toolArgs, setToolArgs] = useState(null),
    [data, setData] = useState(null),
    [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false),
    [message, setMessage] = useState("");

  async function loadReports() {
    const r = await fetch("/api/reports");
    const d = await r.json();
    setReports(d.reports || []);
  }
  useEffect(() => {
    loadReports();
  }, []);

  async function upload(e) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setMessage("");
    const f = new FormData();
    f.append("file", file);
    const r = await fetch("/api/upload", { method: "POST", body: f });
    const d = await r.json();
    if (!r.ok) setMessage(d.error || "Upload failed");
    else {
      setMessage(`Uploaded ${d.report.date || d.report.fileName}`);
      setFile(null);
      document.getElementById("file").value = "";
      await loadReports();
    }
    setUploading(false);
  }
  async function ask(e) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setAnswer("");
    setTool(null);
    setToolArgs(null);
    setData(null);
    const r = await fetch("/api/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const d = await r.json();
    setAnswer(d.answer || d.error || "No answer");
    setTool(d.tool || null);
    setToolArgs(d.tool?.arguments || null);
    setData(d.data || null);
    setLoading(false);
  }
  async function correct(reportId, testName, value) {
    const r = await fetch("/api/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, testName, value }),
    });
    const d = await r.json();
    setMessage(d.message || d.error || "Done");
    await loadReports();
  }

  return (
    <main className="container">
      <header>
        <h1>Lab Report Intelligence Agent</h1>
        <p>
          Grounded lab-report extraction, tool use and longitudinal Q&amp;A.
        </p>
      </header>
      <section className="card">
        <h2>1. Upload report</h2>
        <form onSubmit={upload} className="row">
          <input
            id="file"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setFile(e.target.files[0])}
          />
          <button disabled={uploading}>
            {uploading ? "Processing..." : "Upload"}
          </button>
        </form>
        <small>
          PDF, JPG or PNG. Synthetic samples are in public/sample-reports.
        </small>
        {message && <p className="message">{message}</p>}
      </section>
      <section className="card">
        <h2>2. Uploaded reports</h2>
        {!reports.length ? (
          <p>No reports uploaded yet.</p>
        ) : (
          reports.map((r) => (
            <div className="report" key={r.id}>
              <div className="reportHead">
                <b>{r.date || "Unknown date"}</b>
                <span>{r.fileName}</span>
                <span>{r.tests.length} tests</span>
              </div>
              {r.tests.map((t, i) => (
                <div className="test" key={i}>
                  <span>{t.name}</span>
                  <span>
                    {t.value ?? "—"} {t.unit || ""}
                  </span>
                  <span>{t.referenceRange || "No range"}</span>
                  <span className={t.status === "out_of_range" ? "bad" : ""}>
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          ))
        )}
      </section>
      <section className="card">
        <h2>3. Ask the agent</h2>
        <form onSubmit={ask}>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder='Try: "How has my HbA1c changed across reports?"'
          />
          <button disabled={loading}>{loading ? "Thinking..." : "Ask"}</button>
        </form>
        {tool && (
          <div className="tool">
            <b>Selected tool:</b> {tool.tool}
            <pre>{JSON.stringify(toolArgs, null, 2)}</pre>
          </div>
        )}
        {answer && (
          <div className="answer">
            <b>Answer</b>
            <p>{answer}</p>
            {data?.trend && (
              <details>
                <summary>Deterministic calculation</summary>
                <pre>{JSON.stringify(data.trend, null, 2)}</pre>
              </details>
            )}
          </div>
        )}
      </section>
      <section className="card">
        <h2>4. Correction flow</h2>
        <p className="muted">
          Correct an extracted value; later queries use the corrected value.
        </p>
        {reports.map((r) =>
          r.tests.map((t, i) => (
            <Correction key={r.id + i} report={r} test={t} onSave={correct} />
          )),
        )}
      </section>
      <footer>
        Informational demo only. No diagnosis, treatment, medication, dosage or
        exact health-risk predictions.
      </footer>
    </main>
  );
}
function Correction({ report, test, onSave }) {
  const [v, setV] = useState(String(test.value ?? ""));
  return (
    <div className="correction">
      <span>
        {report.date} — {test.name}
      </span>
      <input value={v} onChange={(e) => setV(e.target.value)} />
      <button onClick={() => onSave(report.id, test.name, v)}>Correct</button>
    </div>
  );
}
