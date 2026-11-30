import { connectDB } from "@/lib/connect";
import adminModel from "@/models/adminSchema";
import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";

export async function getAdmin(req: NextRequest) {
  const secret = process.env.SECRET_KEY;
  const token = req.cookies.get("tkn")?.value;
  if (!secret || !token) return null;
  try {
    const { id } = jwt.verify(token, secret, { algorithms: ["HS256"] }) as {
      id: string;
    };
    await connectDB();
    const user = await adminModel
      .findById(id)
      .select("fullName email dept status");
    return user && user.status === "verified" ? user : null;
  } catch {
    return null;
  }
}
