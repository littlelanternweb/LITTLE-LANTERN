import bcrypt from "bcryptjs";
import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { invalidateImageCache } from "@/lib/image-cache";
import { hashImageString, processSpecialistImage } from "@/lib/specialist-image";

const ALLOWED_ROLES = new Set(["SUPER_ADMIN", "ADMIN"]);

export function canManageSpecialists(role: string | undefined, hasPermissionFn: (r: any, p: string) => boolean, perm: string): boolean {
  if (!role) return false;
  return ALLOWED_ROLES.has(role) || hasPermissionFn(role, perm);
}

export async function parseSpecialistRequest(req: Request): Promise<{ data: any; file: File | null }> {
  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    const rawPayload = formData.get("payload");
    const data = typeof rawPayload === "string" && rawPayload.trim() ? JSON.parse(rawPayload) : {};
    const fileEntry = formData.get("file");
    const file = fileEntry instanceof File && fileEntry.size > 0 ? fileEntry : null;
    if (formData.get("removePhoto") === "true") {
      data.imageUrl = null;
    }
    return { data, file };
  }

  const data = await req.json();
  return { data, file: null };
}

export async function saveSpecialistData(
  id: string | null,
  rawData: any,
  file?: File | null
): Promise<{ success: true; id: string; imageUrl: string | null }> {
  const {
    services,
    removePhoto,
    id: _ignoredId,
    availability: _ignoredAvail,
    lockedSlots: _ignoredLocked,
    appointments: _ignoredAppts,
    user: _ignoredUser,
    ...rest
  } = rawData || {};

  // Normalize numeric and optional text fields
  if (!id || rest.experience !== undefined) rest.experience = Number(rest.experience) || 0;
  if (!id || rest.consultationFee !== undefined) rest.consultationFee = Number(rest.consultationFee) || 0;
  if (!id || rest.advanceAmount !== undefined) rest.advanceAmount = Number(rest.advanceAmount) || 0;
  if (!id || rest.payoutAmount !== undefined) rest.payoutAmount = Number(rest.payoutAmount) || 0;

  if (!id || rest.email !== undefined) {
    rest.email = rest.email && String(rest.email).trim() ? String(rest.email).trim().toLowerCase() : null;
  }

  if (!rest.designation || !String(rest.designation).trim()) {
    rest.designation = "Clinical Director";
  }

  // Handle photo cleanly (file upload takes precedence over base64/URL string)
  delete rest.imageUrl;
  const imageInput = removePhoto ? null : file ?? rawData?.imageUrl;
  const processedImage = await processSpecialistImage(imageInput);
  if (processedImage !== undefined) {
    rest.imageUrl = processedImage;
  } else if (!id) {
    rest.imageUrl = null;
  }

  const serviceIds: string[] = Array.isArray(services)
    ? services.map((s: any) => (typeof s === "string" ? s : s?.id)).filter(Boolean)
    : [];

  let saved: { id: string; email: string | null; name: string; status: string; userId: string | null; imageUrl: string | null };

  if (id) {
    saved = await prisma.specialist.update({
      where: { id },
      data: {
        ...rest,
        ...(Array.isArray(services)
          ? {
              services: {
                set: serviceIds.map((serviceId) => ({ id: serviceId })),
              },
            }
          : {}),
      },
      select: { id: true, email: true, name: true, status: true, userId: true, imageUrl: true },
    });
  } else {
    saved = await prisma.specialist.create({
      data: {
        ...rest,
        ...(serviceIds.length > 0
          ? {
              services: {
                connect: serviceIds.map((serviceId) => ({ id: serviceId })),
              },
            }
          : {}),
      },
      select: { id: true, email: true, name: true, status: true, userId: true, imageUrl: true },
    });
  }

  if (saved.email && saved.status === "ACTIVE" && !saved.userId) {
    await setupFacultyUser(saved);
  }

  invalidateImageCache(`specialist:${saved.id}`);
  revalidateSpecialistPaths(saved.id);

  return {
    success: true,
    id: saved.id,
    imageUrl: saved.imageUrl
      ? `/api/specialists/${saved.id}/image?v=${hashImageString(saved.imageUrl)}`
      : null,
  };
}

export function revalidateSpecialistPaths(id: string) {
  revalidatePath("/");
  revalidatePath("/admin/specialists");
  revalidatePath("/admin/accounting");
  revalidatePath("/specialists");
  revalidatePath(`/specialists/${id}`);
}

export async function setupFacultyUser(specialist: { id: string; email: string | null; name: string }) {
  if (!specialist.email) return;
  try {
    const existingUser = await prisma.user.findUnique({ where: { email: specialist.email } });
    if (existingUser) {
      await prisma.specialist.update({ where: { id: specialist.id }, data: { userId: existingUser.id } });
      return;
    }

    const tempPassword = crypto.randomBytes(8).toString("hex");
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    const newUser = await prisma.user.create({
      data: {
        name: specialist.name,
        email: specialist.email,
        password: hashedPassword,
        role: "FACULTY",
      },
    });

    await prisma.specialist.update({ where: { id: specialist.id }, data: { userId: newUser.id } });

    const { emailTemplates } = await import("@/lib/email");
    try {
      if (emailTemplates.facultyWelcome) {
        await emailTemplates.facultyWelcome(specialist.email, specialist.name, tempPassword);
      }
    } catch (e) {
      console.error("Failed to send faculty welcome email", e);
    }
  } catch (err) {
    console.error("Faculty user setup error:", err);
  }
}
