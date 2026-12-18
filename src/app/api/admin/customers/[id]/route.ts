import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (
      !session ||
      (role !== "SUPER_ADMIN" &&
        role !== "ADMIN" &&
        !hasPermission(role, PERMISSIONS.CUSTOMERS_MANAGE))
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const name = String(body.name || body.parentName || "").trim();
    const phone = String(body.phone || "").trim();
    const normalizedEmail =
      typeof body.email === "string" && body.email.trim() !== ""
        ? body.email.trim().toLowerCase()
        : null;

    if (!name || !phone) {
      return NextResponse.json({ error: "Parent name and phone are required." }, { status: 400 });
    }

    const updatedCustomer = await prisma.$transaction(async (tx) => {
      await tx.customer.update({
        where: { id },
        data: {
          name,
          phone,
          email: normalizedEmail,
        },
      });

      if (Array.isArray(body.children)) {
        for (const ch of body.children) {
          if (ch.id) {
            await tx.child.update({
              where: { id: ch.id },
              data: {
                name: String(ch.name || "").trim(),
                age: ch.age !== undefined && ch.age !== "" ? parseInt(ch.age, 10) || 0 : null,
                gender: ch.gender || "Male",
                relationship: ch.relationship || "Parent",
              },
            });
          } else if (ch.name && String(ch.name).trim()) {
            await tx.child.create({
              data: {
                customerId: id,
                name: String(ch.name).trim(),
                age: ch.age !== undefined && ch.age !== "" ? parseInt(ch.age, 10) || 0 : 0,
                gender: ch.gender || "Male",
                relationship: ch.relationship || "Parent",
              },
            });
          }
        }
      }

      if (body.newChild && body.newChild.name && String(body.newChild.name).trim()) {
        await tx.child.create({
          data: {
            customerId: id,
            name: String(body.newChild.name).trim(),
            age: body.newChild.age !== undefined && body.newChild.age !== "" ? parseInt(body.newChild.age, 10) || 0 : 0,
            gender: body.newChild.gender || "Male",
            relationship: body.newChild.relationship || "Parent",
          },
        });
      }

      return tx.customer.findUnique({
        where: { id },
        include: {
          children: true,
          _count: { select: { appointments: true } },
        },
      });
    });

    revalidatePath("/admin/customers");
    revalidatePath(`/admin/customers/${id}`);
    revalidatePath("/admin/appointments");

    return NextResponse.json(updatedCustomer);
  } catch (error: any) {
    console.error("[CUSTOMER_UPDATE]", error);
    return NextResponse.json(
      { error: error?.code === "P2002" ? "Email already belongs to another customer." : "Failed to update customer." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const role = session?.user?.role;
    if (!session || (role !== "SUPER_ADMIN" && role !== "ADMIN")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;

    // Get all appointments for this customer to delete their associated records
    const apps = await prisma.appointment.findMany({ where: { customerId: id }, select: { id: true } });
    const appIds = apps.map(a => a.id);

    await prisma.$transaction([
      ...(appIds.length > 0 ? [
        prisma.payment.deleteMany({ where: { appointmentId: { in: appIds } } }),
        prisma.transaction.deleteMany({ where: { appointmentId: { in: appIds } } }),
      ] : []),
      prisma.invoice.deleteMany({ where: { OR: [{ customerId: id }, ...(appIds.length > 0 ? [{ appointmentId: { in: appIds } }] : [])] } }),
      prisma.appointment.deleteMany({ where: { customerId: id } }),
      prisma.child.deleteMany({ where: { customerId: id } }),
      prisma.customerNote.deleteMany({ where: { customerId: id } }),
      prisma.customer.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[CUSTOMER_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
