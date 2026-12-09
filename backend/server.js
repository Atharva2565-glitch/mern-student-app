const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const studentRoutes = require("./routes/studentRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection (guarded so the server still starts — with a clear
// warning — when MONGO_URI is not configured yet)
if (process.env.MONGO_URI) {
  mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
      console.log("MongoDB Connected Successfully");
    })
    .catch((error) => {
      console.log("MongoDB Connection Error:", error.message);
    });
} else {
  console.warn(
    "MONGO_URI is not set — database routes will fail until it is configured. See backend/.env.example"
  );
}

// Test Route
app.get("/", (req, res) => {
  res.send("MERN Backend is Running Successfully");
});

// Student API (real CRUD against MongoDB)
app.use("/api/students", studentRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Port
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
