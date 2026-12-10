import { useEffect, useMemo, useState } from "react";
import "./App.css";

// Dev: Vite runs on :5173, API on :5000. Production build: the backend
// serves this frontend from the same origin, so API calls are relative.
// VITE_API_URL still overrides everything when set.
const API_URL = (
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "")
).replace(/\/$/, "");

const COURSE_SUGGESTIONS = ["BCA", "MCA", "B.Tech", "M.Tech", "B.Sc", "M.Sc", "B.Com", "MBA"];
const AVATAR_COLORS = ["#0d9488", "#0891b2", "#7c3aed", "#db2777", "#ea580c", "#16a34a", "#2563eb", "#9333ea"];
const COURSE_COLORS = ["#ccfbf1:#115e59", "#cffafe:#155e75", "#ede9fe:#5b21b6", "#fce7f3:#9d174d", "#ffedd5:#9a3412", "#dcfce7:#166534", "#dbeafe:#1e40af", "#fae8ff:#86198f"];

function initials(name) {
  return (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function pickColor(value, palette) {
  let hash = 0;
  for (let i = 0; i < (value || "").length; i++) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return palette[hash % palette.length];
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function csvCell(value) {
  const text = value === undefined || value === null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", course: "", email: "", age: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  async function loadStudents() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/students`);
      if (!response.ok) throw new Error(`Server responded ${response.status}`);
      const data = await response.json();
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(`Could not load students. Is the backend running at ${API_URL || window.location.origin}?`);
    } finally {
      setLoading(false);
    }
  }

  const courses = useMemo(
    () => [...new Set(students.map((s) => s.course).filter(Boolean))].sort(),
    [students]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = students.filter((s) => {
      const matchesQuery =
        !q ||
        [s.name, s.course, s.email].some((v) => (v || "").toLowerCase().includes(q));
      const matchesCourse = courseFilter === "all" || s.course === courseFilter;
      return matchesQuery && matchesCourse;
    });
    const sorted = [...filtered];
    if (sortBy === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "course") sorted.sort((a, b) => a.course.localeCompare(b.course) || a.name.localeCompare(b.name));
    else sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return sorted;
  }, [students, query, courseFilter, sortBy]);

  const stats = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const ages = students.map((s) => Number(s.age)).filter((n) => Number.isFinite(n) && n > 0);
    return {
      total: students.length,
      courses: courses.length,
      thisWeek: students.filter((s) => s.createdAt && new Date(s.createdAt).getTime() >= weekAgo).length,
      avgAge: ages.length ? Math.round((ages.reduce((a, b) => a + b, 0) / ages.length) * 10) / 10 : "—",
    };
  }, [students, courses]);

  function openAdd() {
    setEditingId(null);
    setForm({ name: "", course: "", email: "", age: "" });
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(student) {
    setEditingId(student._id);
    setForm({ name: student.name || "", course: student.course || "", email: student.email || "", age: student.age ?? "" });
    setFieldErrors({});
    setModalOpen(true);
  }

  function validate() {
    const errors = {};
    if (!form.name.trim() || form.name.trim().length < 2) errors.name = "Name needs at least 2 characters.";
    if (!form.course.trim()) errors.course = "Course is required.";
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email address.";
    if (form.age !== "" && (Number.isNaN(Number(form.age)) || Number(form.age) < 5 || Number(form.age) > 100)) {
      errors.age = "Age must be between 5 and 100.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      course: form.course.trim(),
      email: form.email.trim() || undefined,
      age: form.age === "" ? undefined : Number(form.age),
    };
    try {
      const response = await fetch(
        editingId ? `${API_URL}/api/students/${editingId}` : `${API_URL}/api/students`,
        { method: editingId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || `Server responded ${response.status}`);
      }
      setModalOpen(false);
      setToast(editingId ? "Student updated." : "Student added.");
      await loadStudents();
    } catch (err) {
      setError(err.message || "Could not save the student. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/students/${deleteTarget._id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || `Server responded ${response.status}`);
      }
      setToast(`Deleted ${deleteTarget.name}.`);
      setDeleteTarget(null);
      await loadStudents();
    } catch (err) {
      setError(err.message || "Could not delete the student. Please try again.");
      setDeleteTarget(null);
    }
  }

  function exportCsv() {
    const rows = [["Name", "Course", "Email", "Age", "Added"]];
    visible.forEach((s) => rows.push([s.name, s.course, s.email || "", s.age ?? "", s.createdAt || ""]));
    const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "students.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${visible.length} student(s) to CSV.`);
  }

  function clearFilters() {
    setQuery("");
    setCourseFilter("all");
  }

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Atharva's MERN App</p>
          <h1>Student Manager</h1>
          <p className="subtitle">React + Express + MongoDB — full CRUD with a live dashboard.</p>
        </div>
        <div className="hero-actions">
          <button className="btn ghost" type="button" onClick={exportCsv} disabled={!visible.length}>
            Export CSV
          </button>
          <button className="btn primary" type="button" onClick={openAdd}>
            + Add Student
          </button>
        </div>
      </header>

      <section className="stats" aria-label="Summary">
        <div className="stat-card"><span>Total students</span><b>{stats.total}</b></div>
        <div className="stat-card"><span>Courses</span><b>{stats.courses}</b></div>
        <div className="stat-card"><span>Added this week</span><b>{stats.thisWeek}</b></div>
        <div className="stat-card"><span>Average age</span><b>{stats.avgAge}</b></div>
      </section>

      {error && (
        <div className="banner error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={loadStudents}>Retry</button>
        </div>
      )}

      <section className="toolbar" aria-label="Search and filters">
        <input
          className="search"
          type="search"
          placeholder="Search name, course or email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search students"
        />
        <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} aria-label="Filter by course">
          <option value="all">All courses</option>
          {courses.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort students">
          <option value="newest">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="course">Course A–Z</option>
        </select>
        <span className="count">{visible.length} shown</span>
      </section>

      <section className="panel">
        {loading ? (
          <p className="empty">Loading students…</p>
        ) : students.length === 0 ? (
          <div className="empty">
            <h2>No students yet</h2>
            <p>Add your first student to see the dashboard come alive.</p>
            <button className="btn primary" type="button" onClick={openAdd}>+ Add Student</button>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty">
            <h2>No matches found</h2>
            <p>Try a different search or clear the filters.</p>
            <button className="btn ghost" type="button" onClick={clearFilters}>Clear filters</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Student</th><th>Course</th><th>Age</th><th>Added</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {visible.map((student) => {
                  const [bg, fg] = pickColor(student.course, COURSE_COLORS).split(":");
                  return (
                    <tr key={student._id}>
                      <td>
                        <div className="student-cell">
                          <span className="avatar" style={{ background: pickColor(student.name, AVATAR_COLORS) }}>
                            {initials(student.name)}
                          </span>
                          <span>
                            <strong>{student.name}</strong>
                            {student.email && <small>{student.email}</small>}
                          </span>
                        </div>
                      </td>
                      <td><span className="chip" style={{ background: bg, color: fg }}>{student.course}</span></td>
                      <td>{student.age ?? "—"}</td>
                      <td>{formatDate(student.createdAt)}</td>
                      <td>
                        <div className="row-actions">
                          <button className="btn small ghost" type="button" onClick={() => openEdit(student)}>Edit</button>
                          <button className="btn small danger" type="button" onClick={() => setDeleteTarget(student)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={editingId ? "Edit student" : "Add student"}>
            <h2>{editingId ? "Edit Student" : "Add Student"}</h2>
            <form onSubmit={handleSubmit} noValidate>
              <label>
                Full name *
                <input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Amit Patil" />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </label>
              <label>
                Course *
                <input list="course-suggestions" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} placeholder="e.g. BCA" />
                <datalist id="course-suggestions">
                  {COURSE_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
                </datalist>
                {fieldErrors.course && <span className="field-error">{fieldErrors.course}</span>}
              </label>
              <div className="form-row">
                <label>
                  Email (optional)
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="student@example.com" />
                  {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
                </label>
                <label>
                  Age (optional)
                  <input type="number" min="5" max="100" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} placeholder="21" />
                  {fieldErrors.age && <span className="field-error">{fieldErrors.age}</span>}
                </label>
              </div>
              <div className="modal-actions">
                <button className="btn ghost" type="button" onClick={() => setModalOpen(false)}>Cancel</button>
                <button className="btn primary" type="submit" disabled={submitting}>
                  {submitting ? "Saving…" : editingId ? "Update Student" : "Add Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal small" onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true" aria-label="Confirm delete">
            <h2>Delete student?</h2>
            <p>“{deleteTarget.name}” ({deleteTarget.course}) will be permanently removed from MongoDB.</p>
            <div className="modal-actions">
              <button className="btn ghost" type="button" onClick={() => setDeleteTarget(null)}>Keep</button>
              <button className="btn danger-solid" type="button" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}

      <footer className="foot">
        MERN Student App by Atharva Suryawanshi · backend status: <a href={`${API_URL}/health`} target="_blank" rel="noreferrer">/health</a>
      </footer>
    </div>
  );
}

export default App;
