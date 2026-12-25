import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/permissions';
import { isAuthorizedAdmin } from '@/lib/security';
import { prisma } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorizedAdmin(session, PERMISSIONS.APPLICATIONS_MANAGE)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await req.json();
    const opening = await prisma.jobOpening.create({
      data: {
        title: data.title,
        department: data.department,
        location: data.location,
        experience: data.experience,
        type: data.type,
        description: data.description,
        requirements: data.requirements,
      }
    });
    return NextResponse.json(opening);
  } catch (error) {
    console.error('Failed to create opening:', error);
    return NextResponse.json({ error: 'Failed to create opening' }, { status: 500 });
  }
}
