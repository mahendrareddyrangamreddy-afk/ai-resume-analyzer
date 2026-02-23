import pdfParse from "pdf-parse";
import mammoth from "mammoth";

export async function extractTextFromResume(
  buffer: Buffer,
  ext: string
): Promise<string> {
  try {
    if (ext === ".pdf") {
      // First try a naive UTF-8 decode for very simple text-based PDFs
      const raw = buffer.toString("utf8");
      if (/[A-Za-z]/.test(raw)) {
        const cleaned = raw.replace(/[^\x20-\x7E\n\r]/g, " ");
        return normalizeText(cleaned);
      }

      // Fallback to pdf-parse for more complex PDFs
      const pdfData = await pdfParse(buffer);
      return normalizeText(pdfData.text || "");
    }

    if (ext === ".docx") {
      const result = await mammoth.extractRawText({ buffer });
      return normalizeText(result.value || "");
    }

    return "";
  } catch (err) {
    console.error("Failed to extract text from resume file:", err);
    return "";
  }
}

function normalizeText(text: string): string {
  return text.replace(/\r/g, " ").replace(/\s+/g, " ").trim();
}

