import { NextResponse, NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        interviews: {
          include: { feedback: true },
          orderBy: { createdAt: "desc" },
        },
        resumes: {
          include: { atsReport: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!currentUser) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    const safeJSONParse = (str: string | null | undefined, fallback: any = []) => {
      try {
        if (!str || str.trim() === '') return fallback;
        return JSON.parse(str);
      } catch (e) {
        return fallback;
      }
    };

    const atsReports = currentUser.resumes
      .filter((resume) => resume.atsReport)
      .map((resume) => ({
        score: resume.atsReport!.score,
        createdAt: resume.createdAt.toISOString(),
        matchedKeywords: safeJSONParse(resume.atsReport!.matchedKeywords),
        missingKeywords: safeJSONParse(resume.atsReport!.missingKeywords),
        suggestions: safeJSONParse(resume.atsReport!.suggestions),
      }));

    const latestATSReport = atsReports.length > 0 ? atsReports[0] : null;
    const interviewCount = currentUser.interviews.length;
    const resumeCount = currentUser.resumes.length;
    const feedbackScores = currentUser.interviews
      .filter((interview) => interview.feedback !== null)
      .map((interview) => interview.feedback!.score);
    const averageRating =
      feedbackScores.length > 0
        ? Number((feedbackScores.reduce((acc, score) => acc + score, 0) / feedbackScores.length / 10).toFixed(1))
        : 0;

    const interviews = currentUser.interviews.map((interview) => ({
      role: interview.role,
      difficulty: interview.difficulty ?? "Unknown",
      createdAt: interview.createdAt.toISOString(),
      feedback: interview.feedback
        ? {
            score: interview.feedback.score,
            summary: interview.feedback.finalFeedback,
            strengths: interview.feedback.strengths,
            weaknesses: interview.feedback.weaknesses,
          }
        : null,
    }));

    return NextResponse.json({
      user: {
        name: currentUser.name,
        email: currentUser.email,
        profileImage: currentUser.profileImage,
      },
      interviewCount,
      resumeCount,
      latestATSReport,
      atsReports,
      averageRating,
      interviews,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}