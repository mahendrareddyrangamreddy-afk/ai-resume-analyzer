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
export declare function generateLlmSuggestions(input: LlmSuggestionInput): Promise<LlmSuggestionResult>;
//# sourceMappingURL=llm.d.ts.map