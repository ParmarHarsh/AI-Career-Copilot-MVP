/**
 * Resume Upload API Route
 * 
 * POST /api/resume/upload
 * 
 * Handles PDF file uploads from the client.
 * Pipeline:
 * 1. Receive multipart form data with PDF file
 * 2. Parse PDF to plain text
 * 3. Validate extracted text length
 * 4. Store raw resume text in Supabase
 * 5. Return resume record with ID for further processing
 * 
 * This is the first step in the resume analysis pipeline.
 * Downstream: analysis, embedding, gap analysis, tailoring.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import type { File, Fields, Files } from 'formidable';
import fs from 'fs';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { parsePDF } from '../../../lib/pdfParser';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  await new Promise<void>((resolve) => {
    const form = formidable({ keepExtensions: true });

    form.parse(
      req,
      async (err: Error | null, fields: Fields, files: Files) => {
        try {
          if (err) {
            res.status(500).json({ error: err.message });
            return resolve();
          }

          // ---- FILE ----
          const uploadedFile = files.file;
          if (!uploadedFile) {
            res.status(400).json({ error: 'No file uploaded' });
            return resolve();
          }

          const file: File = Array.isArray(uploadedFile)
            ? uploadedFile[0]
            : uploadedFile;

          // ---- READ FILE (ASYNC) ----
          const buffer = await fs.promises.readFile(file.filepath);

          // ---- PARSE PDF ----
          const text = await parsePDF(buffer);

          // ---- CLEANUP TEMP FILE ----
          await fs.promises.unlink(file.filepath);

          // ---- VALIDATE TEXT ----
          if (!text || text.trim().length < 50) {
            res.status(400).json({
              error: 'Could not extract meaningful text from PDF',
            });
            return resolve();
          }

          // ---- USER ID ----
          const rawUserId = fields.user_id;
          if (!rawUserId) {
            res.status(400).json({ error: 'user_id missing' });
            return resolve();
          }

          const userId = Array.isArray(rawUserId)
            ? rawUserId[0]
            : rawUserId;

          // ---- INSERT ----
          const { data, error } = await supabaseAdmin
            .from('resumes')
            .insert({
              user_id: userId as string,
              raw_text: text,
            })
            .select()
            .single();

          if (error) {
            res.status(500).json({ error: error.message });
            return resolve();
          }

          res.status(200).json({
            message: 'Resume uploaded successfully',
            resume: data,
          });

          return resolve();
        } catch (e: unknown) {
          res.status(500).json({ error: e instanceof Error ? e.message : 'An error occurred' });
          return resolve();
        }
      }
    );
  });
}
