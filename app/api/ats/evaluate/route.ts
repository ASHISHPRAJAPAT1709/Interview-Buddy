import { NextResponse, NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { analyzeResumeWithGemini } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await req.json();
    const resumeId = typeof body.resumeId === 'string' ? body.resumeId : null;
    if (!resumeId) {
      return NextResponse.json({ error: 'Missing resumeId' }, { status: 400 });
    }

    const resume = await prisma.resume.findFirst({
      where: { id: resumeId, userId: user.id }
    });

    if (!resume) {
      return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
    }

    const atsResult = await analyzeResumeWithGemini(resume.parsedText);

    const report = await prisma.aTSReport.upsert({
      where: { resumeId: resume.id },
      update: {
        score: atsResult.score ?? 0,
        matchedKeywords: JSON.stringify(atsResult.matchedKeywords ?? []),
        missingKeywords: JSON.stringify(atsResult.missingKeywords ?? []),
        suggestions: JSON.stringify(atsResult.suggestions ?? []),
      },
      create: {
        resumeId: resume.id,
        score: atsResult.score ?? 0,
        matchedKeywords: JSON.stringify(atsResult.matchedKeywords ?? []),
        missingKeywords: JSON.stringify(atsResult.missingKeywords ?? []),
        suggestions: JSON.stringify(atsResult.suggestions ?? []),
      }
    });

    return NextResponse.json({ success: true, report });
  } catch (error) {
    console.error('ATS evaluation error:', error);
    return NextResponse.json({ error: 'Failed to evaluate resume' }, { status: 500 });
  }
}
