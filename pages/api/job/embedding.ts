/**
 * Job Embedding API Route
 * 
 * POST /api/job/embedding
 * 
 * Generates and stores vector embedding for a job description.
 * Uses the same embedding model as resume embeddings for compatibility.
 * 
 * Input: { jobId: string }
 * Output: Embedding stored in database
 * 
 * Embeddings are used by the resume-to-jobs matching API for semantic similarity.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';
import { getResumeEmbedding } from '../../../lib/ai/embedResume';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { jobId } = req.body;

  if (!jobId) {
    return res.status(400).json({ error: 'jobId required' });
  }

  const { data: job, error } = await supabaseAdmin
    .from('jobs')
    .select('raw_text')
    .eq('id', jobId)
    .single();

  if (error || !job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  try {
    const embedding = await getResumeEmbedding(job.raw_text);

    const { error: updateError } = await supabaseAdmin
      .from('jobs')
      .update({ embedding })
      .eq('id', jobId);

    if (updateError) throw updateError;

    return res.status(200).json({
      message: 'Job embedding saved successfully',
    });
  } catch (e: unknown) {
    return res.status(500).json({ error: e instanceof Error ? e.message : 'An error occurred' });
  }
}
