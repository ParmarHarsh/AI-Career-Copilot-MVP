/**
 * Resume-Job Chat API Route
 * 
 * POST /api/chat/resume
 * 
 * Conversational Q&A about resume-job fit using full context.
 * Answers questions in the context of a specific resume, job, and gap analysis.
 * 
 * Input: {
 *   resumeId: string,
 *   jobId: string,
 *   question: string
 * }
 * Output: { answer: string }
 * 
 * Enables natural language interaction with the system.
 * The AI has full visibility into resume analysis, job analysis, and computed gaps,
 * allowing it to answer nuanced questions like "What experience should I emphasize?"
 * or "What skills do I need to develop?"
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { resumeAwareChat, ResumeChatContext } from '../../../lib/ai/resumeChat';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { resumeId, jobId, question } = req.body;

  if (!resumeId || !jobId || !question) {
    return res.status(400).json({
      error: 'resumeId, jobId, and question are required',
    });
  }

  // 1️⃣ Load resume
  const { data: resume, error: resumeError } = await supabaseAdmin
    .from('resumes')
    .select('analysis')
    .eq('id', resumeId)
    .single();

  if (resumeError || !resume) {
    return res.status(404).json({ error: 'Resume not found' });
  }

  // 2️⃣ Load job
  const { data: job, error: jobError } = await supabaseAdmin
    .from('jobs')
    .select('analysis')
    .eq('id', jobId)
    .single();

  if (jobError || !job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  // 3️⃣ Load persisted gap analysis
  const { data: gapData, error: gapError } = await supabaseAdmin
    .from('resume_job_gaps')
    .select('*')
    .eq('resume_id', resumeId)
    .eq('job_id', jobId)
    .single();

  if (gapError || !gapData) {
    return res.status(404).json({
      error: 'Resume-job gap analysis not found. Run gap API first.',
    });
  }

  // 4️⃣ Build AI context
  const context: ResumeChatContext = {
    resumeSummary: resume.analysis.summary,
    resumeSkills: resume.analysis.skills || [],
    resumeExperience: resume.analysis.experienceDescriptions || [],
    resumeProjects: resume.analysis.projects || [],
    jobTitle: job.analysis.title,
    jobSkills: job.analysis.skills || [],
    missingSkills: gapData.missing_skills || [],
    fitScore: gapData.fit_score ?? 0,
  };

  // 5️⃣ Call Resume-Aware Chat AI
  const answer = await resumeAwareChat(context, question);

  return res.status(200).json({ answer });
}
