/**
 * Resume Section Edit API Route
 * 
 * POST /api/chat/edit-section
 * 
 * Edits a specific resume section using resume-aware AI.
 * Provides targeted rewriting of summary, skills, or experience to align with job.
 * 
 * Input: {
 *   resumeId: string,
 *   jobId: string,
 *   section: ResumeSection ('summary' | 'skills' | 'experience' | 'education' | 'projects')
 * }
 * Output: { section: string, content: string }
 * 
 * Offers quick, focused edits without full resume rewriting.
 * Useful for iterative refinement or targeted optimization.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { editResumeSection } from '../../../lib/ai/resumeSectionEditor';
import { ResumeSection } from '../../../lib/types/resumeSections';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { resumeId, jobId, section } = req.body as {
    resumeId: string;
    jobId: string;
    section: ResumeSection;
  };

  if (!resumeId || !jobId || !section) {
    return res.status(400).json({
      error: 'resumeId, jobId, and section are required',
    });
  }

  /* ---------- FETCH DATA ---------- */
  const { data: resume } = await supabaseAdmin
    .from('resumes')
    .select('analysis')
    .eq('id', resumeId)
    .single();

  const { data: job } = await supabaseAdmin
    .from('jobs')
    .select('analysis')
    .eq('id', jobId)
    .single();

  const { data: gap } = await supabaseAdmin
    .from('resume_job_gaps')
    .select('*')
    .eq('resume_id', resumeId)
    .eq('job_id', jobId)
    .single();

  if (!resume || !job || !gap) {
    return res.status(404).json({
      error: 'Required resume, job, or gap data missing',
    });
  }

  /* ---------- BUILD FULL CHAT CONTEXT ---------- */
  const context = {
    resumeSummary: resume.analysis.summary,
    resumeSkills: resume.analysis.skills || [],
    resumeExperience: resume.analysis.experienceDescriptions || [],
    resumeProjects: resume.analysis.projects || [],
    jobTitle: job.analysis.title,
    jobSkills: job.analysis.skills || [],
    missingSkills: gap.missing_skills || [],
    fitScore: gap.fit_score ?? 0,
  };

  /* ---------- EDIT SECTION ---------- */
  const content = await editResumeSection(section, context);

  return res.status(200).json({
    section,
    content,
  });
}
