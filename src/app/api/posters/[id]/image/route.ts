import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  
  try {
    const poster = await prisma.poster.findUnique({
      where: { id: params.id },
      select: { imageUrl: true }
    });

    if (!poster || !poster.imageUrl) {
      return new NextResponse(null, { status: 404 });
    }

    // Check if it's a base64 string
    const match = poster.imageUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const base64Data = match[2];
      const buffer = Buffer.from(base64Data, 'base64');
      
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": mimeType,
          "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
        }
      });
    }

    // If it's a regular URL
    if (poster.imageUrl.startsWith("http") || poster.imageUrl.startsWith("/")) {
      return NextResponse.redirect(new URL(poster.imageUrl, req.url));
    }

    return new NextResponse(null, { status: 404 });
  } catch (error) {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
