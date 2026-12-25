import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`enquiry:${ip}`, 10, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Please try again in ${limit.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const data = await req.json();
    const {
      institutionName,
      institutionType,
      contactPerson,
      designation,
      email,
      phone,
      city,
      programId,
      programTitle,
      expectedAttendees,
      preferredDate,
      preferredMode,
      message,
    } = data;

    const trimmedInst = (institutionName || "").trim();
    const trimmedContact = (contactPerson || "").trim();
    const trimmedEmail = (email || "").trim().toLowerCase();
    const cleanPhone = (phone || "").replace(/\D/g, "");

    if (!trimmedInst || trimmedInst.length < 2) {
      return NextResponse.json({ error: "Institution name is required." }, { status: 400 });
    }
    if (!trimmedContact || trimmedContact.length < 2) {
      return NextResponse.json({ error: "Contact person name is required." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      return NextResponse.json({ error: "A valid 10-digit phone number is required." }, { status: 400 });
    }

    const enquiry = await prisma.institutionEnquiry.create({
      data: {
        institutionName: trimmedInst,
        institutionType: (institutionType || "School").trim(),
        contactPerson: trimmedContact,
        designation: designation ? String(designation).trim() : null,
        email: trimmedEmail,
        phone: cleanPhone,
        city: city ? String(city).trim() : null,
        programId: programId || null,
        programTitle: programTitle ? String(programTitle).trim() : null,
        expectedAttendees: expectedAttendees ? parseInt(expectedAttendees, 10) || null : null,
        preferredDate: preferredDate ? String(preferredDate).trim() : null,
        preferredMode: (preferredMode || "In-Person").trim(),
        message: message ? String(message).trim() : null,
        status: "NEW",
      },
    });

    revalidatePath("/admin/programs");

    try {
      const { emailTemplates } = await import("@/lib/email");
      await emailTemplates.institutionEnquiryConfirmation(
        enquiry.email,
        enquiry.contactPerson,
        enquiry.institutionName,
        enquiry.programTitle || "Custom Institutional Program",
        enquiry.id
      );
      await emailTemplates.adminNotification(
        "New Institution Program Enquiry",
        `${enquiry.institutionName} (${enquiry.institutionType}) submitted an enquiry via ${enquiry.contactPerson} (${enquiry.phone}) for ${enquiry.programTitle || "Custom Program"}.`
      );
    } catch (e) {
      console.error("Failed to send institution enquiry emails:", e);
    }

    return NextResponse.json({ success: true, enquiry });
  } catch (error) {
    console.error("Institution enquiry error:", error);
    return NextResponse.json({ error: "Failed to submit enquiry." }, { status: 500 });
  }
}
