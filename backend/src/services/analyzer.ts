type SectionKey = "summary" | "experience" | "skills" | "projects";

const SECTION_PATTERNS: Record<SectionKey, RegExp[]> = {
  summary: [/summary/i, /profile/i, /objective/i],
  experience: [/experience/i, /work history/i, /employment/i],
  skills: [/skills/i, /technical skills/i, /tech stack/i],
  projects: [/projects/i, /personal projects/i, /academic projects/i],
};

const STOPWORDS = new Set([
  "the",
  "and",
  "a",
  "an",
  "to",
  "of",
  "in",
  "for",
  "on",
  "with",
  "is",
  "are",
  "was",
  "were",
  "be",
  "this",
  "that",
  "by",
  "as",
  "at",
  "from",
]);

export interface SectionQuality {
  score: number;
  feedback: string;
}

export interface AnalysisResult {
  matchScore: number;
  resumeScore: number;
  keywordMatch: {
    matched: string[];
    missing: string[];
  };
  sectionsQuality: Record<SectionKey, SectionQuality>;
  atsIssues: string[];
  overallFeedback: string;
}

export async function analyzeResume(
  resumeText: string,
  jobDescription: string
): Promise<AnalysisResult> {
  const resumeTokens = tokenize(resumeText);
  const jdTokens = tokenize(jobDescription);

  const jdKeywords = unique(jdTokens);
  const resumeKeywords = unique(resumeTokens);

  const matched = jdKeywords.filter((k) => resumeKeywords.includes(k));
  const missing = jdKeywords.filter((k) => !resumeKeywords.includes(k));

  const matchScore =
    jdKeywords.length === 0
      ? 0
      : Math.round((matched.length / jdKeywords.length) * 100);

  const sectionsQuality = evaluateSections(resumeText);
  const structuralScore = calculateStructuralScore(sectionsQuality);

  const atsIssues = detectAtsIssues(resumeText, sectionsQuality);

  const resumeScore = Math.round(0.6 * structuralScore + 0.4 * matchScore);

  const overallFeedback = buildOverallFeedback(
    matchScore,
    resumeScore,
    missing,
    atsIssues
  );

  return {
    matchScore,
    resumeScore,
    keywordMatch: {
      matched,
      missing,
    },
    sectionsQuality,
    atsIssues,
    overallFeedback,
  };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+.#]/i)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function unique(tokens: string[]): string[] {
  return Array.from(new Set(tokens));
}

function evaluateSections(resumeText: string): Record<SectionKey, SectionQuality> {
  const lower = resumeText.toLowerCase();

  const results: Partial<Record<SectionKey, SectionQuality>> = {};

  (Object.keys(SECTION_PATTERNS) as SectionKey[]).forEach((key) => {
    const patterns = SECTION_PATTERNS[key];
    const hasSection = patterns.some((re) => re.test(resumeText));

    if (!hasSection) {
      results[key] = {
        score: 30,
        feedback: `Consider adding a clear ${key} section to make it easy for recruiters to scan.`,
      };
      return;
    }

    let score = 80;
    let feedback = `Good. Your ${key} section is present.`;

    if (key === "experience") {
      const indices = patterns
        .map((re) => lower.search(re))
        .filter((i) => i >= 0)
        .sort((a, b) => a - b);
      const experienceIndex: number =
        indices.length > 0 ? (indices[0] as number) : -1;

      if (experienceIndex < 0) {
        results[key] = {
          score: 40,
          feedback:
            "Experience section heading detected weakly. Make sure it is clearly labeled and easy to find.",
        };
        return;
      }

      const window = resumeText.slice(experienceIndex, experienceIndex + 1500);
      const bulletCount =
        (window.match(/(\n|\r|- |\u2022)/g) || []).length;

      if (bulletCount < 3) {
        score = 60;
        feedback =
          "Your experience section is present, but you could use more bullet points with measurable achievements.";
      } else {
        score = 90;
        feedback =
          "Strong experience section with clear bullet points. Ensure each bullet shows impact with numbers where possible.";
      }
    }

    if (key === "skills") {
      const indices = patterns
        .map((re) => lower.search(re))
        .filter((i) => i >= 0)
        .sort((a, b) => a - b);
      const skillsIndex: number =
        indices.length > 0 ? (indices[0] as number) : -1;
      const window =
        skillsIndex >= 0
          ? resumeText.slice(skillsIndex, skillsIndex + 600)
          : resumeText.slice(0, 600);
      const skillsCount = tokenize(window).length;

      if (skillsCount < 5) {
        score = 55;
        feedback =
          "Skills section is present but looks short. Consider listing more relevant tools, technologies, and soft skills.";
      } else if (skillsCount > 60) {
        score = 65;
        feedback =
          "Skills section is quite long. Try grouping and prioritizing the most relevant skills for the target role.";
      } else {
        score = 85;
        feedback =
          "Skills section looks solid. Make sure the most important skills for the job appear early.";
      }
    }

    if (key === "summary") {
      const indices = patterns
        .map((re) => lower.search(re))
        .filter((i) => i >= 0)
        .sort((a, b) => a - b);
      const summaryIndex: number =
        indices.length > 0 ? (indices[0] as number) : -1;
      const window =
        summaryIndex >= 0
          ? resumeText.slice(summaryIndex, summaryIndex + 500)
          : resumeText.slice(0, 500);
      const wordCount = tokenize(window).length;

      if (wordCount < 20) {
        score = 55;
        feedback =
          "Summary section is a bit short. Aim for 2–4 lines highlighting your role, experience, and key strengths.";
      } else if (wordCount > 120) {
        score = 60;
        feedback =
          "Summary section is quite long. Make it more concise and focused on what you bring to this role.";
      } else {
        score = 85;
        feedback =
          "Summary section looks good. Ensure it is tailored to the role and includes your years of experience and core skills.";
      }
    }

    if (key === "projects") {
      score = 75;
      feedback =
        "Projects section is present. Highlight outcomes, tech stack, and your specific contributions for each project.";
    }

    results[key] = { score, feedback };
  });

  (Object.keys(SECTION_PATTERNS) as SectionKey[]).forEach((key) => {
    if (!results[key]) {
      results[key] = {
        score: 30,
        feedback: `Consider adding a clear ${key} section to make it easy for recruiters to scan.`,
      };
    }
  });

  return results as Record<SectionKey, SectionQuality>;
}

