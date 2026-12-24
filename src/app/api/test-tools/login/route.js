
import { NextResponse } from "next/server";
import { createTestToolsSession } from "@/lib/test-tools-auth";

export async function POST(request) {
  try {
    const { password } = await request.json();

    const expectedPassword = process.env.TEST_TOOLS_PASSWORD;

    if (!expectedPassword) {
      return NextResponse.json(
        { success: false, message: "Security configuration missing." },
        { status: 500 }
      );
    }

    if (
      typeof password !== "string" ||
      password !== expectedPassword
    ) {
      return NextResponse.json(
        { success: false, message: "Incorrect password." },
        { status: 401 }
      );
    }

    const session = createTestToolsSession();

    const response = NextResponse.json({
      success: true,
      message: "Test Tools login successful.",
    });

    response.cookies.set("test_tools_session", session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 8 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("Test Tools login error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to log in." },
      { status: 500 }
    );
  }
}
