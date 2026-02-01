/**
 * Job Analysis API Route
 * 
 * POST /api/job/analyze
 * 
 * Analyzes a job description and extracts structured information.
 * Uses Azure OpenAI GPT to identify: title, skills, responsibilities, seniority, experience.
 * 
 * Input: { raw_text: string } - Raw job description text
 * Output: Structured JobAnalysis object, persisted to database
 * 
 * Mirrors the resume analysis pipeline. Both resumes and jobs are analyzed into
 * comparable data structures for matching and gap analysis.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { analyzeJob } from '../../../lib/ai/analyzeJob';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { raw_text } = req.body;

  if (!raw_text) {
    return res.status(400).json({ error: 'raw_text is required' });
  }

  try {
    const analysis = await analyzeJob(raw_text);

    const { data, error } = await supabaseAdmin
      .from('jobs')
      .insert({
        title: analysis.title,
        raw_text,
        analysis,
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(200).json({
      message: 'Job analyzed successfully',
      job: data,
    });
  } catch (e: unknown) {
    return res.status(500).json({ error: e instanceof Error ? e.message : 'An error occurred' });
  }
}