function calculateStructuralScore(
  sectionsQuality: Record<SectionKey, SectionQuality>
): number {
  const scores = Object.values(sectionsQuality).map((s) => s.score);
  if (scores.length === 0) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.max(0, Math.min(100, Math.round(avg)));
}

function detectAtsIssues(
  resumeText: string,
  sectionsQuality: Record<SectionKey, SectionQuality>
): string[] {
  const issues: string[] = [];

  const length = resumeText.length;
  if (length < 1000) {
    issues.push(
      "Your resume seems quite short. Aim for more detail on your experience and impact where relevant."
    );
  } else if (length > 12000) {
    issues.push(
      "Your resume seems very long. Try to keep it concise (1–2 pages) and focused on the most relevant experience."
    );
  }

  const suspiciousPatterns = resumeText.match(/[│┃┆┇┊┋]/g);
  if (suspiciousPatterns && suspiciousPatterns.length > 0) {
    issues.push(
      "Your resume appears to use complex tables or columns. ATS systems may parse these poorly; prefer a simple single-column layout."
    );
  }

  if (!/education/i.test(resumeText)) {
    issues.push(
      "No clear education section detected. Consider adding an 'Education' heading with your degree, institution, and graduation year."
    );
  }

  const allLow =
    sectionsQuality.summary.score < 60 &&
    sectionsQuality.experience.score < 60 &&
    sectionsQuality.skills.score < 60 &&
    sectionsQuality.projects.score < 60;
  if (allLow) {
    issues.push(
      "Key sections (summary, experience, skills, projects) all seem weak. Consider restructuring your resume with clear headings and bullet points."
    );
  }

  if (!/- |\u2022/.test(resumeText)) {
    issues.push(
      "Few or no bullet points detected. Use bullets to make responsibilities and achievements easy to scan."
    );
  }

  return issues;
}

function buildOverallFeedback(
  matchScore: number,
  resumeScore: number,
  missingKeywords: string[],
  atsIssues: string[]
): string {
  const parts: string[] = [];

  if (matchScore >= 80) {
    parts.push(
      "Your resume is strongly aligned with this job description in terms of keywords and skills."
    );
  } else if (matchScore >= 50) {
    parts.push(
      "Your resume is moderately aligned with this job description. With a few targeted keyword additions, it could be a strong match."
    );
  } else {
    parts.push(
      "Your resume currently has low alignment with this job description. You may need to tailor it more closely."
    );
  }

  if (missingKeywords.length > 0) {
    parts.push(
      `Consider incorporating the following relevant keywords where they honestly reflect your experience: ${missingKeywords
        .slice(0, 15)
        .join(", ")}.`
    );
  }

  if (atsIssues.length > 0) {
    parts.push(
      "There are also some potential ATS or formatting issues to address so that automated systems can read your resume reliably."
    );
  } else {
    parts.push(
      "Your resume structure looks generally ATS-friendly. Focus on tailoring content and highlighting impact."
    );
  }

  parts.push(
    "Always ensure that any changes you make remain truthful and accurately represent your experience."
  );

  return parts.join(" ");
}

