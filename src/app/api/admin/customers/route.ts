import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.CUSTOMERS_MANAGE))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    
    const normalizedEmail =
      typeof body.email === "string" && body.email.trim() !== ""
        ? body.email.trim().toLowerCase()
        : null;

    // Create customer and child
    const customer = await prisma.customer.create({
      data: {
        name: String(body.parentName || "").trim(),
        email: normalizedEmail,
        phone: String(body.phone || "").trim(),
        children: {
          create: {
            name: String(body.childName || "").trim(),
            age: parseInt(body.age, 10) || 0,
            gender: body.gender || "Male",
            relationship: body.relationship || "Parent",
          }
        }
      },
      include: {
        children: true,
        _count: {
          select: { appointments: true }
        }
      }
    });

    revalidatePath("/admin/customers");
    revalidatePath("/admin/appointments");
    return NextResponse.json(customer);
  } catch (error: any) {
    console.error("Failed to create customer:", error);
    return NextResponse.json(
      { error: "Failed to create customer." },
      { status: 500 }
    );
  }
}
