import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const uri = process.env.MONGGO_URI;
if (!uri) {
  console.error("Missing MONGGO_URI in .env.local");
  process.exit(1);
}

const PASSWORD = "Test1234!";
const depts = [
  { dept: "super", fullName: "Super Admin" },
  { dept: "vehicle", fullName: "Vehicle Admin" },
  { dept: "musical", fullName: "Musical Admin" },
  { dept: "appliance", fullName: "Appliance Admin" },
];

const adminSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, maxlength: 100, default: "" },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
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
const Admin = mongoose.models.admins || mongoose.model("admins", adminSchema);

await mongoose.connect(uri);
const hash = await bcrypt.hash(PASSWORD, 10);

for (const { dept, fullName } of depts) {
  const email = `${dept}@szkc.test`;
  await Admin.findOneAndUpdate(
    { email },
    { fullName, email, password: hash, status: "verified", dept },
    { upsert: true, returnDocument: "after" },
  );
  console.log(`ready: ${email}  (${fullName}, dept: ${dept})`);
}

console.log(`\nPassword for all: ${PASSWORD}`);
await mongoose.disconnect();
