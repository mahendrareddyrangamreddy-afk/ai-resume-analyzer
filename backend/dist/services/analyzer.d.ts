type SectionKey = "summary" | "experience" | "skills" | "projects";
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
export declare function analyzeResume(resumeText: string, jobDescription: string): Promise<AnalysisResult>;
export {};
//# sourceMappingURL=analyzer.d.ts.map