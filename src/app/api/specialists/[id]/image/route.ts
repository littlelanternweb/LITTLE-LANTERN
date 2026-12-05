import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serveOptimizedBase64Image } from "@/lib/image-cache";

export const dynamic = "force-dynamic";

export async function GET(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;

  try {
    const specialist = await prisma.specialist.findUnique({
      where: { id: params.id },
      select: { imageUrl: true },
    });

    if (!specialist || !specialist.imageUrl) {
      return new NextResponse(null, { status: 404 });
    }

    if (specialist.imageUrl.startsWith("data:image/")) {
      return await serveOptimizedBase64Image(req, `specialist:${params.id}`, specialist.imageUrl, 720);
    }

    if (specialist.imageUrl.startsWith("http") || specialist.imageUrl.startsWith("/")) {
      return NextResponse.redirect(new URL(specialist.imageUrl, req.url));
    }

    return new NextResponse(null, { status: 404 });
  } catch {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
