import { useState, useEffect, useRef } from "react";
import "./App.css";
import Admin from "./Admin.jsx";
import Ats from "./Ats.jsx";

const API = "http://127.0.0.1:8000";
const STAGES = ["Applied", "Online test", "Interview", "Offer"];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [percentage, setPercentage] = useState("");
  const [backlogs, setBacklogs] = useState("0");

  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [me, setMe] = useState(null);
  const [prof, setProf] = useState(null);
  const [tab, setTab] = useState("home");
  const [msg, setMsg] = useState("");

  // Announcement states
  const [announcements, setAnnouncements] = useState([]);
  const [comments, setComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [replyInputs, setReplyInputs] = useState({});
  const [replies, setReplies] = useState({});
  const [openReplies, setOpenReplies] = useState({});

  // Interview state
  const [interviews, setInterviews] = useState([]);

  // Assessment states
  const [assessments, setAssessments] = useState([]);
  const [studentResults, setStudentResults] = useState([]);
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [timerStarted, setTimerStarted] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [startingAssessment, setStartingAssessment] = useState(false);

  // Prevent duplicate assessment submissions
  const submitLockRef = useRef(false);

  const auth = { Authorization: `Bearer ${token}` };

  async function loginWith(em, pw) {
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: em,
          password: pw,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const error = Array.isArray(data.detail)
          ? data.detail.map(e => `${e.loc.join(".")}: ${e.msg}`).join(", ")
          : data.detail || "Login failed";

        setMsg(error);
        return;
      }

      localStorage.setItem("token", data.access_token);
      setToken(data.access_token);
    } catch {
      setMsg("Cannot connect to backend. Check the server.");
    }
  }

  async function login() {
    setMsg("");
    await loginWith(email, password);
  }

  async function signup() {
    try {
      setMsg("");

      const res = await fetch(`${API}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          percentage: Number(percentage),
          backlogs: Number(backlogs),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        return setMsg(
          typeof data.detail === "string"
            ? data.detail
            : "Check your details"
        );
      }

      await loginWith(email, password);
    } catch {
      setMsg("Cannot connect to backend.");
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
    setMe(null);
    setJobs([]);
    setApps([]);
    setAnnouncements([]);
    setComments({});
    setReplies({});
    setInterviews([]);
    setAssessments([]);
    setStudentResults([]);
    setActiveAssessment(null);
    setQuestions([]);
    setAttemptId(null);
    setAnswers({});
    setAssessmentResult(null);
    setRemainingSeconds(0);
    setTimerStarted(false);
    setSubmitting(false);
    setStartingAssessment(false);
    submitLockRef.current = false;
    setProf(null);
    setTab("home");
    setMsg("");
  }

  // Load announcements
  async function loadAnnouncements() {
    try {
      const res = await fetch(`${API}/announcements`, {
        headers: auth,
      });

      if (!res.ok) {
        setMsg("Could not load announcements.");
        return;
      }

      const data = await res.json();
      setAnnouncements(data);

      const commentResults = await Promise.all(
        data.map(async announcement => {
          const response = await fetch(
            `${API}/announcements/${announcement.id}/comments`,
            { headers: auth }
          );

          if (!response.ok) {
            return [announcement.id, []];
          }

          return [announcement.id, await response.json()];
        })
      );

      const commentMap = {};
      commentResults.forEach(([id, list]) => {
        commentMap[id] = list;
      });

      setComments(commentMap);
    } catch {
      setMsg("Could not connect to announcements.");
    }
  }

  // Load interviews
  async function loadInterviews() {
    try {
      const res = await fetch(`${API}/interviews`, {
        headers: auth,
      });

      if (!res.ok) {
        setMsg("Could not load interviews.");
        return;
      }

      setInterviews(await res.json());
    } catch {
      setMsg("Could not connect to interviews.");
    }
  }

  // Load assessments
  async function loadAssessments() {
    try {
      const res = await fetch(`${API}/assessments`, {
        headers: auth,
      });

      if (!res.ok) {
        setMsg("Could not load assessments.");
        return;
      }

      setAssessments(await res.json());
    } catch {
      setMsg("Could not connect to assessments.");
    }
  }

  // Load student's previous assessment results
  async function loadStudentResults() {
    try {
      const res = await fetch(`${API}/assessments/results`, {
        headers: auth,
      });

      if (res.ok) {
        setStudentResults(await res.json());
      }
    } catch {
      setMsg("Could not load assessment results.");
    }
  }

  // Load comments for one announcement
  async function loadComments(announcementId) {
    try {
      const res = await fetch(
        `${API}/announcements/${announcementId}/comments`,
        { headers: auth }
      );

      if (res.ok) {
        const data = await res.json();

        setComments(prev => ({
          ...prev,
          [announcementId]: data,
        }));
      }
    } catch {
      setMsg("Could not load comments.");
    }
  }

  // Add comment
  async function addComment(announcementId) {
    const content = (commentInputs[announcementId] || "").trim();

    if (!content) {
      setMsg("Please enter a comment.");
      return;
    }

    try {
      const res = await fetch(
        `${API}/announcements/${announcementId}/comments`,
        {
          method: "POST",
          headers: {
            ...auth,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMsg(data.detail || "Could not add comment.");
        return;
      }

      setCommentInputs(prev => ({
        ...prev,
        [announcementId]: "",
      }));

      setMsg("Comment added successfully.");
      await loadComments(announcementId);
    } catch {
      setMsg("Could not connect to backend.");
    }
  }

  // Like or unlike comment
  async function toggleLike(commentId, announcementId) {
    try {
      const res = await fetch(
        `${API}/announcements/comments/${commentId}/like`,
        {
          method: "POST",
          headers: auth,
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMsg(data.detail || "Could not update like.");
        return;
      }

      await loadComments(announcementId);
    } catch {
      setMsg("Could not connect to backend.");
    }
  }

  // Load replies
  async function loadReplies(commentId) {
    try {
      const res = await fetch(
        `${API}/announcements/comments/${commentId}/replies`,
        { headers: auth }
      );

      if (!res.ok) return;

      const data = await res.json();

      setReplies(prev => ({
        ...prev,
        [commentId]: data,
      }));
    } catch {
      setMsg("Could not load replies.");
    }
  }

  // Show or hide replies
  async function toggleReplies(commentId) {
    const isOpen = !!openReplies[commentId];

    setOpenReplies(prev => ({
      ...prev,
      [commentId]: !isOpen,
    }));

    if (!isOpen) {
      await loadReplies(commentId);
    }
  }

  // Add reply
  async function addReply(commentId, announcementId) {
    const content = (replyInputs[commentId] || "").trim();

    if (!content) {
      setMsg("Please enter a reply.");
      return;
    }

    try {
      const res = await fetch(
        `${API}/announcements/comments/${commentId}/replies`,
        {
          method: "POST",
          headers: {
            ...auth,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMsg(data.detail || "Could not add reply.");
        return;
      }

      setReplyInputs(prev => ({
        ...prev,
        [commentId]: "",
      }));

      setMsg("Reply added successfully.");

      await loadReplies(commentId);
      await loadComments(announcementId);
    } catch {
      setMsg("Could not connect to backend.");
    }
  }

  // Start an assessment
  async function startAssessment(assessment) {
    if (startingAssessment) return;

    setStartingAssessment(true);
    setMsg("");
    setAssessmentResult(null);
    setAnswers({});
    setQuestions([]);
    setAttemptId(null);
    setTimerStarted(false);
    setRemainingSeconds(0);
    setActiveAssessment(null);
    submitLockRef.current = false;

    try {
      const startRes = await fetch(
        `${API}/assessments/${assessment.id}/start`,
        {
          method: "POST",
          headers: auth,
        }
      );

      const startData = await startRes.json();

      if (!startRes.ok) {
        setMsg(startData.detail || "Could not start assessment.");
        return;
      }

      const questionRes = await fetch(
        `${API}/assessments/${assessment.id}/questions`,
        { headers: auth }
      );

      const questionData = await questionRes.json();

      if (!questionRes.ok) {
        setMsg(questionData.detail || "Could not load questions.");
        return;
      }

      if (!Array.isArray(questionData) || questionData.length === 0) {
        setMsg("This assessment has no questions yet.");
        return;
      }

      // Use remaining time calculated by the backend.
      // This avoids timezone errors from parsing started_at in the browser.
      let seconds = Number(startData.remaining_seconds);

      // Compatibility fallback for an older backend response.
      if (!Number.isFinite(seconds)) {
        const duration = Number(assessment.duration_minutes || 60);
        seconds = duration * 60;

        if (startData.started_at) {
          const rawStartedAt = startData.started_at;
          const hasTimezone = /Z$|[+-]\d{2}:\d{2}$/.test(rawStartedAt);

          const startedAt = new Date(
            hasTimezone ? rawStartedAt : `${rawStartedAt}Z`
          ).getTime();

          if (!Number.isNaN(startedAt)) {
            const elapsed = Math.floor(
              (Date.now() - startedAt) / 1000
            );

            seconds = Math.max(0, duration * 60 - elapsed);
          }
        }
      }

      seconds = Math.floor(seconds);

      if (seconds <= 0) {
        setMsg("The assessment time has expired.");
        return;
      }

      // Prepare the assessment before enabling the timer
      setActiveAssessment(assessment);
      setQuestions(questionData);
      setRemainingSeconds(seconds);

      // Set attempt and enable timer after questions are ready
      setAttemptId(startData.attempt_id);
      setTimerStarted(true);

      setTab("assessments");
      setMsg("Assessment started. Good luck!");
    } catch {
      setMsg("Could not connect to the assessment server.");
    } finally {
      setStartingAssessment(false);
    }
  }

  // Submit assessment answers
  async function submitAssessment() {
    if (!attemptId || submitLockRef.current) return;

    submitLockRef.current = true;
    setSubmitting(true);
    setMsg("");

    const submittedAnswers = questions
      .filter(q => answers[q.id])
      .map(q => ({
        question_id: q.id,
        selected_option: answers[q.id],
      }));

    try {
      const res = await fetch(
        `${API}/assessments/attempts/${attemptId}/submit`,
        {
          method: "POST",
          headers: {
            ...auth,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            answers: submittedAnswers,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setTimerStarted(false);
        setMsg(data.detail || "Could not submit assessment.");
        return;
      }

      setAssessmentResult(data);
      setTimerStarted(false);
      setAttemptId(null);
      setRemainingSeconds(0);

      setMsg("Assessment submitted successfully!");

      await loadStudentResults();
    } catch {
      setTimerStarted(false);
      setMsg("Could not connect to the assessment server. Please try submitting again.");
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  // Countdown timer
  useEffect(() => {
    if (!attemptId || !timerStarted || remainingSeconds <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds(prev => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [attemptId, timerStarted]);

  // Automatically submit when the timer reaches zero
  useEffect(() => {
    if (
      attemptId &&
      timerStarted &&
      remainingSeconds <= 0 &&
      !submitting &&
      !submitLockRef.current
    ) {
      submitAssessment();
    }
  }, [
    attemptId,
    timerStarted,
    remainingSeconds,
    submitting,
  ]);

  // Format countdown
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  async function loadAll() {
    try {
      const m = await fetch(`${API}/auth/me`, {
        headers: auth,
      });

      if (!m.ok) {
        logout();
        return;
      }

      const meData = await m.json();
      setMe(meData);

      setProf({
        linkedin_url: meData.linkedin_url || "",
        instagram_url: meData.instagram_url || "",
        show_linkedin: meData.show_linkedin ?? false,
        show_instagram: meData.show_instagram ?? false,
      });

      if (meData.role === "admin" || meData.role === "recruiter") {
        return;
      }

      const j = await fetch(`${API}/jobs`, {
        headers: auth,
      });

      if (j.ok) {
        setJobs(await j.json());
      }

      const a = await fetch(`${API}/applications/me`, {
        headers: auth,
      });

      if (a.ok) {
        setApps(await a.json());
      }

      await loadAnnouncements();
      await loadInterviews();
      await loadAssessments();
      await loadStudentResults();
    } catch {
      setMsg("Could not load dashboard.");
    }
  }

  async function apply(id) {
    try {
      const res = await fetch(`${API}/jobs/${id}/apply`, {
        method: "POST",
        headers: auth,
      });

      const data = await res.json();

      setMsg(
        res.ok
          ? "Application sent"
          : [].concat(data.detail).join(", ")
      );

      await loadAll();
    } catch {
      setMsg("Could not apply.");
    }
  }

  async function saveProfile() {
    try {
      const res = await fetch(`${API}/auth/profile`, {
        method: "PUT",
        headers: {
          ...auth,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(prof),
      });

      setMsg(
        res.ok
          ? "Profile saved"
          : "Could not save profile"
      );
    } catch {
      setMsg("Could not connect to backend.");
    }
  }

  useEffect(() => {
    if (token) {
      loadAll();
    }
  }, [token]);

  // Login page
  if (!token) {
    return (
      <div className="page">
        <h1>
          <span className="brand">Place</span>Me
        </h1>

        <div className="card">
          <h2>
            {mode === "login"
              ? "Student login"
              : "Create your account"}
          </h2>

          {mode === "signup" && (
            <>
              <input
                placeholder="Full name"
                value={name}
                onChange={e => setName(e.target.value)}
              />

              <input
                type="number"
                placeholder="Your percentage"
                value={percentage}
                onChange={e => setPercentage(e.target.value)}
              />

              <input
                type="number"
                placeholder="Number of backlogs"
                value={backlogs}
                onChange={e => setBacklogs(e.target.value)}
              />
            </>
          )}

          <input
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />

          <input
            placeholder="Password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />

          <button
            className="btn"
            onClick={mode === "login" ? login : signup}
          >
            {mode === "login" ? "Log in" : "Sign up"}
          </button>

          {msg && <p className="error">{msg}</p>}

          <button
            className="link"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setMsg("");
            }}
          >
            {mode === "login"
              ? "New student? Create an account"
              : "Already registered? Log in"}
          </button>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="page">
        <p>Loading...</p>
      </div>
    );
  }

  // Admin dashboard
  if (me.role === "admin" || me.role === "recruiter") {
    return <Admin token={token} logout={logout} />;
  }

  // Student dashboard
  return (
    <div className="page">
      <div className="row">
        <h1>
          <span className="brand">Place</span>Me
        </h1>

        <button className="ghost" onClick={logout}>
          Log out
        </button>
      </div>

      {/* Navigation */}
      <div className="tabs">
        <button
          className={tab === "home" ? "tab on" : "tab"}
          onClick={() => {
            setTab("home");
            loadAnnouncements();
          }}
        >
          Home
        </button>

        <button
          className={tab === "jobs" ? "tab on" : "tab"}
          onClick={() => setTab("jobs")}
        >
          Jobs
        </button>

        <button
          className={tab === "apps" ? "tab on" : "tab"}
          onClick={() => setTab("apps")}
        >
          Applications ({apps.length})
        </button>

        <button
          className={tab === "interviews" ? "tab on" : "tab"}
          onClick={() => {
            setTab("interviews");
            loadInterviews();
          }}
        >
          Interviews ({interviews.length})
        </button>

        <button
          className={tab === "assessments" ? "tab on" : "tab"}
          onClick={() => {
            setTab("assessments");
            loadAssessments();
            loadStudentResults();
          }}
        >
          Assessments ({assessments.length})
        </button>

        <button
          className={tab === "profile" ? "tab on" : "tab"}
          onClick={() => setTab("profile")}
        >
          Profile
        </button>

        <button
          className={tab === "ats" ? "tab on" : "tab"}
          onClick={() => setTab("ats")}
        >
          Resume
        </button>
      </div>

      {msg && <p className="note">{msg}</p>}

      {/* HOME - ANNOUNCEMENTS */}
      {tab === "home" && (
        <div>
          <h2>Placement Announcements</h2>

          <button
            className="ghost"
            onClick={loadAnnouncements}
          >
            Refresh announcements
          </button>

          {announcements.length === 0 && (
            <div className="card">
              <p>No announcements available yet.</p>
            </div>
          )}

          {announcements.map(a => (
            <div className="card" key={a.id}>
              <h2>{a.title}</h2>

              <p className="mut">
                {new Date(a.created_at).toLocaleString()}
              </p>

              <p style={{ whiteSpace: "pre-wrap" }}>
                {a.content}
              </p>

              <hr />

              <h3>
                Comments ({(comments[a.id] || []).length})
              </h3>

              {(comments[a.id] || []).map(c => (
                <div
                  key={c.id}
                  style={{
                    border: "1px solid #ddd",
                    borderRadius: 10,
                    padding: 12,
                    marginBottom: 12,
                  }}
                >
                  <strong>{c.student_name}</strong>

                  <p>{c.content}</p>

                  <button
                    className="ghost"
                    onClick={() => toggleLike(c.id, a.id)}
                  >
                    👍 Like ({c.likes})
                  </button>

                  <button
                    className="ghost"
                    onClick={() => toggleReplies(c.id)}
                  >
                    {openReplies[c.id]
                      ? "Hide replies"
                      : "View replies"}
                  </button>

                  {openReplies[c.id] && (
                    <div style={{ marginTop: 12 }}>
                      {(replies[c.id] || []).map(r => (
                        <div
                          key={r.id}
                          style={{
                            padding: 8,
                            marginBottom: 6,
                            background: "#f3f5f8",
                            borderRadius: 8,
                          }}
                        >
                          <strong>{r.student_name}</strong>
                          <p>{r.content}</p>
                        </div>
                      ))}

                      <input
                        placeholder="Write a reply..."
                        value={replyInputs[c.id] || ""}
                        onChange={e =>
                          setReplyInputs(prev => ({
                            ...prev,
                            [c.id]: e.target.value,
                          }))
                        }
                      />

                      <button
                        className="btn"
                        onClick={() => addReply(c.id, a.id)}
                      >
                        Send Reply
                      </button>
                    </div>
                  )}
                </div>
              ))}

              <input
                placeholder="Write a comment..."
                value={commentInputs[a.id] || ""}
                onChange={e =>
                  setCommentInputs(prev => ({
                    ...prev,
                    [a.id]: e.target.value,
                  }))
                }
              />

              <button
                className="btn"
                onClick={() => addComment(a.id)}
              >
                Post Comment
              </button>
            </div>
          ))}
        </div>
      )}

      {/* INTERVIEWS */}
      {tab === "interviews" && (
        <div>
          <div className="row">
            <h2>My Interviews</h2>

            <button
              className="ghost"
              onClick={loadInterviews}
            >
              Refresh
            </button>
          </div>

          {interviews.length === 0 ? (
            <div className="card">
              <p>No interviews scheduled yet.</p>
            </div>
          ) : (
            interviews.map(i => (
              <div className="card" key={i.id}>
                <h2>{i.title}</h2>

                <p className="mut">
                  Company: {i.company}
                </p>

                <p>
                  <b>Date and time:</b>{" "}
                  {new Date(i.interview_date).toLocaleString()}
                </p>

                <p>
                  <b>Venue:</b>{" "}
                  {i.venue || "Not specified"}
                </p>

                {i.meeting_link && (
                  <p>
                    <b>Meeting link:</b>{" "}
                    <a
                      href={i.meeting_link}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Join interview
                    </a>
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ASSESSMENTS */}
      {tab === "assessments" && (
        <div>
          {!activeAssessment && !assessmentResult && (
            <>
              <div className="row">
                <h2>My Assessments</h2>

                <button
                  className="ghost"
                  onClick={() => {
                    loadAssessments();
                    loadStudentResults();
                  }}
                >
                  Refresh
                </button>
              </div>

              {assessments.length === 0 ? (
                <div className="card">
                  <p>No assessments scheduled yet.</p>
                </div>
              ) : (
                assessments.map(a => (
                  <div className="card" key={a.id}>
                    <h2>{a.title}</h2>

                    <p className="mut">
                      {a.assessment_type}
                    </p>

                    {a.description && (
                      <p style={{ whiteSpace: "pre-wrap" }}>
                        {a.description}
                      </p>
                    )}

                    <p>
                      <b>Date and time:</b>{" "}
                      {new Date(a.assessment_date).toLocaleString()}
                    </p>

                    <p>
                      <b>Duration:</b>{" "}
                      {a.duration_minutes} minutes
                    </p>

                    <button
                      className="btn"
                      disabled={startingAssessment}
                      onClick={() => startAssessment(a)}
                    >
                      {startingAssessment
                        ? "Starting..."
                        : "Start Assessment"}
                    </button>

                    {a.link && (
                      <p>
                        <b>Additional link:</b>{" "}
                        <a
                          href={a.link}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open link
                        </a>
                      </p>
                    )}
                  </div>
                ))
              )}

              {/* Previous results */}
              <div className="card">
                <div className="row">
                  <h2>My Assessment Results</h2>

                  <button
                    className="ghost"
                    onClick={loadStudentResults}
                  >
                    Refresh results
                  </button>
                </div>

                {studentResults.length === 0 ? (
                  <p className="mut">
                    No submitted results yet.
                  </p>
                ) : (
                  studentResults.map((r, index) => (
                    <div
                      className="applicant"
                      key={r.attempt_id || index}
                    >
                      <h3>
                        {r.assessment_title || "Assessment"}
                      </h3>

                      <p>
                        <b>Score:</b> {r.score}/{r.total_marks}
                      </p>

                      {r.submitted_at && (
                        <p className="mut">
                          Submitted:{" "}
                          {new Date(r.submitted_at).toLocaleString()}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* Active assessment */}
          {activeAssessment && !assessmentResult && (
            <div className="card">
              <div className="row">
                <h2>{activeAssessment.title}</h2>

                <span
                  className="tag hot"
                  style={{
                    fontSize: "18px",
                    padding: "10px 14px",
                  }}
                >
                  {formatTime(remainingSeconds)}
                </span>
              </div>

              <p className="mut">
                Answer the questions and submit before the timer ends.
              </p>

              <p>
                <b>Total questions:</b> {questions.length}
              </p>

              <hr />

              {questions.map((q, index) => (
                <div
                  className="applicant"
                  key={q.id}
                  style={{ marginBottom: 18 }}
                >
                  <h3>
                    {index + 1}. {q.question}
                  </h3>

                  <p className="mut">
                    Marks: {q.marks}
                  </p>

                  {["A", "B", "C", "D"].map(option => {
                    const optionKey = `option_${option.toLowerCase()}`;

                    return (
                      <label
                        key={option}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: 10,
                          marginBottom: 8,
                          border: "1px solid #ddd",
                          borderRadius: 8,
                          cursor: "pointer",
                          background:
                            answers[q.id] === option
                              ? "#eaf2ff"
                              : "transparent",
                        }}
                      >
                        <input
                          type="radio"
                          name={`question-${q.id}`}
                          value={option}
                          checked={answers[q.id] === option}
                          disabled={submitting}
                          onChange={() =>
                            setAnswers(prev => ({
                              ...prev,
                              [q.id]: option,
                            }))
                          }
                        />

                        <span>
                          <b>{option}.</b> {q[optionKey]}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ))}

              <p className="mut">
                Answered: {Object.keys(answers).length} / {questions.length}
              </p>

              <button
                className="btn"
                disabled={submitting || !attemptId}
                onClick={() => {
                  if (
                    window.confirm(
                      "Are you sure you want to submit this assessment?"
                    )
                  ) {
                    submitAssessment();
                  }
                }}
              >
                {submitting ? "Submitting..." : "Submit Assessment"}
              </button>
            </div>
          )}

          {/* Assessment result */}
          {assessmentResult && (
            <div className="card">
              <h2>Assessment Completed</h2>

              <p>
                Assessment:{" "}
                {activeAssessment?.title || "Assessment"}
              </p>

              <h1 style={{ margin: "20px 0" }}>
                {assessmentResult.score ?? 0}
                {" / "}
                {assessmentResult.total_marks ?? 0}
              </h1>

              <p className="mut">
                Your answers have been submitted and evaluated.
              </p>

              <button
                className="btn"
                onClick={() => {
                  setActiveAssessment(null);
                  setAssessmentResult(null);
                  setQuestions([]);
                  setAnswers({});
                  setAttemptId(null);
                  setRemainingSeconds(0);
                  setTimerStarted(false);
                  submitLockRef.current = false;
                  loadAssessments();
                  loadStudentResults();
                }}
              >
                Back to Assessments
              </button>
            </div>
          )}
        </div>
      )}

      {/* JOBS */}
      {tab === "jobs" && (
        <>
          {jobs.length === 0 && <p>No jobs yet.</p>}

          {jobs.map(j => (
            <div className="card" key={j.id}>
              <div className="row">
                <h2>{j.title}</h2>

                {j.applied ? (
                  <span className="tag ok">Applied</span>
                ) : j.eligible ? (
                  <span className="tag ok">Eligible</span>
                ) : (
                  <span className="tag bad">Not eligible</span>
                )}
              </div>

              <p className="mut">
                {j.company} · {j.location} · {j.pay}
              </p>

              {(j.reasons || []).map(r => (
                <p className="mut" key={r}>
                  • {r}
                </p>
              ))}

              {!j.applied && (
                <button
                  className="btn"
                  disabled={!j.eligible}
                  onClick={() => apply(j.id)}
                >
                  Apply
                </button>
              )}
            </div>
          ))}
        </>
      )}

      {/* APPLICATIONS */}
      {tab === "apps" && (
        <>
          {apps.length === 0 && (
            <p>You have not applied to any job yet.</p>
          )}

          {apps.map(a => {
            const step = STAGES.indexOf(a.stage);

            return (
              <div className="card" key={a.application_id}>
                <div className="row">
                  <h2>{a.job}</h2>

                  <span
                    className={
                      a.stage === "Rejected"
                        ? "tag bad"
                        : "tag hot"
                    }
                  >
                    {a.stage}
                  </span>
                </div>

                <p className="mut">{a.company}</p>

                <div className="steps">
                  {STAGES.map((s, i) => (
                    <span
                      key={s}
                      className={
                        i < step
                          ? "on"
                          : i === step
                          ? "cur"
                          : ""
                      }
                    />
                  ))}
                </div>

                <p className="mut">
                  {STAGES.join(" → ")}
                </p>
              </div>
            );
          })}
        </>
      )}

      {/* RESUME */}
      {tab === "ats" && <Ats token={token} />}

      {/* PROFILE */}
      {tab === "profile" && prof && (
        <div className="card">
          <h2>{me.name}</h2>

          <p className="mut">
            {me.email} · {me.percentage}% · {me.backlogs} backlogs
          </p>

          <h2 style={{ marginTop: 14 }}>
            Social profiles
          </h2>

          <input
            placeholder="LinkedIn profile link"
            value={prof.linkedin_url}
            onChange={e =>
              setProf({
                ...prof,
                linkedin_url: e.target.value,
              })
            }
          />

          <input
            placeholder="Instagram profile link"
            value={prof.instagram_url}
            onChange={e =>
              setProf({
                ...prof,
                instagram_url: e.target.value,
              })
            }
          />

          <label className="check">
            <input
              type="checkbox"
              checked={prof.show_linkedin}
              onChange={e =>
                setProf({
                  ...prof,
                  show_linkedin: e.target.checked,
                })
              }
            />
            Show LinkedIn to companies
          </label>

          <label className="check">
            <input
              type="checkbox"
              checked={prof.show_instagram}
              onChange={e =>
                setProf({
                  ...prof,
                  show_instagram: e.target.checked,
                })
              }
            />
            Show Instagram to companies
          </label>

          <button className="btn" onClick={saveProfile}>
            Save profile
          </button>
        </div>
      )}
    </div>
  );
}