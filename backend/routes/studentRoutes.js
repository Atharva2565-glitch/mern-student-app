const express = require("express");
const mongoose = require("mongoose");
const Student = require("../models/Student");

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns { data } or { error } — validates optional email/age when present.
function cleanPayload(body) {
  const data = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    course: typeof body.course === "string" ? body.course.trim() : "",
  };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email) {
    if (!EMAIL_RE.test(email)) return { error: "Invalid email address" };
    data.email = email;
  }
  if (body.age !== undefined && body.age !== null && body.age !== "") {
    const age = Number(body.age);
    if (!Number.isInteger(age) || age < 5 || age > 100) {
      return { error: "Age must be a whole number between 5 and 100" };
    }
    data.age = age;
  }
  return { data };
}

// GET /api/students — list all students (newest first)
router.get("/", async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/students — create a student
router.post("/", async (req, res) => {
  try {
    const { data, error } = cleanPayload(req.body || {});
    if (error) return res.status(400).json({ message: error });
    if (!data.name || !data.course) {
      return res.status(400).json({ message: "Name and course are required" });
    }
    const student = await Student.create(data);
    res.status(201).json(student);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/students/:id — update a student
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid student id" });
    }
    const { data, error } = cleanPayload(req.body || {});
    if (error) return res.status(400).json({ message: error });
    if (!data.name || !data.course) {
      return res.status(400).json({ message: "Name and course are required" });
    }
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      data,
      { new: true, runValidators: true }
    );
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.json(student);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/students/:id — remove a student
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid student id" });
    }
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.json({ message: "Student deleted", id: student._id });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
