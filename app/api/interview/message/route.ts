import { NextResponse, NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { evaluateAnswer, generateInterviewQuestion } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { interviewId, answer } = await req.json();
    if (!interviewId || typeof answer !== 'string') {
      return NextResponse.json({ error: 'Missing interviewId or answer' }, { status: 400 });
    }

    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: { messages: { orderBy: { createdAt: 'asc' }, take: 20 } }
    });

    if (!interview || interview.userId !== user.id) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    const lastQuestion = interview.messages.filter(m => m.sender === 'AI').pop()?.message || "";

    await prisma.interviewMessage.create({
      data: { interviewId, sender: 'USER', message: answer }
    });

    const evaluation = await evaluateAnswer(lastQuestion, answer);

    const historyContext = interview.messages.map(m => `${m.sender}: ${m.message}`).join('\n') + `\nUSER: ${answer}\nEvaluation of last answer: ${evaluation.feedback}\nAsk a highly targeted follow-up or a new technical question based on this history.`;
    
    const nextQuestion = await generateInterviewQuestion(interview.role, interview.difficulty ?? 'Medium', historyContext);

    await prisma.interviewMessage.create({
      data: { interviewId, sender: 'AI', message: nextQuestion }
    });

    return NextResponse.json({ success: true, evaluation, nextQuestion });

  } catch (error) {
    console.error('Interview message error:', error);
    return NextResponse.json({ error: 'Failed to process message' }, { status: 500 });
  }
}
