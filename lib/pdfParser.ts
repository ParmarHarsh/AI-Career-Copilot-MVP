/**
 * PDF Parser Module
 *
 * Extracts plain text from PDF files using the pdf-parse library.
 * This is the first step in the resume ingestion pipeline.
 */

const pdfParse = require('pdf-parse') as any;

/**
 * Parses a PDF buffer and returns the extracted plain text.
 * 
 * @param fileBuffer - The PDF file as a Buffer
 * @returns Plain text content extracted from the PDF
 * @throws Error if PDF parsing fails
 */
export async function parsePDF(fileBuffer: Buffer): Promise<string> {
  const data = await pdfParse(fileBuffer);
  return data.text;
}
