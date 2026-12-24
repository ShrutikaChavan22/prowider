
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import TestToolsClient from "./test-tools-client";
import { verifyTestToolsSession } from "@/lib/test-tools-auth";

export default function TestToolsPage() {
  return (
    <Suspense
      fallback={
        <main>
          <p>Loading protected test tools...</p>
        </main>
      }
    >
      <AuthenticatedTestTools />
    </Suspense>
  );
}

async function AuthenticatedTestTools() {
  const cookieStore = await cookies();
  const session = cookieStore.get("test_tools_session")?.value;

  if (!verifyTestToolsSession(session)) {
    redirect("/test-tools/login");
  }

  return <TestToolsClient />;
}
