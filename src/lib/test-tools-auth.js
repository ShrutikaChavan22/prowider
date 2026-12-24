
import { createHmac, timingSafeEqual } from "crypto";

export function createTestToolsSession() {
  const timestamp = Date.now().toString();

  const signature = createHmac(
    "sha256",
    process.env.TEST_TOOLS_SESSION_SECRET
  )
    .update(timestamp)
    .digest("hex");

  return `${timestamp}.${signature}`;
}

export function verifyTestToolsSession(session) {
  try {
    if (!process.env.TEST_TOOLS_SESSION_SECRET || !session) {
      return false;
    }

    const [timestamp, signature] = session.split(".");

    if (!timestamp || !signature || !/^\d+$/.test(timestamp)) {
      return false;
    }

    const age = Date.now() - Number(timestamp);

    // Session expires after 8 hours.
    if (age < 0 || age > 8 * 60 * 60 * 1000) {
      return false;
    }

    const expected = createHmac(
      "sha256",
      process.env.TEST_TOOLS_SESSION_SECRET
    )
      .update(timestamp)
      .digest("hex");

    const actualBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expected, "hex");

    return (
      actualBuffer.length === expectedBuffer.length &&
      timingSafeEqual(actualBuffer, expectedBuffer)
    );
  } catch {
    return false;
  }
}
