import { connectDB } from "@/lib/connect";
import adminModel from "@/models/adminSchema";
import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("tkn")?.value;
    if (!token)
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    const { id } = jwt.verify(token, process.env.SECRET_KEY as string) as {
      id: string;
    };
    await connectDB();
    const user = await adminModel
      .findById(id)
      .select("fullName email dept status");
    if (!user || user.status !== "verified")
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    return NextResponse.json({
      success: true,
      fullName: user.fullName,
      email: user.email,
      dept: user.dept,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }
}
