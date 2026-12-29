import { useState } from "react";

const API = "http://127.0.0.1:8000";

export default function Ats({ token }) {
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [result, setResult] = useState(null);

  async function check() {
    const res = await fetch(`${API}/ats/check`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ resume, job_description: jd }),
    });
    if (res.ok) setResult(await res.json());
  }

  return (
    <div className="card">
      <h2>Resume match check</h2>
      <p className="mut">Paste your resume text and the job description.</p>
      <textarea placeholder="Paste your resume text" value={resume} onChange={(e) => setResume(e.target.value)} />
      <textarea placeholder="Paste the job description" value={jd} onChange={(e) => setJd(e.target.value)} />
      <button className="btn" onClick={check}>Check my score</button>
      {result && (
        <div style={{ marginTop: 14 }}>
          <h2>{result.score}% match</h2>
          <div className="bar"><i style={{ width: `${result.score}%` }} /></div>
          <p className="mut">Found: {result.found.join(", ") || "none"}</p>
          <p><b>Add these if true for you:</b> {result.missing.join(", ") || "nothing, great match"}</p>
        </div>
      )}
    </div>
  );
}