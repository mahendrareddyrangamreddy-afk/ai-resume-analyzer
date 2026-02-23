export interface LlmSuggestionInput {
  resumeText: string;
  jobDescription: string;
  matchedKeywords: string[];
  missingKeywords: string[];
}

export interface LlmSuggestionResult {
  suggestions: string;
  suggestedResume: string;
  suggestedResumePages: string[];
}

/**
 * Placeholder for LLM-based suggestions.
 * This implementation does not call an external API but returns
 * deterministic, rule-based guidance so the app works out of the box.
 *
 * You can later replace the internals with a real LLM call using your API key.
 */
export async function generateLlmSuggestions(
  input: LlmSuggestionInput
): Promise<LlmSuggestionResult> {
  const lines: string[] = [];

  if (input.missingKeywords.length > 0) {
    lines.push(
      `1. Add missing role-specific keywords where they genuinely apply, such as: ${input.missingKeywords
        .slice(0, 10)
        .join(", ")}.`
    );
  } else {
    lines.push(
      "1. Your resume already covers most of the important keywords in this job description. Focus on showcasing impact."
    );
  }

  lines.push(
    "2. Strengthen your summary by explicitly mentioning your target role, years of experience, and 3–5 core skills aligned with the job."
  );
  lines.push(
    "3. For each experience bullet, follow a structure like: 'Action verb + what you did + tools/skills used + measurable outcome (%, $, time saved)'."
  );
  lines.push(
    "4. Reorder your skills section so that the highest-priority skills for this job appear first."
  );
  lines.push(
    "5. Remove overly decorative elements (tables, multiple columns, graphics) and keep formatting simple so ATS systems can parse it cleanly."
  );

  const suggestedResume = buildSuggestedResume(input.resumeText, input.jobDescription);
  const suggestedResumePages = [suggestedResume];

  return {
    suggestions: lines.join(" "),
    suggestedResume,
    suggestedResumePages,
  };
}

function buildSuggestedResume(resumeText: string, jobDescription: string): string {
  const nameMatch =
    /name[:\-]\s*([A-Za-z .]+)/i.exec(resumeText) ||
    /^([A-Za-z][A-Za-z .]{2,60})$/m.exec(resumeText);
  const name =
    (nameMatch && nameMatch[1] && nameMatch[1].trim()) || "Your Name";

  const emailMatch = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.exec(
    resumeText
  );
  const email = emailMatch ? emailMatch[0] : "your.email@example.com";

  const phoneMatch = /(\+?\d[\d ]{8,15})/.exec(resumeText);
  const phone =
    phoneMatch && phoneMatch[1]
      ? phoneMatch[1].replace(/\s+/g, " ")
      : "XXXXXXXXXX";

  const lowerJd = jobDescription.toLowerCase();
  let targetRole = "Entry-level Software / Data Role";
  if (lowerJd.includes("data analyst")) {
    targetRole = "Entry-level Data Analyst";
  } else if (lowerJd.includes("software engineer")) {
    targetRole = "Entry-level Software Engineer";
  } else if (lowerJd.includes("developer")) {
    targetRole = "Entry-level Developer";
  }

  const headerLine = `${name}
Email: ${email}    Phone: ${phone}`;

  const summary = `Career Objective:
To secure an ${targetRole.toLowerCase()} role in a good company where I can apply my technical skills, learn from real projects, and contribute to the growth of the organization.`;

  const education = `Education:
1. B.Tech in Computer Science Engineering (2022–2026) - [Your College Name], [City]
2. 12th - [Your School Name], [City] (75%)
3. 10th - [Your School Name], [City]`;

  const skills = `Skills:
Python, Java, C, HTML, MS Excel, basic SQL, good communication, hard-working, teamwork, problem solving`;

  const experience = `Experience:
If you have worked in any company, internship, or part-time role, write 2–4 bullet points like:
- Assisted with data entry and cleaning using Excel and Python.
- Helped create simple reports and charts for the team.
If you do not have experience yet, you can mention academic or personal projects instead.`;

  const declaration = `Declaration:
I hereby declare that the above information is true and correct to the best of my knowledge.

Date: _____________                     Signature: ______________________
Place: _____________`;

  return `${headerLine}

${summary}

${education}

${skills}

${experience}

${declaration}`;
}

