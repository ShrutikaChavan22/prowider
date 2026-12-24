
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import TestToolsClient from "./test-tools-client";
import { verifyTestToolsSession } from "@/lib/test-tools-auth";

export default async function TestToolsPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get("test_tools_session")?.value;

  if (!verifyTestToolsSession(session)) {
    redirect("/test-tools/login");
  }

  return <TestToolsClient />;
}
