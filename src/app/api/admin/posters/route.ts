import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const posters = await prisma.poster.findMany({
      orderBy: { displayOrder: "asc" },
    });
    return NextResponse.json(posters);
  } catch (error) {
    return NextResponse.json({ error: "Error fetching posters" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { title, imageUrl, isActive, displayOrder, duration } = body;

    const poster = await prisma.poster.create({
      data: {
        title,
        imageUrl,
        isActive: isActive ?? true,
        displayOrder: displayOrder ?? 0,
        duration: duration ?? 5000,
      },
    });

    revalidatePath("/");

    const { imageUrl: _, ...posterWithoutImage } = poster;

    return NextResponse.json(posterWithoutImage);
  } catch (error) {
    return NextResponse.json({ error: "Error creating poster" }, { status: 500 });
  }
}
