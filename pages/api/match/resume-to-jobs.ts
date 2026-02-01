/**
 * Resume-to-Jobs Matching API Route
 * 
 * POST /api/match/resume-to-jobs
 * 
 * Matches a resume against all available jobs, ranking by fit score.
 * Uses both semantic similarity (embeddings) and skill overlap for scoring.
 * 
 * Input: { resumeId: string }
 * Output: Array of job matches sorted by fitScore (descending)
 * 
 * Scoring:
 * - Semantic Score (60%): Vector similarity between resume and job embeddings
 * - Skill Score (40%): Percentage of job skills found in resume skills
 * - Fit Score: Weighted combination of both
 * 
 * This feature helps candidates discover the most relevant job opportunities
 * from a pool and provides quantified match strength.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabaseClient';

/* ---------------- TYPES ---------------- */

type ResumeAnalysis = {
  skills?: string[];
};

type JobAnalysis = {
  skills?: string[];
};

type MatchResult = {
  jobId: string;
  title: string;
  fitScore: number;
  semanticScore: number;
  skillScore: number;
  matchedSkills: string[];
};

/* ---------------- HELPERS ---------------- */

/**
 * Normalizes embedding data from various formats (pgvector, string, array) to number[].
 * Handles Supabase pgvector format and JSON serialization.
 */
function normalizeEmbedding(embedding: unknown): number[] | null {
  if (!embedding) return null;

  if (Array.isArray(embedding)) {
    return embedding.every(v => typeof v === 'number') ? embedding : null;
  }

  if (typeof embedding === 'string') {
    try {
      const parsed = JSON.parse(embedding);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Computes cosine similarity between two embedding vectors.
 * Returns value between -1 and 1 (typically 0 to 1 for normalized embeddings).
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }

  return magA && magB ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
}

/**
 * Calculates skill overlap between resume and job.
 * Returns matched skills and score (0-1).
 */
function skillOverlap(
  resumeSkills: string[],
  jobSkills: string[]
): { matched: string[]; score: number } {
  if (!resumeSkills.length || !jobSkills.length) {
    return { matched: [], score: 0 };
  }

  const resumeSet = new Set(resumeSkills.map(s => s.toLowerCase()));
  const matched = jobSkills.filter(skill =>
    resumeSet.has(skill.toLowerCase())
  );

  return {
    matched,
    score: matched.length / jobSkills.length,
  };
}

/* ---------------- API HANDLER ---------------- */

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

  // Fetch resume
  const { data: resume, error: resumeError } = await supabaseAdmin
    .from('resumes')
    .select('id, analysis, embedding')
    .eq('id', resumeId)
    .single();

  if (resumeError || !resume) {
    return res.status(404).json({ error: 'Resume not found' });
  }

  // Fetch jobs
  const { data: jobs, error: jobError } = await supabaseAdmin
    .from('jobs')
    .select('id, title, analysis, embedding');

  if (jobError || !jobs) {
    return res.status(500).json({ error: 'Failed to fetch jobs' });
  }

  const resumeSkills: string[] =
    (resume.analysis as ResumeAnalysis)?.skills ?? [];

  const resumeEmbedding = normalizeEmbedding(resume.embedding);

  const results: MatchResult[] = jobs
    .filter(job => job.embedding)
    .map((job): MatchResult => {
      const jobSkills: string[] =
        (job.analysis as JobAnalysis)?.skills ?? [];

      const jobEmbedding = normalizeEmbedding(job.embedding);

      let semanticScore = 0;
      if (resumeEmbedding && jobEmbedding) {
        semanticScore = cosineSimilarity(resumeEmbedding, jobEmbedding);
      }

      const { matched, score: skillScore } = skillOverlap(
        resumeSkills,
        jobSkills
      );

      const fitScore = semanticScore * 0.6 + skillScore * 0.4;

      return {
        jobId: job.id,
        title: job.title,
        fitScore,
        semanticScore,
        skillScore,
        matchedSkills: matched,
      };
    })
    .sort((a, b) => b.fitScore - a.fitScore);

  return res.status(200).json({ matches: results });
}
