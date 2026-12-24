
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyTestToolsSession } from "@/lib/test-tools-auth";

export async function GET() {
  const cookieStore = await cookies();
  const session = cookieStore.get("test_tools_session")?.value;

  const authenticated = verifyTestToolsSession(session);

  return NextResponse.json(
    { authenticated },
    { status: authenticated ? 200 : 401 }
  );
}
