import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize the Gemini API
// Ensure process.env.GEMINI_API_KEY is set in production
const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "dummy-key";
const genAI = new GoogleGenerativeAI(apiKey);

function extractJson(text: string) {
  const match = text.match(/```(?:json)?\n?([\s\S]*?)```/);
  if (match) {
    return JSON.parse(match[1].trim());
  }
  // Try to find first { and last }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end !== -1) {
    return JSON.parse(text.slice(start, end + 1));
  }
  return JSON.parse(text);
}

export async function extractTextFromDocument(base64Data: string, mimeType: string): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const prompt = "Extract all text from this document accurately, preserving its structure and formatting. If it's an image, perform OCR and return the text. Return ONLY the raw text.";
    
    const result = await model.generateContent([
      prompt,
      { inlineData: { data: base64Data, mimeType } }
    ]);
    
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Error extracting text with Gemini:", error);
    throw new Error("Failed to extract text from document using AI.");
  }
}

export async function analyzeResumeWithGemini(resumeText: string) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    
    const prompt = `
      Act as an expert ATS (Applicant Tracking System) and senior recruiter.
      Analyze the following resume text and provide:
      1. An ATS score out of 100.
      2. A list of key matched keywords found in the resume.
      3. 3-5 missing critical keywords based on standard tech industry expectations.
      4. 3 brief, actionable suggestions for improvement.
      
      Resume text:
      ${resumeText}
      
      Return ONLY a valid JSON object with the following structure:
      {
        "score": number,
        "matchedKeywords": string[],
        "missingKeywords": string[],
        "suggestions": string[]
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Use robust JSON extraction
    return extractJson(text);
  } catch (error: any) {
  console.error(
    "FULL GEMINI OCR ERROR:",
    JSON.stringify(error, null, 2)
  );

  throw error;
}
}

export async function generateInterviewQuestion(role: string, difficulty: string, previousContext: string = "", retries = 3): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash"});
    
    const prompt = `
      Act as a technical interviewer for a ${role} position.
      The interview difficulty is ${difficulty}.
      
      ${previousContext ? `Previous context: ${previousContext}` : 'This is the first question.'}
      
      Ask one highly relevant, specific interview question. If this is the first question, ask for an introduction.
      If it's a technical question, make it practical and scenario-based.
      Keep it concise and conversational, like a real human interviewer.
      Return ONLY the question string, nothing else.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text() || "Could you tell me more about your experience?";
  } catch (error: any) {
    console.error(`Error generating question (Retries left: ${retries}):`, error);
    
    if (retries > 0 && error?.status === 429) {
      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, 1500 * (4 - retries)));
      return generateInterviewQuestion(role, difficulty, previousContext, retries - 1);
    }
    
    if (error?.status === 429) {
      return "You have reached the AI rate limit. Please try again later. For now, tell me about your most challenging project.";
    }
    return "Could you tell me more about your recent project experience?";
  }
}

export async function evaluateAnswer(question: string, answer: string, retries = 3): Promise<any> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash"});
    
    const prompt = `
      You are an expert technical interviewer evaluating an answer.
      Question asked: "${question}"
      Candidate's answer: "${answer}"
      
      Provide a brief evaluation of the answer. Give a score out of 100, identify strengths, and point out areas for improvement.
      Return ONLY a valid JSON object with this structure:
      {
        "score": number,
        "feedback": string
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    return extractJson(text);
  } catch (error: any) {
    console.error(`Error evaluating answer (Retries left: ${retries}):`, error);
    if (retries > 0 && error?.status === 429) {
      await new Promise(resolve => setTimeout(resolve, 1500 * (4 - retries)));
      return evaluateAnswer(question, answer, retries - 1);
    }
    return { score: 70, feedback: "Good answer, but could use more specific technical details." };
  }
}

export async function generateFinalFeedback(chatHistory: string) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    
    const prompt = `
      You are an expert technical interviewer. Review the following interview chat history:
      ${chatHistory}
      
      Provide a comprehensive evaluation of the candidate.
      Return ONLY a valid JSON object with this structure:
      {
        "score": number,
        "feedbackText": string,
        "strengths": string,
        "weaknesses": string
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    return extractJson(text);
  } catch (error: any) {
    console.error("Error generating final feedback:", error);
    return { score: 75, feedbackText: "Good effort overall.", strengths: "Communicated well", weaknesses: "Needs more technical depth" };
  }
}
