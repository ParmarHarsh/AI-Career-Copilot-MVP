/**
 * Resume Embedding API Route
 * 
 * POST /api/resume/embedding
 * 
 * Generates and stores vector embedding for a resume.
 * Embeddings are used for semantic similarity matching with job descriptions.
 * 
 * Input: { resumeId: string }
 * Output: Embedding stored in database, used by job matching API
 * 
 * Process:
 * 1. Fetch resume raw_text from database
 * 2. Generate embedding via Azure OpenAI embedding model
 * 3. Store embedding in resumes table
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { getResumeEmbedding } from '../../../lib/ai/embedResume';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { resumeId } = req.body;
  if (!resumeId) return res.status(400).json({ error: 'resumeId required' });

  const { data: resume, error } = await supabaseAdmin
    .from('resumes')
    .select('raw_text, analysis')
    .eq('id', resumeId)
    .single();

  if (error || !resume) return res.status(404).json({ error: 'Resume not found' });

  try {
    const textToEmbed = resume.raw_text; // or use analysis fields if preferred
    const embedding = await getResumeEmbedding(textToEmbed);

    const { error: updateError } = await supabaseAdmin
      .from('resumes')
      .update({ embedding })
      .eq('id', resumeId);

    if (updateError) throw updateError;

    return res.status(200).json({ message: 'Embedding saved successfully' });
  } catch (e: unknown) {
    return res.status(500).json({ error: e instanceof Error ? e.message : 'An error occurred' });
  }
}
