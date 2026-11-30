import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    password: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["verified", "unverified"],
      default: "unverified",
    },
    dept: {
      type: String,
      enum: ["vehicle", "musical", "appliance", "super", "none"],
      default: "none",
    },
  },
  { timestamps: true },
);

const adminModel =
  mongoose.models.admins || mongoose.model("admins", adminSchema);

export default adminModel;
