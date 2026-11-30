import { getAdmin } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const admin = await getAdmin(req);
  if (!admin)
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  return NextResponse.json({
    success: true,
    fullName: admin.fullName,
    email: admin.email,
    dept: admin.dept,
  });
}
