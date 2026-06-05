import { NextResponse, NextRequest } from 'next/server';
import mammoth from 'mammoth';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { extractTextFromDocument } from '@/lib/gemini';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File size exceeds the 5MB limit' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let parsedText = '';

    const fileExt = file.name.toLowerCase().split('.').pop();
    const isPdf = file.type === "application/pdf" || fileExt === "pdf";
    const isDocx = file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || fileExt === "docx";
    const isTxt = file.type === "text/plain" || fileExt === "txt";
    const isImage = file.type.startsWith("image/") || ["jpg", "jpeg", "png", "webp"].includes(fileExt || '');

    if (isPdf || isImage) {
      try {
        const mimeType = isPdf ? "application/pdf" : file.type || "image/jpeg";
        parsedText = await extractTextFromDocument(buffer.toString('base64'), mimeType);
      } catch (aiError) {
        console.error('Gemini extraction error:', aiError);
        return NextResponse.json({ error: 'Failed to extract text from PDF/Image using AI OCR.' }, { status: 400 });
      }
    } else if (isDocx) {
      try {
        const result = await mammoth.extractRawText({ buffer });
        parsedText = result.value;
      } catch (docxError) {
        console.error('DOCX parsing error:', docxError);
        return NextResponse.json({ error: 'Failed to parse DOCX file' }, { status: 400 });
      }
    } else if (isTxt) {
      parsedText = buffer.toString('utf-8');
    } else {
      return NextResponse.json(
        {
          error: "Only PDF, DOCX, TXT, JPG, JPEG, PNG and WEBP formats are supported.",
        },
        {
          status: 400,
        }
      );
    }
    
    if (!parsedText || parsedText.trim().length === 0) {
       return NextResponse.json({ error: 'Could not extract any text from the uploaded file.' }, { status: 400 });
    }

    const resume = await prisma.resume.create({
      data: {
        userId: user.id,
        parsedText,
      },
    });

    return NextResponse.json({ success: true, resumeId: resume.id });
  } catch (error) {
    console.error('Resume upload error:', error);
    return NextResponse.json({ error: 'Failed to process resume' }, { status: 500 });
  }
}
