/**
 * Resume-Job Gap Analysis Module
 * 
 * Compares a candidate's resume against job requirements to identify gaps.
 * Computes missing skills, experience deficits, seniority mismatches.
 * This is a local, non-AI analysis that provides structured gap data for downstream features.
 */

type ResumeAnalysis = {
  skills: string[];
  seniority: string;
  experience_years: number | null;
  summary: string;
  experience?: string[]; // Added experience descriptions
  projects?: string[];   // Added project descriptions
};

type JobAnalysis = {
  skills: string[];
  seniority: string;
  experience_years: number | null;
  summary: string;
};

/**
 * Analyzes the gaps between a resume and a job description.
 * 
 * Identifies:
 * - Skills listed in the job but missing from the resume
 * - Years of experience deficit (if job requires more than candidate has)
 * - Mismatch between candidate seniority and job level
 * 
 * @param resume - Analyzed resume data
 * @param job - Analyzed job description data
 * @returns Object containing identified gaps and recommendations
 */
export function analyzeResumeGaps(
  resume: ResumeAnalysis,
  job: JobAnalysis
) {
  const resumeSkills = resume.skills || [];
  const jobSkills = job.skills || [];

  // Identify skills required for the job but not present in resume
  const missingSkills = jobSkills.filter(
    skill => !resumeSkills.includes(skill)
  );

  // Calculate years of experience gap
  const experienceGap =
    resume.experience_years !== null &&
    job.experience_years !== null &&
    resume.experience_years < job.experience_years
      ? job.experience_years - resume.experience_years
      : 0;

  // Detect seniority level mismatch
  const seniorityMismatch =
    resume.seniority !== job.seniority
      ? { resume: resume.seniority, job: job.seniority }
      : null;

  // Flag if candidate lacks experience/projects for required skills
  const missingExperienceOrProjects: string[] = [];

  if (job.skills.some(skill => !resumeSkills.includes(skill))) {
    missingExperienceOrProjects.push(
      'Consider adding experience/projects demonstrating these skills.'
    );
  }

  return {
    missingSkills,
    experienceGap,
    seniorityMismatch,
    missingExperienceOrProjects
  };
}
