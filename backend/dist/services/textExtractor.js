"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTextFromResume = extractTextFromResume;
const pdf_parse_1 = __importDefault(require("pdf-parse"));
const mammoth_1 = __importDefault(require("mammoth"));
async function extractTextFromResume(buffer, ext) {
    try {
        if (ext === ".pdf") {
            // First try a naive UTF-8 decode for very simple text-based PDFs
            const raw = buffer.toString("utf8");
            if (/[A-Za-z]/.test(raw)) {
                const cleaned = raw.replace(/[^\x20-\x7E\n\r]/g, " ");
                return normalizeText(cleaned);
            }
            // Fallback to pdf-parse for more complex PDFs
            const pdfData = await (0, pdf_parse_1.default)(buffer);
            return normalizeText(pdfData.text || "");
        }
        if (ext === ".docx") {
            const result = await mammoth_1.default.extractRawText({ buffer });
            return normalizeText(result.value || "");
        }
        return "";
    }
    catch (err) {
        console.error("Failed to extract text from resume file:", err);
        return "";
    }
}
function normalizeText(text) {
    return text.replace(/\r/g, " ").replace(/\s+/g, " ").trim();
}
//# sourceMappingURL=textExtractor.js.map