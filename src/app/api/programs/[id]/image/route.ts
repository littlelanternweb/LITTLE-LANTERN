import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serveOptimizedBase64Image } from "@/lib/image-cache";

export const dynamic = "force-dynamic";

export async function GET(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;

  try {
    const program = await prisma.program.findUnique({
      where: { id: params.id },
      select: { imageUrl: true },
    });

    if (!program || !program.imageUrl) {
      return new NextResponse(null, { status: 404 });
    }

    if (program.imageUrl.startsWith("data:image/")) {
      return await serveOptimizedBase64Image(req, `program:${params.id}`, program.imageUrl, 1200);
    }

    if (program.imageUrl.startsWith("http") || program.imageUrl.startsWith("/")) {
      return NextResponse.redirect(new URL(program.imageUrl, req.url));
    }

    return new NextResponse(null, { status: 404 });
  } catch {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
