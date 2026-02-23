"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeRouter = void 0;
const express_1 = __importDefault(require("express"));
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const textExtractor_1 = require("../services/textExtractor");
const analyzer_1 = require("../services/analyzer");
const llm_1 = require("../services/llm");
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB
    },
});
exports.analyzeRouter = express_1.default.Router();
exports.analyzeRouter.post("/", upload.single("resume"), async (req, res) => {
    var _a, _b, _c;
    try {
        const file = req.file;
        const jobDescription = req.body.jobDescription;
        if (!file) {
            res.status(400).json({ error: "Resume file is required." });
            return;
        }
        if (!jobDescription || jobDescription.trim().length === 0) {
            res.status(400).json({ error: "Job description is required." });
            return;
        }
        const ext = path_1.default.extname(file.originalname).toLowerCase();
        if (ext !== ".pdf" && ext !== ".docx") {
            res.status(400).json({ error: "Only PDF and DOCX files are supported." });
            return;
        }
        const resumeText = await (0, textExtractor_1.extractTextFromResume)(file.buffer, ext);
        const analysis = await (0, analyzer_1.analyzeResume)(resumeText || "", jobDescription);
        let llm = null;
        try {
            llm = await (0, llm_1.generateLlmSuggestions)({
                resumeText,
                jobDescription,
                matchedKeywords: analysis.keywordMatch.matched,
                missingKeywords: analysis.keywordMatch.missing,
            });
        }
        catch {
            llm = null;
        }
        res.json({
            ...analysis,
            llmSuggestions: (_a = llm === null || llm === void 0 ? void 0 : llm.suggestions) !== null && _a !== void 0 ? _a : null,
            suggestedResume: (_b = llm === null || llm === void 0 ? void 0 : llm.suggestedResume) !== null && _b !== void 0 ? _b : null,
            suggestedResumePages: (_c = llm === null || llm === void 0 ? void 0 : llm.suggestedResumePages) !== null && _c !== void 0 ? _c : null,
        });
    }
    catch (error) {
        console.error("Error analyzing resume:", error);
        res
            .status(500)
            .json({ error: "An unexpected error occurred while analyzing the resume." });
    }
});
//# sourceMappingURL=analyze.js.map