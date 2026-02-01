/**
 * Resume Analysis API Route
 * 
 * POST /api/resume/analyze
 * 
 * Analyzes a stored resume using Azure OpenAI GPT.
 * Extracts structured information: skills, experience, seniority, education, projects.
 * 
 * Input: { resumeId: string }
 * Output: Structured ResumeAnalysis object, persisted to database
 * 
 * This is a core pipeline step that enables all downstream features like gap analysis and tailoring.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { analyzeResume } from '../../../lib/ai/analyzeResume';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { resumeId } = req.body;

  if (!resumeId) {
    return res.status(400).json({ error: 'resumeId required' });
  }

  // ---- FETCH RESUME ----
  const { data: resume, error } = await supabaseAdmin
    .from('resumes')
    .select('raw_text')
    .eq('id', resumeId)
    .single();

  if (error || !resume) {
    return res.status(404).json({ error: 'Resume not found' });
  }

  try {
    // ---- ANALYZE RESUME ----
    const analysis = await analyzeResume(resume.raw_text);

    // ---- UPDATE DATABASE ----
    const { error: updateError } = await supabaseAdmin
      .from('resumes')
      .update({ analysis })
      .eq('id', resumeId);

    if (updateError) throw updateError;

    return res.status(200).json({
      message: 'Resume analyzed successfully',
      analysis,
    });
  } catch (e: unknown) {
    return res.status(500).json({ error: e instanceof Error ? e.message : 'An error occurred' });
  }
}
