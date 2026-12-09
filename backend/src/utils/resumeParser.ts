import path from 'node:path';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';
import { BadRequestError } from './errors';

/**
 * Extracts plain text from an in-memory resume buffer (.pdf, .docx, or .txt).
 */
export async function extractResumeText(file: Express.Multer.File): Promise<string> {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype.toLowerCase();

  let extracted = '';

  if (mime === 'application/pdf' || ext === '.pdf') {
    const parsed = await pdfParse(file.buffer);
    extracted = parsed.text;
  } else if (
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ext === '.docx'
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    extracted = result.value;
  } else if (mime === 'text/plain' || ext === '.txt') {
    extracted = file.buffer.toString('utf-8');
  } else {
    throw new BadRequestError('Unsupported resume format. Please upload a .pdf, .docx, or .txt file');
  }

  const normalized = extracted.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    throw new BadRequestError('Could not extract readable text from the uploaded resume');
  }

  return normalized;
}
