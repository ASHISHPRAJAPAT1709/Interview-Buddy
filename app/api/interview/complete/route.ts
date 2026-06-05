import { NextResponse, NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { generateFinalFeedback } from '@/lib/gemini';
import { getUserFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const interviewId = typeof body.interviewId === 'string' ? body.interviewId : null;

    if (!interviewId) {
      return NextResponse.json({ error: 'Missing interviewId' }, { status: 400 });
    }

    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: { messages: { orderBy: { createdAt: 'asc' } } }
    });

    if (!interview || interview.userId !== user.id) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    const chatHistory = interview.messages
      .map((message) => `${message.sender}: ${message.message}`)
      .join('\n\n');

    const feedbackData = await generateFinalFeedback(chatHistory);

    const feedback = await prisma.feedback.upsert({
      where: { interviewId },
      update: {
        score: feedbackData.score ?? 0,
        finalFeedback: feedbackData.feedbackText ?? '',
        strengths: feedbackData.strengths ?? '',
        weaknesses: feedbackData.weaknesses ?? ''
      },
      create: {
        interviewId,
        score: feedbackData.score ?? 0,
        finalFeedback: feedbackData.feedbackText ?? '',
        strengths: feedbackData.strengths ?? '',
        weaknesses: feedbackData.weaknesses ?? ''
      }
    });

    return NextResponse.json({ success: true, feedback });
  } catch (error) {
    console.error('Interview complete error:', error);
    return NextResponse.json({ error: 'Failed to complete interview' }, { status: 500 });
  }
}
