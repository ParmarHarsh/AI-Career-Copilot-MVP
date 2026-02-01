/**
 * Resume Section Rewrite API Route
 * 
 * POST /api/resume/rewrite-section
 * 
 * Rewrites a specific resume section using a given mode/style.
 * Modes: shorten, more_technical, ats_optimized, impact_focused, quantified
 * 
 * Input: {
 *   resumeId: string,
 *   jobId: string,
 *   section: string (name of the section),
 *   currentContent: string,
 *   mode: RewriteMode
 * }
 * Output: Rewritten section content
 * 
 * Allows users to experiment with different stylistic variations of a section
 * to find the best fit for their application.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { rewriteResumeSection } from '../../../lib/ai/resumeSectionRewrite';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { resumeId, jobId, section, currentContent, mode } = req.body;

  if (!resumeId || !jobId || !section || !currentContent || !mode) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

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

  const { data: gaps } = await supabaseAdmin
    .from('resume_job_gaps')
    .select('*')
    .eq('resume_id', resumeId)
    .eq('job_id', jobId)
    .single();

  if (!resume || !job || !gaps) {
    return res.status(404).json({ error: 'Context not found' });
  }

  const updatedContent = await rewriteResumeSection({
    section,
    currentContent,

    resumeSummary: resume.analysis.summary,
    resumeSkills: resume.analysis.skills,

    experienceDescriptions:
      resume.analysis.experienceDescriptions || [],

    projects: resume.analysis.projects || [],

    jobTitle: job.analysis.title,
    jobSkills: job.analysis.skills,
    missingSkills: gaps.missing_skills || [],
    mode
  });

  res.status(200).json({
    section,
    mode,
    content: updatedContent
  });
}
