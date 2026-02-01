/**
 * Resume Tailoring API Route
 * 
 * POST /api/resume/tailor
 * 
 * Tailors a complete resume for a specific job opportunity.
 * Rewrites all major sections (summary, skills, experience, projects) to maximize alignment.
 * 
 * Input: { resumeId: string, jobId: string, mode?: 'ats_optimized' | 'concise' | 'impact' }
 * Output: Tailored resume sections ready for download/viewing
 * 
 * This is the core user-facing feature that makes the system valuable:
 * transforming a generic resume into a targeted application document.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { tailorFullResume, TailorMode } from '../../../lib/ai/fullResumeTailor';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { resumeId, jobId, mode = 'ats_optimized' } = req.body as {
    resumeId: string;
    jobId: string;
    mode?: TailorMode;
  };

  if (!resumeId || !jobId) {
    return res.status(400).json({ error: 'resumeId and jobId required' });
  }

  try {
    /* ---------- FETCH RESUME ---------- */
    const { data: resume, error: resumeError } = await supabaseAdmin
      .from('resumes')
      .select('analysis')
      .eq('id', resumeId)
      .single();

    if (resumeError || !resume) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    /* ---------- FETCH JOB ---------- */
    const { data: job, error: jobError } = await supabaseAdmin
      .from('jobs')
      .select('analysis')
      .eq('id', jobId)
      .single();

    if (jobError || !job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    /* ---------- FETCH GAP ANALYSIS ---------- */
    const { data: gapRow, error: gapError } = await supabaseAdmin
      .from('resume_job_gaps')
      .select(
        'missing_skills, experience_gap, seniority_mismatch, suggestions, fit_score'
      )
      .eq('resume_id', resumeId)
      .eq('job_id', jobId)
      .single();

    if (gapError || !gapRow) {
      return res.status(404).json({ error: 'Gap analysis not found' });
    }

    /* ---------- TAILOR RESUME ---------- */
    const tailored = await tailorFullResume({
      resumeAnalysis: {
        ...resume.analysis,
        experienceDescriptions:
          resume.analysis.experienceDescriptions || [],
        projects: resume.analysis.projects || [],
      },
      jobAnalysis: job.analysis,
      gaps: {
        missingSkills: gapRow.missing_skills || [],
      },
      suggestions: gapRow.suggestions || {},
      fitScore: gapRow.fit_score ?? 0,
      mode,
    });

    return res.status(200).json({
      message: 'Resume tailored successfully',
      tailoredResume: tailored,
    });
  } catch (error: unknown) {
    console.error('Resume tailoring failed:', error);

    return res.status(500).json({
      error:
        'Resume tailoring failed due to AI content restrictions or internal error.',
      hint:
        'Try a different mode (concise or impact) or reduce aggressive ATS optimization.',
    });
  }
}
