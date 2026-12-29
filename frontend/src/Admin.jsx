import { useState, useEffect } from "react";

const API = "http://127.0.0.1:8000";

const STAGES = [
  "Applied",
  "Online test",
  "Interview",
  "Offer",
  "Rejected"
];

const MENU = [
  { name: "Dashboard", icon: "⌂" },
  { name: "Announcements", icon: "📢" },
  { name: "Students", icon: "👨‍🎓" },
  { name: "Interviews", icon: "📅" },
  { name: "Assessments", icon: "📝" },
  { name: "Results", icon: "📊" },
  { name: "Jobs", icon: "💼" }
];

export default function Admin({ token, logout }) {
  const auth = { Authorization: `Bearer ${token}` };

  const [jobs, setJobs] = useState([]);
  const [students, setStudents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [results, setResults] = useState([]);

  const [selected, setSelected] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [msg, setMsg] = useState("");
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [isDeletingStudents, setIsDeletingStudents] = useState(false);
  const [activeTab, setActiveTab] = useState("Dashboard");

  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    content: ""
  });

  const [form, setForm] = useState({
    title: "",
    company: "",
    location: "",
    pay: "",
    min_percentage: 0,
    max_backlogs: 0,
    deadline: ""
  });

  const [interviewForm, setInterviewForm] = useState({
    title: "",
    company: "",
    interview_date: "",
    venue: "",
    meeting_link: "",
    student_id: "",
    job_id: ""
  });

  const [assessmentForm, setAssessmentForm] = useState({
    title: "",
    description: "",
    assessment_type: "Online Test",
    assessment_date: "",
    duration_minutes: 60,
    link: ""
  });

  const [questionAssessment, setQuestionAssessment] = useState("");

  const [questionForm, setQuestionForm] = useState({
    question: "",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_option: "A",
    marks: 1
  });

  function set(key, value) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  async function loadJobs() {
    try {
      const res = await fetch(`${API}/jobs`, { headers: auth });
      if (res.ok) setJobs(await res.json());
    } catch {
      setMsg("Could not load jobs.");
    }
  }

  async function loadStudents() {
    setLoadingStudents(true);

    try {
      const res = await fetch(`${API}/students`, { headers: auth });

      if (res.ok) {
        setStudents(await res.json());
      } else {
        setMsg("Could not load registered students.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    } finally {
      setLoadingStudents(false);
    }
  }

  // DELETE ALL REGISTERED STUDENTS

  async function deleteAllStudents() {
    if (students.length === 0) {
      setMsg("There are no registered students to delete.");
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete all ${students.length} registered students and their associated records? Your Admin account will be kept. This cannot be undone.`
    );

    if (!confirmed) return;

    setIsDeletingStudents(true);
    setMsg("");

    try {
      const res = await fetch(`${API}/students/all`, {
        method: "DELETE",
        headers: auth
      });

      const data = await res.json();

      if (res.ok) {
        setStudents([]);
        setApplicants([]);
        setSelected(null);

        setMsg(
          `${data.deleted_students} students deleted successfully.`
        );

        await loadStudents();
        await loadInterviews();
        await loadResults();
      } else {
        setMsg(data.detail || "Could not delete students.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    } finally {
      setIsDeletingStudents(false);
    }
  }

  async function loadAnnouncements() {
    try {
      const res = await fetch(`${API}/announcements`, {
        headers: auth
      });

      if (res.ok) setAnnouncements(await res.json());
    } catch {
      setMsg("Could not load announcements.");
    }
  }

  async function loadInterviews() {
    try {
      const res = await fetch(`${API}/interviews/admin`, {
        headers: auth
      });

      if (res.ok) {
        setInterviews(await res.json());
      } else {
        setMsg("Could not load interviews.");
      }
    } catch {
      setMsg("Unable to load interviews.");
    }
  }

  async function loadAssessments() {
    try {
      const res = await fetch(`${API}/assessments/admin`, {
        headers: auth
      });

      if (res.ok) {
        setAssessments(await res.json());
      } else {
        setMsg("Could not load assessments.");
      }
    } catch {
      setMsg("Unable to load assessments.");
    }
  }

  async function loadResults() {
    try {
      const res = await fetch(`${API}/assessments/admin/results`, {
        headers: auth
      });

      if (res.ok) {
        setResults(await res.json());
      } else {
        setMsg("Could not load assessment results.");
      }
    } catch {
      setMsg("Unable to load results.");
    }
  }

  // CREATE ASSESSMENT

  async function createAssessment() {
    setMsg("");

    if (
      !assessmentForm.title.trim() ||
      !assessmentForm.assessment_date
    ) {
      setMsg("Assessment title and date/time are required.");
      return;
    }

    const duration = Number(assessmentForm.duration_minutes);

    if (!Number.isInteger(duration) || duration < 1) {
      setMsg("Enter a valid assessment duration.");
      return;
    }

    const body = {
      title: assessmentForm.title.trim(),
      description: assessmentForm.description.trim(),
      assessment_type: assessmentForm.assessment_type,
      assessment_date: new Date(
        assessmentForm.assessment_date
      ).toISOString(),
      duration_minutes: duration,
      link: assessmentForm.link.trim()
    };

    try {
      const res = await fetch(`${API}/assessments`, {
        method: "POST",
        headers: {
          ...auth,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (res.ok) {
        setMsg("Assessment created successfully!");

        setAssessmentForm({
          title: "",
          description: "",
          assessment_type: "Online Test",
          assessment_date: "",
          duration_minutes: 60,
          link: ""
        });

        await loadAssessments();
      } else {
        setMsg(data.detail || "Could not create assessment.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    }
  }

  // ADD MCQ QUESTION

  async function addAssessmentQuestion() {
    setMsg("");

    if (!questionAssessment) {
      setMsg("Please select an assessment.");
      return;
    }

    if (
      !questionForm.question.trim() ||
      !questionForm.option_a.trim() ||
      !questionForm.option_b.trim() ||
      !questionForm.option_c.trim() ||
      !questionForm.option_d.trim()
    ) {
      setMsg("Enter the question and all four options.");
      return;
    }

    const marks = Number(questionForm.marks);

    if (!Number.isInteger(marks) || marks < 1) {
      setMsg("Marks must be a positive whole number.");
      return;
    }

    const body = {
      ...questionForm,
      marks
    };

    try {
      const res = await fetch(
        `${API}/assessments/${questionAssessment}/questions`,
        {
          method: "POST",
          headers: {
            ...auth,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(body)
        }
      );

      const data = await res.json();

      if (res.ok) {
        setMsg("Question added successfully!");

        setQuestionForm({
          question: "",
          option_a: "",
          option_b: "",
          option_c: "",
          option_d: "",
          correct_option: "A",
          marks: 1
        });
      } else {
        setMsg(data.detail || "Could not add question.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    }
  }

  // DELETE ASSESSMENT

  async function deleteAssessment(id) {
    if (!window.confirm("Are you sure you want to delete this assessment?")) {
      return;
    }

    try {
      const res = await fetch(`${API}/assessments/${id}`, {
        method: "DELETE",
        headers: auth
      });

      const data = await res.json();

      if (res.ok) {
        setMsg("Assessment deleted successfully!");

        if (String(questionAssessment) === String(id)) {
          setQuestionAssessment("");
        }

        await loadAssessments();
        await loadResults();
      } else {
        setMsg(data.detail || "Could not delete assessment.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    }
  }

  // ANNOUNCEMENTS

  async function postAnnouncement() {
    setMsg("");

    if (
      !announcementForm.title.trim() ||
      !announcementForm.content.trim()
    ) {
      setMsg("Enter both announcement title and content.");
      return;
    }

    try {
      const res = await fetch(`${API}/announcements`, {
        method: "POST",
        headers: {
          ...auth,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(announcementForm)
      });

      const data = await res.json();

      if (res.ok) {
        setMsg("Announcement published successfully!");
        setAnnouncementForm({ title: "", content: "" });
        await loadAnnouncements();
      } else {
        setMsg(data.detail || "Could not publish announcement.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    }
  }

  // JOB CREATION

  async function postJob() {
    setMsg("");

    const body = {
      ...form,
      min_percentage: Number(form.min_percentage),
      max_backlogs: Number(form.max_backlogs),
      deadline: form.deadline
        ? new Date(form.deadline).toISOString()
        : null
    };

    try {
      const res = await fetch(`${API}/jobs`, {
        method: "POST",
        headers: {
          ...auth,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        setMsg("Job created successfully!");

        setForm({
          title: "",
          company: "",
          location: "",
          pay: "",
          min_percentage: 0,
          max_backlogs: 0,
          deadline: ""
        });

        await loadJobs();
      } else {
        const data = await res.json();
        setMsg(data.detail || "Could not create job.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    }
  }

  // INTERVIEWS

  async function scheduleInterview() {
    setMsg("");

    if (
      !interviewForm.title.trim() ||
      !interviewForm.company.trim() ||
      !interviewForm.interview_date
    ) {
      setMsg("Enter interview title, company and date/time.");
      return;
    }

    const body = {
      title: interviewForm.title.trim(),
      company: interviewForm.company.trim(),
      interview_date: new Date(
        interviewForm.interview_date
      ).toISOString(),
      venue: interviewForm.venue.trim(),
      meeting_link: interviewForm.meeting_link.trim(),
      student_id: interviewForm.student_id
        ? Number(interviewForm.student_id)
        : null,
      job_id: interviewForm.job_id
        ? Number(interviewForm.job_id)
        : null
    };

    try {
      const res = await fetch(`${API}/interviews`, {
        method: "POST",
        headers: {
          ...auth,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (res.ok) {
        setMsg("Interview scheduled successfully!");

        setInterviewForm({
          title: "",
          company: "",
          interview_date: "",
          venue: "",
          meeting_link: "",
          student_id: "",
          job_id: ""
        });

        await loadInterviews();
      } else {
        setMsg(data.detail || "Could not schedule interview.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    }
  }

  async function deleteInterview(id) {
    if (!window.confirm("Delete this interview?")) return;

    try {
      const res = await fetch(`${API}/interviews/${id}`, {
        method: "DELETE",
        headers: auth
      });

      const data = await res.json();

      if (res.ok) {
        setMsg("Interview deleted successfully!");
        await loadInterviews();
      } else {
        setMsg(data.detail || "Could not delete interview.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    }
  }

  // JOB APPLICANTS

  async function openJob(id) {
    setSelected(id);
    setApplicants([]);

    try {
      const res = await fetch(
        `${API}/applications/job/${id}`,
        { headers: auth }
      );

      if (res.ok) {
        setApplicants(await res.json());
      } else {
        setMsg("Could not load applicants.");
      }
    } catch {
      setMsg("Unable to load applicants.");
    }
  }

  async function moveStage(appId, stage) {
    try {
      const res = await fetch(
        `${API}/applications/${appId}/stage?stage=${encodeURIComponent(stage)}`,
        {
          method: "PATCH",
          headers: auth
        }
      );

      if (res.ok) {
        await openJob(selected);
        setMsg("Application stage updated.");
      } else {
        setMsg("Could not update application stage.");
      }
    } catch {
      setMsg("Unable to connect to backend.");
    }
  }

  useEffect(() => {
    loadJobs();
    loadStudents();
    loadAnnouncements();
    loadInterviews();
    loadAssessments();
    loadResults();
  }, []);

  const cardStyle = {
    background: "white",
    borderRadius: "14px",
    padding: "22px",
    marginBottom: "18px",
    boxShadow: "0 4px 18px rgba(30,60,100,0.07)",
    border: "1px solid #e8eef7"
  };

  const inputStyle = {
    width: "100%",
    padding: "12px",
    marginTop: "10px",
    borderRadius: "8px",
    border: "1px solid #d8e1ee",
    font: "inherit",
    boxSizing: "border-box"
  };

  const labelStyle = {
    display: "block",
    marginTop: "14px",
    fontWeight: "600"
  };

  const buttonStyle = {
    padding: "10px 16px",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600"
  };

  const primaryStyle = {
    ...buttonStyle,
    background: "#2459a6",
    color: "white",
    marginTop: "14px"
  };

  const ghostStyle = {
    ...buttonStyle,
    background: "#edf3fb",
    color: "#2459a6"
  };

  const tableStyle = {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "600px"
  };

  function statCard(title, value, icon) {
    return (
      <div style={{
        background: "white",
        borderRadius: "14px",
        padding: "22px",
        border: "1px solid #e4ebf5",
        boxShadow: "0 4px 16px rgba(30,60,100,0.06)"
      }}>
        <div style={{ fontSize: "25px" }}>{icon}</div>
        <h2 style={{
          fontSize: "30px",
          margin: "10px 0 4px",
          color: "#2459a6"
        }}>
          {value}
        </h2>
        <p className="mut" style={{ margin: 0 }}>{title}</p>
      </div>
    );
  }

  function renderDashboard() {
    return (
      <>
        <div style={{ marginBottom: "24px" }}>
          <h2 style={{ marginBottom: "6px" }}>Welcome, Admin!</h2>
          <p className="mut">
            Manage placements, students and campus recruitment activities.
          </p>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "16px",
          marginBottom: "24px"
        }}>
          {statCard("Registered Students", students.length, "👨‍🎓")}
          {statCard("Active Jobs", jobs.length, "💼")}
          {statCard("Announcements", announcements.length, "📢")}
          {statCard("Interviews", interviews.length, "📅")}
          {statCard("Assessments", assessments.length, "📝")}
          {statCard("Submitted Results", results.length, "📊")}
        </div>

        <div style={cardStyle}>
          <h3>Quick Actions</h3>
          <p className="mut">Choose a section to manage.</p>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "12px"
          }}>
            {MENU.slice(1).map(item => (
              <button
                key={item.name}
                style={{
                  ...ghostStyle,
                  padding: "16px",
                  textAlign: "left"
                }}
                onClick={() => {
                  setActiveTab(item.name);
                  setMsg("");
                }}
              >
                {item.icon} {item.name} →
              </button>
            ))}
          </div>
        </div>

        <div style={cardStyle}>
          <h3>Recent Placement Announcements</h3>

          {announcements.length === 0 ? (
            <p className="mut">No announcements published yet.</p>
          ) : (
            announcements.slice(0, 3).map(a => (
              <div className="applicant" key={a.id}>
                <b>{a.title}</b>
                <p>{a.content}</p>
                <p className="mut">
                  {a.created_at
                    ? new Date(a.created_at).toLocaleString()
                    : ""}
                </p>
              </div>
            ))
          )}
        </div>
      </>
    );
  }

  function renderAnnouncements() {
    return (
      <>
        <div style={cardStyle}>
          <h2>Placement Announcements</h2>
          <p className="mut">
            Publish placement updates for students.
          </p>

          <input
            style={inputStyle}
            placeholder="Announcement title"
            value={announcementForm.title}
            onChange={e =>
              setAnnouncementForm({
                ...announcementForm,
                title: e.target.value
              })
            }
          />

          <textarea
            style={{ ...inputStyle, resize: "vertical" }}
            placeholder="Write announcement details..."
            rows="4"
            value={announcementForm.content}
            onChange={e =>
              setAnnouncementForm({
                ...announcementForm,
                content: e.target.value
              })
            }
          />

          <button style={primaryStyle} onClick={postAnnouncement}>
            Publish announcement
          </button>
        </div>

        <div style={cardStyle}>
          <div className="row">
            <h3>Published Announcements</h3>
            <button style={ghostStyle} onClick={loadAnnouncements}>
              Refresh
            </button>
          </div>

          {announcements.length === 0 ? (
            <p className="mut">No announcements published yet.</p>
          ) : (
            announcements.map(a => (
              <div className="applicant" key={a.id}>
                <h3>{a.title}</h3>
                <p>{a.content}</p>
                <p className="mut">
                  {a.created_at
                    ? new Date(a.created_at).toLocaleString()
                    : ""}
                </p>
              </div>
            ))
          )}
        </div>
      </>
    );
  }

  // STUDENTS

  function renderStudents() {
    return (
      <div style={cardStyle}>
        <div
          className="row"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px"
          }}
        >
          <h2>Registered Students</h2>

          <div style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap"
          }}>
            <button
              style={ghostStyle}
              onClick={loadStudents}
              disabled={isDeletingStudents}
            >
              Refresh
            </button>

            <button
              onClick={deleteAllStudents}
              disabled={
                isDeletingStudents || students.length === 0
              }
              style={{
                ...buttonStyle,
                background: "#dc2626",
                color: "white",
                opacity:
                  isDeletingStudents || students.length === 0
                    ? 0.6
                    : 1
              }}
            >
              {isDeletingStudents
                ? "Deleting..."
                : "Delete All Students"}
            </button>
          </div>
        </div>

        <p className="mut">
          Total registered students: {students.length}
        </p>

        {loadingStudents ? (
          <p>Loading students...</p>
        ) : students.length === 0 ? (
          <p className="mut">No registered students found.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={{ padding: "12px", textAlign: "left" }}>
                    Name
                  </th>
                  <th style={{ padding: "12px", textAlign: "left" }}>
                    Email
                  </th>
                  <th style={{ padding: "12px" }}>Percentage</th>
                  <th style={{ padding: "12px" }}>Backlogs</th>
                  <th style={{ padding: "12px" }}>Applications</th>
                </tr>
              </thead>

              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td style={{ padding: "12px" }}>{s.name}</td>
                    <td style={{ padding: "12px" }}>{s.email}</td>
                    <td style={{ padding: "12px", textAlign: "center" }}>
                      {s.percentage}%
                    </td>
                    <td style={{ padding: "12px", textAlign: "center" }}>
                      {s.backlogs}
                    </td>
                    <td style={{ padding: "12px", textAlign: "center" }}>
                      {s.applications}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  function renderInterviews() {
    return (
      <>
        <div style={cardStyle}>
          <h2>Interview Management</h2>
          <p className="mut">
            Schedule interviews for all students or an individual student.
          </p>

          <input
            style={inputStyle}
            placeholder="Interview title"
            value={interviewForm.title}
            onChange={e =>
              setInterviewForm({
                ...interviewForm,
                title: e.target.value
              })
            }
          />

          <input
            style={inputStyle}
            placeholder="Company name"
            value={interviewForm.company}
            onChange={e =>
              setInterviewForm({
                ...interviewForm,
                company: e.target.value
              })
            }
          />

          <label style={labelStyle}>Interview date and time</label>
          <input
            style={inputStyle}
            type="datetime-local"
            value={interviewForm.interview_date}
            onChange={e =>
              setInterviewForm({
                ...interviewForm,
                interview_date: e.target.value
              })
            }
          />

          <input
            style={inputStyle}
            placeholder="Venue (optional)"
            value={interviewForm.venue}
            onChange={e =>
              setInterviewForm({
                ...interviewForm,
                venue: e.target.value
              })
            }
          />

          <input
            style={inputStyle}
            placeholder="Online meeting link (optional)"
            value={interviewForm.meeting_link}
            onChange={e =>
              setInterviewForm({
                ...interviewForm,
                meeting_link: e.target.value
              })
            }
          />

          <label style={labelStyle}>Assign to student</label>
          <select
            style={inputStyle}
            value={interviewForm.student_id}
            onChange={e =>
              setInterviewForm({
                ...interviewForm,
                student_id: e.target.value
              })
            }
          >
            <option value="">All students</option>
            {students.map(s => (
              <option key={s.id} value={s.id}>
                {s.name} - {s.email}
              </option>
            ))}
          </select>

          <label style={labelStyle}>Related job (optional)</label>
          <select
            style={inputStyle}
            value={interviewForm.job_id}
            onChange={e =>
              setInterviewForm({
                ...interviewForm,
                job_id: e.target.value
              })
            }
          >
            <option value="">No related job</option>
            {jobs.map(j => (
              <option key={j.id} value={j.id}>
                {j.title} - {j.company}
              </option>
            ))}
          </select>

          <button style={primaryStyle} onClick={scheduleInterview}>
            Schedule interview
          </button>
        </div>

        <div style={cardStyle}>
          <div className="row">
            <h3>Scheduled Interviews</h3>
            <button style={ghostStyle} onClick={loadInterviews}>
              Refresh
            </button>
          </div>

          {interviews.length === 0 ? (
            <p className="mut">No interviews scheduled yet.</p>
          ) : (
            interviews.map(i => (
              <div className="applicant" key={i.id}>
                <div className="row">
                  <h3>{i.title}</h3>
                  <button
                    style={ghostStyle}
                    onClick={() => deleteInterview(i.id)}
                  >
                    Delete
                  </button>
                </div>

                <p><b>Company:</b> {i.company}</p>
                <p>
                  <b>Date:</b>{" "}
                  {new Date(i.interview_date).toLocaleString()}
                </p>
                <p><b>Venue:</b> {i.venue || "Not specified"}</p>

                {i.meeting_link && (
                  <p>
                    <b>Meeting:</b>{" "}
                    <a href={i.meeting_link} target="_blank" rel="noreferrer">
                      Join meeting
                    </a>
                  </p>
                )}

                <p className="mut">
                  {i.student_id
                    ? `Assigned to student ID: ${i.student_id}`
                    : "Visible to all students"}
                </p>

                {i.job_id && (
                  <p className="mut">Related job ID: {i.job_id}</p>
                )}
              </div>
            ))
          )}
        </div>
      </>
    );
  }

  function renderAssessments() {
    return (
      <>
        <div style={cardStyle}>
          <h2>Assessment Management</h2>
          <p className="mut">Create assessments for students.</p>

          <input
            style={inputStyle}
            placeholder="Assessment title"
            value={assessmentForm.title}
            onChange={e =>
              setAssessmentForm({
                ...assessmentForm,
                title: e.target.value
              })
            }
          />

          <label style={labelStyle}>Assessment type</label>
          <select
            style={inputStyle}
            value={assessmentForm.assessment_type}
            onChange={e =>
              setAssessmentForm({
                ...assessmentForm,
                assessment_type: e.target.value
              })
            }
          >
            <option value="Online Test">Online Test</option>
            <option value="Technical Assessment">Technical Assessment</option>
            <option value="Coding Test">Coding Test</option>
            <option value="Aptitude Test">Aptitude Test</option>
            <option value="Mock Interview">Mock Interview</option>
            <option value="Other">Other</option>
          </select>

          <textarea
            style={{ ...inputStyle, resize: "vertical" }}
            placeholder="Assessment description and instructions"
            rows="4"
            value={assessmentForm.description}
            onChange={e =>
              setAssessmentForm({
                ...assessmentForm,
                description: e.target.value
              })
            }
          />

          <label style={labelStyle}>Assessment date and time</label>
          <input
            style={inputStyle}
            type="datetime-local"
            value={assessmentForm.assessment_date}
            onChange={e =>
              setAssessmentForm({
                ...assessmentForm,
                assessment_date: e.target.value
              })
            }
          />

          <label style={labelStyle}>Duration (minutes)</label>
          <input
            style={inputStyle}
            type="number"
            min="1"
            value={assessmentForm.duration_minutes}
            onChange={e =>
              setAssessmentForm({
                ...assessmentForm,
                duration_minutes: e.target.value
              })
            }
          />

          <input
            style={inputStyle}
            placeholder="Assessment link (optional)"
            value={assessmentForm.link}
            onChange={e =>
              setAssessmentForm({
                ...assessmentForm,
                link: e.target.value
              })
            }
          />

          <button style={primaryStyle} onClick={createAssessment}>
            Create Assessment
          </button>
        </div>

        <div style={cardStyle}>
          <div className="row">
            <h3>Created Assessments</h3>
            <button style={ghostStyle} onClick={loadAssessments}>
              Refresh
            </button>
          </div>

          <p className="mut">
            Total assessments: {assessments.length}
          </p>

          {assessments.length === 0 ? (
            <p className="mut">No assessments created yet.</p>
          ) : (
            assessments.map(a => (
              <div className="applicant" key={a.id}>
                <div className="row">
                  <h3>{a.title}</h3>
                  <button
                    style={ghostStyle}
                    onClick={() => deleteAssessment(a.id)}
                  >
                    Delete
                  </button>
                </div>

                <p><b>Type:</b> {a.assessment_type}</p>
                <p>
                  <b>Date:</b>{" "}
                  {new Date(a.assessment_date).toLocaleString()}
                </p>
                <p><b>Duration:</b> {a.duration_minutes} minutes</p>

                {a.description && (
                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {a.description}
                  </p>
                )}

                {a.link && (
                  <p>
                    <a href={a.link} target="_blank" rel="noreferrer">
                      Open assessment link
                    </a>
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        <div style={cardStyle}>
          <h2>Assessment Question Management</h2>
          <p className="mut">
            Add multiple-choice questions to an assessment.
          </p>

          <label style={labelStyle}>Select assessment</label>
          <select
            style={inputStyle}
            value={questionAssessment}
            onChange={e => setQuestionAssessment(e.target.value)}
          >
            <option value="">Choose assessment</option>
            {assessments.map(a => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>

          <h3 style={{ marginTop: "20px" }}>Question</h3>
          <textarea
            style={{ ...inputStyle, resize: "vertical" }}
            placeholder="Enter your question"
            rows="3"
            value={questionForm.question}
            onChange={e =>
              setQuestionForm({
                ...questionForm,
                question: e.target.value
              })
            }
          />

          <h3>Options</h3>

          <input
            style={inputStyle}
            placeholder="Option A"
            value={questionForm.option_a}
            onChange={e =>
              setQuestionForm({
                ...questionForm,
                option_a: e.target.value
              })
            }
          />

          <input
            style={inputStyle}
            placeholder="Option B"
            value={questionForm.option_b}
            onChange={e =>
              setQuestionForm({
                ...questionForm,
                option_b: e.target.value
              })
            }
          />

          <input
            style={inputStyle}
            placeholder="Option C"
            value={questionForm.option_c}
            onChange={e =>
              setQuestionForm({
                ...questionForm,
                option_c: e.target.value
              })
            }
          />

          <input
            style={inputStyle}
            placeholder="Option D"
            value={questionForm.option_d}
            onChange={e =>
              setQuestionForm({
                ...questionForm,
                option_d: e.target.value
              })
            }
          />

          <label style={labelStyle}>Correct answer</label>
          <select
            style={inputStyle}
            value={questionForm.correct_option}
            onChange={e =>
              setQuestionForm({
                ...questionForm,
                correct_option: e.target.value
              })
            }
          >
            <option value="A">Option A</option>
            <option value="B">Option B</option>
            <option value="C">Option C</option>
            <option value="D">Option D</option>
          </select>

          <label style={labelStyle}>Marks</label>
          <input
            style={inputStyle}
            type="number"
            min="1"
            value={questionForm.marks}
            onChange={e =>
              setQuestionForm({
                ...questionForm,
                marks: e.target.value
              })
            }
          />

          <button
            style={{
              ...primaryStyle,
              opacity: questionAssessment ? 1 : 0.5
            }}
            onClick={addAssessmentQuestion}
            disabled={!questionAssessment}
          >
            Add Question
          </button>
        </div>
      </>
    );
  }

  function renderResults() {
    return (
      <div style={cardStyle}>
        <div className="row">
          <h2>Assessment Results</h2>
          <button style={ghostStyle} onClick={loadResults}>
            Refresh Results
          </button>
        </div>

        <p className="mut">
          View submitted student assessment scores.
        </p>

        {results.length === 0 ? (
          <p className="mut">No submitted results yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ ...tableStyle, minWidth: "650px" }}>
              <thead>
                <tr>
                  <th style={{ padding: "10px" }}>Student</th>
                  <th style={{ padding: "10px" }}>Email</th>
                  <th style={{ padding: "10px" }}>Assessment</th>
                  <th style={{ padding: "10px" }}>Score</th>
                  <th style={{ padding: "10px" }}>Submitted</th>
                </tr>
              </thead>

              <tbody>
                {results.map(r => (
                  <tr key={r.attempt_id}>
                    <td style={{ padding: "10px" }}>
                      {r.student_name}
                    </td>
                    <td style={{ padding: "10px" }}>
                      {r.student_email}
                    </td>
                    <td style={{ padding: "10px" }}>
                      {r.assessment_title}
                    </td>
                    <td style={{ padding: "10px", textAlign: "center" }}>
                      <b>{r.score}/{r.total_marks}</b>
                    </td>
                    <td style={{ padding: "10px" }}>
                      {r.submitted_at
                        ? new Date(r.submitted_at).toLocaleString()
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  function renderJobs() {
    return (
      <>
        <div style={cardStyle}>
          <h2>Post a Job</h2>

          <input
            style={inputStyle}
            placeholder="Job title"
            value={form.title}
            onChange={e => set("title", e.target.value)}
          />

          <input
            style={inputStyle}
            placeholder="Company"
            value={form.company}
            onChange={e => set("company", e.target.value)}
          />

          <input
            style={inputStyle}
            placeholder="Location"
            value={form.location}
            onChange={e => set("location", e.target.value)}
          />

          <input
            style={inputStyle}
            placeholder="Pay (for example 5 LPA)"
            value={form.pay}
            onChange={e => set("pay", e.target.value)}
          />

          <input
            style={inputStyle}
            type="number"
            placeholder="Minimum percentage"
            value={form.min_percentage}
            onChange={e => set("min_percentage", e.target.value)}
          />

          <input
            style={inputStyle}
            type="number"
            placeholder="Maximum backlogs"
            value={form.max_backlogs}
            onChange={e => set("max_backlogs", e.target.value)}
          />

          <label style={labelStyle}>Application deadline</label>
          <input
            style={inputStyle}
            type="date"
            value={form.deadline}
            onChange={e => set("deadline", e.target.value)}
          />

          <button style={primaryStyle} onClick={postJob}>
            Post Job
          </button>
        </div>

        <div style={cardStyle}>
          <h2>Posted Jobs</h2>

          {jobs.length === 0 ? (
            <p className="mut">No jobs posted yet.</p>
          ) : (
            jobs.map(j => (
              <div
                className={selected === j.id ? "applicant picked" : "applicant"}
                key={j.id}
              >
                <div className="row">
                  <h3>{j.title}</h3>
                  <button
                    style={ghostStyle}
                    onClick={() => openJob(j.id)}
                  >
                    {selected === j.id ? "Refresh applicants" : "View applicants"}
                  </button>
                </div>

                <p className="mut">
                  {j.company} · {j.location} · {j.pay}
                </p>

                {selected === j.id && (
                  <div>
                    {applicants.length === 0 && (
                      <p className="mut">No applicants yet.</p>
                    )}

                    {applicants.map(a => (
                      <div className="applicant" key={a.application_id}>
                        <div className="row">
                          <b>{a.name}</b>
                          <span className="tag hot">{a.stage}</span>
                        </div>

                        <p className="mut">
                          {a.email} · {a.percentage}%
                        </p>

                        <p className="mut">
                          {a.linkedin && (
                            <a href={a.linkedin} target="_blank" rel="noreferrer">
                              LinkedIn
                            </a>
                          )}

                          {a.linkedin && a.instagram && " · "}

                          {a.instagram && (
                            <a href={a.instagram} target="_blank" rel="noreferrer">
                              Instagram
                            </a>
                          )}

                          {!a.linkedin && !a.instagram &&
                            "No social links shared"}
                        </p>

                        <div className="stagebtns">
                          {STAGES.map(s => (
                            <button
                              key={s}
                              className={a.stage === s ? "sb on" : "sb"}
                              onClick={() =>
                                moveStage(a.application_id, s)
                              }
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </>
    );
  }

  function renderContent() {
    switch (activeTab) {
      case "Dashboard":
        return renderDashboard();
      case "Announcements":
        return renderAnnouncements();
      case "Students":
        return renderStudents();
      case "Interviews":
        return renderInterviews();
      case "Assessments":
        return renderAssessments();
      case "Results":
        return renderResults();
      case "Jobs":
        return renderJobs();
      default:
        return renderDashboard();
    }
  }

  return (
    <div className="page admin-page" style={{
      maxWidth: "1500px",
      width: "100%",
      padding: "18px",
      boxSizing: "border-box"
    }}>
      <div style={{
        display: "flex",
        gap: "20px",
        alignItems: "flex-start"
      }}>

        {/* SIDEBAR */}

        <aside style={{
          width: "225px",
          minWidth: "225px",
          background: "#17365f",
          color: "white",
          borderRadius: "16px",
          padding: "20px 12px",
          minHeight: "calc(100vh - 70px)",
          boxSizing: "border-box",
          position: "sticky",
          top: "15px"
        }}>
          <h1 style={{
            color: "white",
            fontSize: "27px",
            margin: "4px 10px"
          }}>
            PlaceMe
          </h1>

          <p style={{
            color: "#b9cbe3",
            margin: "0 10px 28px",
            fontSize: "13px"
          }}>
            Admin Panel
          </p>

          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: "7px"
          }}>
            {MENU.map(item => (
              <button
                key={item.name}
                onClick={() => {
                  setActiveTab(item.name);
                  setMsg("");
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "13px 12px",
                  border: "none",
                  borderRadius: "9px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: activeTab === item.name ? "700" : "500",
                  color: "white",
                  background: activeTab === item.name
                    ? "#356bb0"
                    : "transparent"
                }}
              >
                <span style={{ marginRight: "10px" }}>
                  {item.icon}
                </span>
                {item.name}
              </button>
            ))}
          </div>

          <div style={{
            marginTop: "35px",
            padding: "12px 10px",
            borderTop: "1px solid #466080",
            color: "#c7d5e8",
            fontSize: "12px"
          }}>
            PlaceMe Placement Portal
          </div>
        </aside>

        {/* MAIN CONTENT */}

        <main style={{
          flex: 1,
          minWidth: 0
        }}>
          {/* TOP BAR */}

          <div style={{
            background: "white",
            borderRadius: "14px",
            padding: "15px 22px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            boxShadow: "0 4px 18px rgba(30,60,100,0.06)",
            border: "1px solid #e8eef7"
          }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "21px" }}>
                {activeTab}
              </h2>
              <p className="mut" style={{
                margin: "4px 0 0",
                fontSize: "12px"
              }}>
                PlaceMe / Admin / {activeTab}
              </p>
            </div>

            <button
              className="ghost"
              onClick={logout}
              style={ghostStyle}
            >
              Log out
            </button>
          </div>

          {/* MESSAGE */}

          {msg && (
            <div style={{
              background: "#edf5ff",
              color: "#2459a6",
              border: "1px solid #cbdcf3",
              padding: "12px 16px",
              borderRadius: "9px",
              marginBottom: "18px"
            }}>
              {msg}
              <button
                onClick={() => setMsg("")}
                style={{
                  float: "right",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  color: "inherit",
                  fontWeight: "bold"
                }}
              >
                ×
              </button>
            </div>
          )}

          {/* SELECTED SECTION */}

          {renderContent()}
        </main>
      </div>
    </div>
  );
}