import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serveOptimizedBase64Image } from "@/lib/image-cache";

export const dynamic = "force-dynamic";

export async function GET(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;

  try {
    const poster = await prisma.poster.findUnique({
      where: { id: params.id },
      select: { imageUrl: true },
    });

    if (!poster || !poster.imageUrl) {
      return new NextResponse(null, { status: 404 });
    }

    if (poster.imageUrl.startsWith("data:image/")) {
      return await serveOptimizedBase64Image(req, `poster:${params.id}`, poster.imageUrl, 1400);
    }

    if (poster.imageUrl.startsWith("http") || poster.imageUrl.startsWith("/")) {
      return NextResponse.redirect(new URL(poster.imageUrl, req.url));
    }

    return new NextResponse(null, { status: 404 });
  } catch {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
