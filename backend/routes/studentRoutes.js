const express = require("express");
const mongoose = require("mongoose");
const Student = require("../models/Student");

const router = express.Router();

function cleanPayload(body) {
  return {
    name: typeof body.name === "string" ? body.name.trim() : "",
    course: typeof body.course === "string" ? body.course.trim() : "",
  };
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
    const { name, course } = cleanPayload(req.body || {});
    if (!name || !course) {
      return res.status(400).json({ message: "Name and course are required" });
    }
    const student = await Student.create({ name, course });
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
    const { name, course } = cleanPayload(req.body || {});
    if (!name || !course) {
      return res.status(400).json({ message: "Name and course are required" });
    }
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { name, course },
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
