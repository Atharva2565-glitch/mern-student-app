const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    course: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    // Optional contact details (validated in routes when present)
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    age: {
      type: Number,
      min: 5,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Student", studentSchema);
