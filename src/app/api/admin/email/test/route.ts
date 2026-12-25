import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { checkRateLimit, isAuthorizedAdmin } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorizedAdmin(session, PERMISSIONS.SETTINGS_MANAGE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session?.user as any)?.id || "admin";
    const rl = checkRateLimit(`test-email:${userId}`, 5, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many test emails sent. Wait a minute." }, { status: 429 });
    }

    const { email } = await request.json();
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return NextResponse.json({ error: "Valid recipient email is required." }, { status: 400 });
    }

    const { emailTemplates } = await import("@/lib/email");
    const result = await emailTemplates.testEmail(email.trim());

    if (result && result.success) {
      return NextResponse.json({ success: true });
    } else {
      throw new Error("Failed to send");
    }
  } catch (error) {
    console.error("Test Email Error:", error);
    return NextResponse.json({ error: "Failed to send test email." }, { status: 500 });
  }
}
