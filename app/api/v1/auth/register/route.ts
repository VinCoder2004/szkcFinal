import { NextRequest, NextResponse } from "next/server";
import adminModel from "@/models/adminSchema";
import { connectDB } from "@/lib/connect";
import bcrypt from "bcryptjs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const { fullName, email, password } = await req.json();

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      fullName.trim().length > 100 ||
      typeof email !== "string" ||
      email.length > 254 ||
      !EMAIL.test(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 72
    )
      return NextResponse.json(
        { success: false, message: "Invalid parameters" },
        { status: 400 },
      );
    await connectDB();
    if (await adminModel.exists({ email }))
      return NextResponse.json(
        { success: false, message: "Admin already exists" },
        { status: 409 },
      );
    const hashedPassword = await bcrypt.hash(password, 10);
    await new adminModel({
      fullName: fullName.trim(),
      email,
      password: hashedPassword,
    }).save();
    return NextResponse.json(
      { success: true, message: "Admin registered successfully" },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { success: false, message: "Server Unreachable" },
      { status: 500 },
    );
  }
}
