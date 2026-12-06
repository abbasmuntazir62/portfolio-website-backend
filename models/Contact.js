import mongoose from "mongoose";

export const CONTACT_PURPOSES = [
  "Job / Internship Opportunity",
  "Freelance Project",
  "Website Development",
  "Collaboration",
  "General Inquiry",
  "Other",
];

export const PROJECT_BUDGETS = [
  "Not Decided",
  "Below ₹5,000",
  "₹5,000 – ₹15,000",
  "₹15,000 – ₹30,000",
  "Above ₹30,000",
];

const contactSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required."],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters."],
      maxlength: [100, "Full name cannot exceed 100 characters."],
    },
    email: {
      type: String,
      required: [true, "Email address is required."],
      trim: true,
      lowercase: true,
      maxlength: [150, "Email cannot exceed 150 characters."],
    },
    purpose: {
      type: String,
      required: [true, "Purpose of contact is required."],
      enum: {
        values: CONTACT_PURPOSES,
        message: "Please select a valid purpose of contact.",
      },
    },
    budget: {
      type: String,
      enum: {
        values: PROJECT_BUDGETS,
        message: "Please select a valid budget option.",
      },
      default: "Not Decided",
    },
    message: {
      type: String,
      required: [true, "Message is required."],
      trim: true,
      minlength: [10, "Message must be at least 10 characters."],
      maxlength: [3000, "Message cannot exceed 3000 characters."],
    },
    emailNotified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Contact = mongoose.model("Contact", contactSchema);

export default Contact;
