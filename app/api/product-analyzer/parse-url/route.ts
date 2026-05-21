import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    success: false,
    message: "Automatic URL parsing is not enabled yet. Please enter product details manually."
  });
}
