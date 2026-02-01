/**
 * Full Resume Tailoring Module
 * 
 * Rewrites an entire resume to align with a specific job description.
 * Processes summary, skills, experience, and projects individually using resume-aware chat.
 * Supports multiple tailoring modes: ATS-optimized, concise, and impact-focused.
 * 
 * This is the comprehensive resume personalization feature that addresses the core use case
 * of optimizing a candidate's application for a specific opportunity.
 */

import { resumeAwareChat } from './resumeChat';

/** Supported tailoring styles for resume optimization */
export type TailorMode = 'ats_optimized' | 'concise' | 'impact';

type ExperienceEntry = {
  role: string;
  company?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description: string[];
};

type ProjectEntry = {
  name: string;
  description: string[];
  link?: string | null;
};

type TailorInput = {
  resumeAnalysis: {
    summary: string;
    skills: string[];
    experienceDescriptions: ExperienceEntry[];
    projects: ProjectEntry[];
  };
  jobAnalysis: {
    title: string;
    skills: string[];
  };
  gaps: {
    missingSkills?: string[];
  };
  suggestions?: unknown;
  fitScore: number;
  mode: TailorMode;
};

/**
 * Tailors a full resume for a specific job by rewriting all major sections.
 * 
 * Process:
 * 1. Prepares full context mixing resume and job data
 * 2. Rewrites summary using resume-aware chat (mode-specific)
 * 3. Rewrites and reorders skills
 * 4. Rewrites each experience entry individually to maintain structure
 * 5. Rewrites each project individually
 * 6. Formats output with markdown-style headers
 * 
 * All rewrites stay truthful to the original resume while emphasizing job-relevant aspects.
 * 
 * @param input - Tailoring parameters including resume, job, gaps, and mode
 * @returns Object with rewritten summary, skills, and experience sections
 * @throws Error if Azure OpenAI API calls fail
 */
export async function tailorFullResume({
  resumeAnalysis,
  jobAnalysis,
  gaps,
  fitScore,
  mode,
}: TailorInput) {
  /**
   * IMPORTANT:
   * - Context is TEXT-ONLY (safe for Azure policies)
   * - No structured objects passed to LLM
   * - Formatted for clarity without ATS-trigger keywords
   */
  const fullContext = {
    resumeSummary: resumeAnalysis.summary,
    resumeSkills: resumeAnalysis.skills || [],

    // Format experience entries as readable text
    resumeExperience: resumeAnalysis.experienceDescriptions.map(exp =>
      `${exp.role}${exp.company ? ` at ${exp.company}` : ''}: ${exp.description.join('; ')}`
    ),

    // Format projects as readable text
    resumeProjects: resumeAnalysis.projects.map(project =>
      `${project.name}: ${project.description.join('; ')}`
    ),

    jobTitle: jobAnalysis.title,
    jobSkills: jobAnalysis.skills || [],
    missingSkills: gaps.missingSkills || [],
    fitScore,
  };

  /* ---------- SUMMARY ---------- */
  const summary = await resumeAwareChat(
    fullContext,
    `
Rewrite the RESUME SUMMARY in a ${mode.replace('_', ' ')} style.

Rules:
- Stay truthful to the resume
- Do NOT invent experience
- Align with the job title and required skills
`
  );

  /* ---------- SKILLS ---------- */
  const skills = await resumeAwareChat(
    fullContext,
    `
Rewrite the SKILLS section in a ${mode.replace('_', ' ')} style.

Rules:
- Use ONLY existing skills
- Reorder and emphasize relevance
- Return as bullet points
`
  );

  /* ---------- EXPERIENCE (STRICT, BULLET-LEVEL) ---------- */
  const experienceBlocks: string[] = [];

  for (const exp of resumeAnalysis.experienceDescriptions) {
    const rewrittenBullets = await resumeAwareChat(
      fullContext,
      `
Rewrite ONLY the following experience bullets in a ${mode.replace('_', ' ')} style.

ROLE: ${exp.role}
COMPANY: ${exp.company ?? 'N/A'}
DATES: ${exp.startDate ?? ''}${exp.endDate ? ` – ${exp.endDate}` : ''}

Original bullets:
${exp.description.map(d => `- ${d}`).join('\n')}

Rules:
- Rewrite ONLY these bullets
- Do NOT add responsibilities
- Do NOT invent tools, metrics, or achievements
- Use clear, professional action verbs
- Improve clarity and relevance for the role
`
    );

    experienceBlocks.push(
      `**${exp.role}**${exp.company ? ` — ${exp.company}` : ''}  \n` +
      `${exp.startDate ?? ''}${exp.endDate ? ` – ${exp.endDate}` : ''}\n` +
      `${rewrittenBullets}`
    );
  }

  /* ---------- PROJECTS ---------- */
  const projectBlocks: string[] = [];

  for (const project of resumeAnalysis.projects) {
    const rewrittenProject = await resumeAwareChat(
      fullContext,
      `
Rewrite ONLY the following project description in a ${mode.replace('_', ' ')} style.

PROJECT: ${project.name}

Original bullets:
${project.description.map(d => `- ${d}`).join('\n')}

Rules:
- Rewrite ONLY existing content
- Emphasize relevance to the job
- Do NOT invent features, tools, or technologies
`
    );

    projectBlocks.push(
      `**${project.name}**\n${rewrittenProject}` +
      (project.link ? `\nLink: ${project.link}` : '')
    );
  }

  const experience = [
    '## Professional Experience',
    ...experienceBlocks,
    projectBlocks.length ? '## Projects' : '',
    ...projectBlocks,
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    summary,
    skills,
    experience,
  };
}
