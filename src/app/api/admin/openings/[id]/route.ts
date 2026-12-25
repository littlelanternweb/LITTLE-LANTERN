import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/permissions';
import { isAuthorizedAdmin } from '@/lib/security';
import { prisma } from '@/lib/db';

export async function PATCH(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorizedAdmin(session, PERMISSIONS.APPLICATIONS_MANAGE)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await props.params;
    const data = await req.json();
    const opening = await prisma.jobOpening.update({
      where: { id: params.id },
      data: { isPublished: data.isPublished }
    });
    return NextResponse.json(opening);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update opening' }, { status: 500 });
  }
}

export async function DELETE(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorizedAdmin(session, PERMISSIONS.APPLICATIONS_MANAGE)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await props.params;
    
    // Unlink any applications associated with this job opening before deleting it
    await prisma.jobApplication.updateMany({
      where: { jobOpeningId: params.id },
      data: { jobOpeningId: null }
    });
    
    await prisma.jobOpening.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete opening' }, { status: 500 });
  }
}
