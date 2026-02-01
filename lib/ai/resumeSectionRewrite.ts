/**
 * Resume Section Rewrite Module
 * 
 * Rewrites specific resume sections with different stylistic modes.
 * Supports modes for different use cases: ATS optimization, conciseness, impact, quantification.
 * Uses full resume context to maintain consistency and truthfulness.
 */

import { azureOpenAIChat } from './azureClient';

/** Supported rewriting modes for different tailoring strategies */
type RewriteMode =
  | 'shorten'          // Make content more concise
  | 'more_technical'   // Emphasize technical language and domain expertise
  | 'ats_optimized'    // Optimize for Applicant Tracking Systems
  | 'impact_focused'   // Emphasize outcomes and value
  | 'quantified';      // Add realistic metrics and measurable results

/**
 * Input parameters for section rewriting.
 * Contains the section to rewrite, its current content, and full context data.
 */
interface RewriteInput {
  /** Name of the section being rewritten */
  section: string;
  
  /** Current content of the section */
  currentContent: string;

  /** Resume summary from analysis */
  resumeSummary: string;
  
  /** Resume skills list */
  resumeSkills: string[];

  /** Detailed work experience entries */
  experienceDescriptions: {
    role: string;
    company?: string | null;
    description: string[];
  }[];

  /** Projects entries */
  projects: {
    name: string;
    description: string[];
    link?: string | null;
  }[];

  /** Target job title */
  jobTitle: string;
  
  /** Target job required skills */
  jobSkills: string[];
  
  /** Skills missing from resume for this job */
  missingSkills: string[];
  
  /** Rewriting mode/style */
  mode: RewriteMode;
}

/**
 * Rewrites a resume section in a specific mode.
 * 
 * Provides mode-specific instructions to the AI while maintaining truthfulness.
 * All rewrites stay within existing resume content—no fabrication is allowed.
 * 
 * @param input - Rewrite parameters including section, mode, and full context
 * @returns Rewritten section content in the requested mode
 * @throws Error if Azure OpenAI API fails
 */
export async function rewriteResumeSection(
  input: RewriteInput
): Promise<string> {
  // Mode-specific instructions for the AI
  const modeInstructions: Record<RewriteMode, string> = {
    shorten: 'Make the content more concise without losing meaning.',
    more_technical:
      'Use more technical language and domain-specific terminology.',
    ats_optimized:
      'Optimize for ATS by including relevant keywords naturally.',
    impact_focused:
      'Emphasize outcomes, results, and value delivered.',
    quantified:
      'Add realistic metrics and measurable impact where appropriate.'
  };

  const systemPrompt = `
You are an expert resume editor and career coach.

Rules:
- Rewrite ONLY the requested section
- Use ONLY provided experience and projects
- Do NOT invent roles, companies, or achievements
- Do NOT change seniority
- Return ONLY the rewritten content
`;

  const userPrompt = `
Rewrite the "${input.section}" section using mode:
"${input.mode}" — ${modeInstructions[input.mode]}

Current content:
"""
${input.currentContent}
"""

Context:

Resume Summary:
${input.resumeSummary}

Candidate Skills:
${input.resumeSkills.join(', ')}

Work Experience:
${input.experienceDescriptions.length > 0
  ? input.experienceDescriptions
      .map(
        exp =>
          `- ${exp.role}${exp.company ? ` @ ${exp.company}` : ''}:\n${exp.description
            .map(d => `  • ${d}`)
            .join('\n')}`
      )
      .join('\n')
  : 'No structured experience provided'}

Projects:
${input.projects.length > 0
  ? input.projects
      .map(
        p =>
          `- ${p.name}:\n${p.description.map(d => `  • ${d}`).join('\n')}`
      )
      .join('\n')
  : 'No projects provided'}

Target Job:
- Title: ${input.jobTitle}
- Required Skills: ${input.jobSkills.join(', ')}
- Missing Skills: ${input.missingSkills.join(', ')}

Rules:
- Stay truthful
- Improve clarity and alignment
- No fake experience
`;

  const response = await azureOpenAIChat.chat.completions.create({
    model: process.env.AZURE_OPENAI_DEPLOYMENT!,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.3
  });

  return response.choices[0].message.content || '';
}
