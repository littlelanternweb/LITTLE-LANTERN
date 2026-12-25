import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp, isSafeHttpUrl } from "@/lib/security";

function isAllowedApplicationAsset(value: unknown): boolean {
  if (value === undefined || value === null || value === "") return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    isSafeHttpUrl(trimmed) ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("data:application/pdf")
  );
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`application:${ip}`, 8, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many applications submitted. Please try again in ${limit.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await request.json();

    const requiredFields = ["name", "email", "phone", "position", "qualifications", "experience"] as const;
    for (const field of requiredFields) {
      if (typeof body[field] !== "string" || !body[field].trim()) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    if (!isAllowedApplicationAsset(body.resumeUrl) || !isAllowedApplicationAsset(body.photoUrl)) {
      return NextResponse.json({ error: "Invalid attachment URL format" }, { status: 400 });
    }
    
    // Create the application in the DB
    const application = await prisma.jobApplication.create({
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        position: body.position, // e.g., "Special Educator" or the specific JobOpening title
        category: body.category || "Consultant",
        jobOpeningId: body.jobOpeningId || null,
        qualifications: body.qualifications,
        experience: body.experience,
        currentOrg: body.currentOrg || null,
        specialisation: body.specialisation || null,
        resumeUrl: body.resumeUrl,
        photoUrl: body.photoUrl || null,
        message: body.message || null,
        status: "NEW", // Default status
        metadata: body.metadata || null,
      },
    });

    // Send Emails
    try {
      const { emailTemplates } = await import("@/lib/email");
      await emailTemplates.applicationReceived(application.email, application.name, application.position);
      
      await emailTemplates.adminNotification(
        "New Job Application Received",
        `${application.name} has applied for the ${application.position} position.`
      );
    } catch (emailError) {
      console.error("Failed to send emails:", emailError);
    }

    return NextResponse.json({
      success: true,
      message: "Application submitted successfully",
      application,
    });
  } catch (error: any) {
    console.error("Failed to submit application:", error);
    return NextResponse.json(
      { error: "Failed to submit application." },
      { status: 500 }
    );
  }
}
