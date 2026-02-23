import express from "express";
import multer from "multer";
import path from "path";

import { extractTextFromResume } from "../services/textExtractor";
import { analyzeResume } from "../services/analyzer";
import {
  generateLlmSuggestions,
  LlmSuggestionResult,
} from "../services/llm";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

export const analyzeRouter = express.Router();

analyzeRouter.post(
  "/",
  upload.single("resume"),
  async (req, res): Promise<void> => {
    try {
      const file = req.file;
      const jobDescription = req.body.jobDescription as string | undefined;

      if (!file) {
        res.status(400).json({ error: "Resume file is required." });
        return;
      }

      if (!jobDescription || jobDescription.trim().length === 0) {
        res.status(400).json({ error: "Job description is required." });
        return;
      }

      const ext = path.extname(file.originalname).toLowerCase();
      if (ext !== ".pdf" && ext !== ".docx") {
        res.status(400).json({ error: "Only PDF and DOCX files are supported." });
        return;
      }

      const resumeText = await extractTextFromResume(file.buffer, ext);

      const analysis = await analyzeResume(
        resumeText || "",
        jobDescription
      );

      let llm: LlmSuggestionResult | null = null;
      try {
        llm = await generateLlmSuggestions({
          resumeText,
          jobDescription,
          matchedKeywords: analysis.keywordMatch.matched,
          missingKeywords: analysis.keywordMatch.missing,
        });
      } catch {
        llm = null;
      }

      res.json({
        ...analysis,
        llmSuggestions: llm?.suggestions ?? null,
        suggestedResume: llm?.suggestedResume ?? null,
        suggestedResumePages: llm?.suggestedResumePages ?? null,
      });
    } catch (error) {
      console.error("Error analyzing resume:", error);
      res
        .status(500)
        .json({ error: "An unexpected error occurred while analyzing the resume." });
    }
  }
);

