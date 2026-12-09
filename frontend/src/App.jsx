import { useEffect, useRef, useState } from "react";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

const styles = {
  page: { padding: "20px", fontFamily: "Arial, sans-serif", maxWidth: "640px", margin: "0 auto" },
  heading: { marginBottom: "8px" },
  form: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
    margin: "16px 0 8px",
    padding: "16px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    background: "#fafafa",
  },
  input: { padding: "8px 10px", border: "1px solid #ccc", borderRadius: "6px", flex: "1 1 160px" },
  button: {
    padding: "8px 16px",
    border: "none",
    borderRadius: "6px",
    background: "#2563eb",
    color: "#fff",
    cursor: "pointer",
  },
  ghostButton: {
    padding: "8px 14px",
    border: "1px solid #ccc",
    borderRadius: "6px",
    background: "#fff",
    cursor: "pointer",
  },
  error: {
    margin: "12px 0",
    padding: "10px 14px",
    borderRadius: "6px",
    background: "#fee2e2",
    color: "#991b1b",
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
    borderBottom: "1px solid #eee",
    padding: "10px 0",
  },
  actions: { display: "flex", gap: "8px" },
  smallButton: {
    padding: "6px 12px",
    border: "1px solid #ccc",
    borderRadius: "6px",
    background: "#fff",
    cursor: "pointer",
  },
  dangerButton: {
    padding: "6px 12px",
    border: "1px solid #f3b3b3",
    borderRadius: "6px",
    background: "#fff1f1",
    color: "#b91c1c",
    cursor: "pointer",
  },
};

function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", course: "" });
  const [editingId, setEditingId] = useState(null);
  const nameInputRef = useRef(null);

  async function loadStudents() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/students`);
      if (!response.ok) throw new Error(`Server responded ${response.status}`);
      const data = await response.json();
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(`Could not load students. Is the backend running at ${API_URL}?`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  function resetForm() {
    setForm({ name: "", course: "" });
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const name = form.name.trim();
    const course = form.course.trim();
    if (!name || !course) {
      setError("Name and course are required.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const isEditing = Boolean(editingId);
      const response = await fetch(
        isEditing ? `${API_URL}/api/students/${editingId}` : `${API_URL}/api/students`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, course }),
        }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || `Server responded ${response.status}`);
      }
      resetForm();
      await loadStudents();
    } catch (err) {
      setError(err.message || "Could not save the student. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(student) {
    setEditingId(student._id);
    setForm({ name: student.name, course: student.course });
    setError("");
    if (nameInputRef.current) nameInputRef.current.focus();
  }

  async function handleDelete(student) {
    if (!window.confirm(`Delete ${student.name}?`)) return;
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/students/${student._id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || `Server responded ${response.status}`);
      }
      if (editingId === student._id) resetForm();
      await loadStudents();
    } catch (err) {
      setError(err.message || "Could not delete the student. Please try again.");
    }
  }

  return (
    <div style={styles.page}>
      <h1 style={styles.heading}>MERN Student Application</h1>

      <form style={styles.form} onSubmit={handleSubmit}>
        <input
          ref={nameInputRef}
          style={styles.input}
          type="text"
          placeholder="Student name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          style={styles.input}
          type="text"
          placeholder="Course (e.g. BCA)"
          value={form.course}
          onChange={(e) => setForm({ ...form, course: e.target.value })}
        />
        <button style={styles.button} type="submit" disabled={submitting}>
          {submitting ? "Saving…" : editingId ? "Update Student" : "Add Student"}
        </button>
        {editingId && (
          <button style={styles.ghostButton} type="button" onClick={resetForm}>
            Cancel
          </button>
        )}
      </form>

      {error && <div style={styles.error}>{error}</div>}

      <h2>Student List</h2>
      {loading ? (
        <p>Loading students…</p>
      ) : students.length === 0 ? (
        <p>No students yet — add your first above.</p>
      ) : (
        students.map((student) => (
          <div key={student._id} style={styles.row}>
            <div>
              <div>
                <strong>{student.name}</strong>
              </div>
              <div>Course: {student.course}</div>
            </div>
            <div style={styles.actions}>
              <button style={styles.smallButton} type="button" onClick={() => startEdit(student)}>
                Edit
              </button>
              <button style={styles.dangerButton} type="button" onClick={() => handleDelete(student)}>
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default App;
