import { NextResponse, NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { generateInterviewQuestion } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const role = typeof body?.role === 'string' ? body.role.trim() : '';
    const difficulty = typeof body?.difficulty === 'string' && body.difficulty.trim() ? body.difficulty.trim() : 'Medium';
    const type = typeof body?.type === 'string' && body.type.trim() ? body.type.trim() : undefined;

    if (!role) {
      return NextResponse.json({ error: 'Missing interview role' }, { status: 400 });
    }

    const interview = await prisma.interview.create({
      data: {
        userId: user.id,
        role,
        difficulty,
        type,
      },
    });

    const firstQuestion = await generateInterviewQuestion(
      role,
      difficulty,
      'This is the start of the interview. Ask for an introduction or basic overview related to the role.'
    );

    await prisma.interviewMessage.create({
      data: {
        interviewId: interview.id,
        sender: 'AI',
        message: firstQuestion || 'Welcome to your interview. Please tell me about your experience.',
      },
    });

    return NextResponse.json({
      success: true,
      interviewId: interview.id,
      question: firstQuestion,
    });

  } catch (error) {
    console.error('Interview start error:', error);
    return NextResponse.json({ error: 'Failed to start interview' }, { status: 500 });
  }
}
