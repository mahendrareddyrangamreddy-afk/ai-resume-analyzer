import { useState } from "react";
import "./App.css";

interface SectionQuality {
  score: number;
  feedback: string;
}

type SectionKey = "summary" | "experience" | "skills" | "projects";

interface AnalysisResult {
  matchScore: number;
  resumeScore: number;
  keywordMatch: {
    matched: string[];
    missing: string[];
  };
  sectionsQuality: Record<SectionKey, SectionQuality>;
  atsIssues: string[];
  overallFeedback: string;
  llmSuggestions?: string | null;
  suggestedResume?: string | null;
  suggestedResumePages?: string[] | null;
}

type ViewMode = "form" | "results";

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>("form");

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] || null;
    setFile(selected);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    // Keep previous result so user can go back and compare if they want.

    if (!file) {
      setError("Please upload a resume (PDF or DOCX).");
      return;
    }
    if (!jobDescription.trim()) {
      setError("Please paste a job description.");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("jobDescription", jobDescription);

      const baseUrl =
        import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

      const response = await fetch(`${baseUrl}/api/analyze`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to analyze resume.");
      }

      const data = (await response.json()) as AnalysisResult;
      setResult(data);
      setView("results");
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>AI Resume Analyzer</h1>
        <p>
          Upload your resume and paste a job description to see how well you
          match and get improvement suggestions.
        </p>
      </header>

      <main className="app-main">
        {view === "form" && (
          <section className="single-panel">
          <div className="card input-card">
            <h2>1. Upload Resume & Job Description</h2>
            <form onSubmit={handleSubmit} className="analyze-form">
              <div className="form-row">
                <label htmlFor="resume">Resume (PDF or DOCX)</label>
                <input
                  id="resume"
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleFileChange}
                />
              </div>

              <div className="form-row">
                <label htmlFor="jd">Job Description</label>
                <textarea
                  id="jd"
                  rows={8}
                  placeholder="Paste the job description here..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              {error && <div className="error-banner">{error}</div>}

              <button
                type="submit"
                className="primary-button"
                disabled={loading}
              >
                {loading ? "Analyzing..." : "Analyze Resume"}
              </button>
            </form>
          </div>
        </section>
        )}

        {view === "results" && (
          <section className="single-panel">
            <div className="card nav-card">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setView("form")}
              >
                ← Back to edit resume & job description
              </button>
            </div>

            {!result && (
              <div className="card placeholder-card">
                <h2>No analysis yet</h2>
                <p>Go back, upload a resume, and run an analysis.</p>
              </div>
            )}

            {result && (
            <section className="results-grid">
              <div className="card score-card">
                <h2>Match Overview</h2>
                <div className="score-row">
                  <div className="score-item">
                    <span className="score-label">Job Match</span>
                    <span className="score-value">{result.matchScore}%</span>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${result.matchScore}%` }}
                      />
                    </div>
                  </div>
                  <div className="score-item">
                    <span className="score-label">Resume Quality</span>
                    <span className="score-value">{result.resumeScore}%</span>
                    <div className="progress-bar">
                      <div
                        className="progress-fill secondary"
                        style={{ width: `${result.resumeScore}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="card keywords-card">
                <h2>Keyword Match</h2>
                <div className="keywords-section">
                  <h3>Matched Keywords</h3>
                  <div className="chips">
                    {result.keywordMatch.matched.length === 0 && (
                      <span className="chip muted">No matches detected.</span>
                    )}
                    {result.keywordMatch.matched.map((k) => (
                      <span key={`matched-${k}`} className="chip chip-match">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="keywords-section">
                  <h3>Missing Keywords</h3>
                  <div className="chips">
                    {result.keywordMatch.missing.length === 0 && (
                      <span className="chip success">
                        Great! No obvious missing keywords.
                      </span>
                    )}
                    {result.keywordMatch.missing.map((k) => (
                      <span key={`missing-${k}`} className="chip chip-missing">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="card sections-card">
                <h2>Section Quality</h2>
                <div className="sections-grid">
                  {(Object.keys(result.sectionsQuality) as SectionKey[]).map(
                    (key) => {
                      const section = result.sectionsQuality[key];
                      const title =
                        key.charAt(0).toUpperCase() +
                        key.slice(1).toLowerCase();
                      return (
                        <div key={key} className="section-item">
                          <div className="section-header">
                            <span className="section-title">{title}</span>
                            <span className="section-score">
                              {section.score}%
                            </span>
                          </div>
                          <p className="section-feedback">{section.feedback}</p>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="card ats-card">
                <h2>ATS & Formatting</h2>
                {result.atsIssues.length === 0 ? (
                  <p>
                    No major ATS issues detected. Your resume structure looks
                    generally scanner-friendly.
                  </p>
                ) : (
                  <ul className="ats-list">
                    {result.atsIssues.map((issue, index) => (
                      <li key={index}>{issue}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="card feedback-card">
                <h2>Overall Suggestions</h2>
                <p>{result.overallFeedback}</p>
                {result.llmSuggestions && (
                  <p className="llm-suggestions">{result.llmSuggestions}</p>
                )}
              </div>

              {(result.suggestedResume || result.suggestedResumePages) && (
                <div className="card resume-card">
                  <h2>Suggested Improved Resume</h2>
                  <p>You can copy this into Word/Docs and adjust details.</p>
                  <div className="resume-page">
                    <pre className="resume-text">
{`${
  result.suggestedResume ??
  (result.suggestedResumePages
    ? result.suggestedResumePages.join("\n\n")
    : "")
}`}
                    </pre>
                  </div>
                </div>
              )}
            </section>
            )}
          </section>
        )}
      </main>

      <footer className="app-footer">
        <small>
          This tool provides guidance only. Always keep your resume truthful and
          accurate.
        </small>
      </footer>
    </div>
  );
}

export default App;
