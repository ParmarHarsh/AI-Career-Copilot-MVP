/**
 * Resume-Job Gap Analysis API Route
 * 
 * POST /api/resume/gaps
 * 
 * Analyzes gaps between a candidate's resume and a job description.
 * Computes:
 * - Missing skills
 * - Experience year deficit
 * - Seniority level mismatch
 * - AI-generated improvement suggestions
 * - Fit score (0-1) based on skill overlap
 * 
 * Input: { resumeId: string, jobId: string }
 * Output: Gaps and suggestions, persisted to resume_job_gaps table
 * 
 * This is a central hub that computes the match quality and feeds downstream features
 * like resume tailoring, section editing, and conversational chat.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { analyzeResumeGaps } from '../../../lib/ai/resumeGapAnalysis';
import { suggestResumeImprovements } from '../../../lib/ai/suggestResumeImprovements';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { resumeId, jobId } = req.body;

  if (!resumeId || !jobId) {
    return res.status(400).json({ error: 'resumeId and jobId required' });
  }

  /* 1️⃣ Fetch resume */
  const { data: resume } = await supabaseAdmin
    .from('resumes')
    .select('raw_text, analysis')
    .eq('id', resumeId)
    .single();

  /* 2️⃣ Fetch job */
  const { data: job } = await supabaseAdmin
    .from('jobs')
    .select('raw_text, analysis')
    .eq('id', jobId)
    .single();

  if (!resume || !job) {
    return res.status(404).json({ error: 'Resume or Job not found' });
  }

  /* 3️⃣ Analyze gaps */
  const gaps = analyzeResumeGaps({
    ...resume.analysis,
    experienceDescriptions: resume.analysis.experienceDescriptions || [],
    projects: resume.analysis.projects || []
  }, job.analysis);

  /* 4️⃣ Generate suggestions */
  const suggestions = await suggestResumeImprovements(
    resume.raw_text,
    job.raw_text,
    gaps,
    resume.analysis.experienceDescriptions || [],
    resume.analysis.projects || []
  );

  /* 5️⃣ Compute fit score */
  const jobSkills: string[] = job.analysis.skills || [];
  const missingSkills: string[] = gaps.missingSkills || [];

  const fitScore =
    jobSkills.length > 0
      ? (jobSkills.length - missingSkills.length) / jobSkills.length
      : 0;

  /* 6️⃣ Upsert into resume_job_gaps */
  const { error: upsertError } = await supabaseAdmin
    .from('resume_job_gaps')
    .upsert(
      {
        resume_id: resumeId,
        job_id: jobId,
        missing_skills: gaps.missingSkills,
        experience_gap: gaps.experienceGap,
        seniority_mismatch: gaps.seniorityMismatch,
        fit_score: fitScore,
        suggestions
      },
      {
        onConflict: 'resume_id,job_id'
      }
    );

  if (upsertError) {
    console.error('Failed to save resume-job gaps:', upsertError);
    return res.status(500).json({ error: 'Failed to persist gap analysis' });
  }

  /* 7️⃣ Return response */
  res.status(200).json({
    gaps,
    suggestions
  });
}
