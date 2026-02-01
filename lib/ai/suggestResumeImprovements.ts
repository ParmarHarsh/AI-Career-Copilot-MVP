/**
 * Resume Improvement Suggestions Module
 * 
 * Generates actionable, AI-driven suggestions for improving resume alignment with a target job.
 * Considers gap analysis results and provides guidance on skill emphasis, reframing, and ATS optimization.
 */

import { azureOpenAIChat } from './azureClient';

/**
 * Generates improvement suggestions for a resume based on a target job.
 * 
 * Uses full context including gaps, experience, and projects to provide thoughtful,
 * targeted recommendations. All suggestions are grounded in actual resume content.
 * 
 * @param resumeText - Full raw resume text for reference
 * @param jobText - Full raw job description text for reference
 * @param gaps - Identified gaps (missing skills, experience deficit, seniority mismatch)
 * @param experienceDescriptions - Structured work experience entries
 * @param projects - Structured project entries
 * @returns Text containing actionable improvement suggestions
 */
export async function suggestResumeImprovements(
  resumeText: string,
  jobText: string,
  gaps: {
    missingSkills?: string[];
    experienceGap?: number;
    seniorityMismatch?: unknown;
  },
  experienceDescriptions: {
    role: string;
    company?: string | null;
    description: string[];
  }[],
  projects: {
    name: string;
    description: string[];
    link?: string | null;
  }[]
) {
  const systemPrompt = `
You are an expert resume coach and ATS optimization specialist.

Rules:
- Use ONLY the provided resume and job data
- Do NOT invent experience or projects
- Suggest realistic improvements
- Focus on alignment, clarity, and impact
- Return structured, actionable suggestions
`;

  const userPrompt = `
Resume Text:
"""
${resumeText}
"""

Job Description:
"""
${jobText}
"""

Identified Gaps:
${JSON.stringify(gaps, null, 2)}

Structured Work Experience:
${experienceDescriptions.length > 0
  ? experienceDescriptions
      .map(
        exp =>
          `- ${exp.role}${exp.company ? ` @ ${exp.company}` : ''}:\n${exp.description
            .map(d => `  • ${d}`)
            .join('\n')}`
      )
      .join('\n')
  : 'No experience descriptions provided'}

Projects:
${projects.length > 0
  ? projects
      .map(
        proj =>
          `- ${proj.name}:\n${proj.description
            .map(d => `  • ${d}`)
            .join('\n')}`
      )
      .join('\n')
  : 'No projects provided'}

Task:
Provide clear, actionable resume improvement suggestions:
- Skill alignment
- Experience reframing
- Project emphasis
- ATS keyword optimization
- Overall positioning
`;

  const response = await azureOpenAIChat.chat.completions.create({
    model: process.env.AZURE_OPENAI_DEPLOYMENT!,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.3
  });

  return response.choices[0].message.content;
}
