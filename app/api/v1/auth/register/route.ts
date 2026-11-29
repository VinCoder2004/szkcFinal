import { NextRequest, NextResponse } from "next/server";
import adminModel from "@/models/adminSchema";
import { connectDB } from "@/lib/connect";
import bcrypt from "bcryptjs";

export async function POST(req:NextRequest){
    const { email, password } = await req.json();
    try {
        if(!email || !password) return NextResponse.json({success: false, message: "Invalid parameters"}, {status: 400});
        await connectDB();
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new adminModel({email, password:hashedPassword});
        await newUser.save();
        return NextResponse.json({success: true, message: "Admin registered successfully"}, {status: 200})
    } catch (error) {
      const err = error instanceof Error ? error.message : "Server Unreachable";
      return NextResponse.json({success: false, message: err}, {status: 500});
    }
}