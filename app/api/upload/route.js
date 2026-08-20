import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import PDFParser from "pdf2json";
import { extractFromImage, extractFromText } from "@/lib/extract";
import { addReport } from "@/lib/store";

export const runtime = "nodejs";

const allowed = ["application/pdf", "image/jpeg", "image/png"];

function status(value, range) {
  const nums = String(range || "").match(/-?\d+(?:\.\d+)?/g);
  const number = Number(value);
  if (!Number.isFinite(number) || !nums || nums.length < 2) return "unknown";
  return number < Number(nums[0]) || number > Number(nums[1])
    ? "out_of_range"
    : "normal";
}

function extractPdfText(buffer) {
  return new Promise((resolve, reject) => {
    const parser = new PDFParser();

    parser.on("pdfParser_dataError", (error) =>
      reject(error.parserError || error),
    );
    parser.on("pdfParser_dataReady", (pdfData) => {
      let text = "";

      for (const page of pdfData.Pages || []) {
        for (const item of page.Texts || []) {
          try {
            text +=
              decodeURIComponent(item.R?.map((part) => part.T).join("") || "") +
              " ";
          } catch {
            text += " ";
          }
        }
        text += "\n";
      }

      resolve(text);
    });

    parser.parseBuffer(buffer);
  });
}

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("file");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { error: "Upload a PDF, JPG or PNG." },
        { status: 400 },
      );
    }

    if (!allowed.includes(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, JPG and PNG are supported." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let extracted;
    let rawText = "";

    if (file.type === "application/pdf") {
      rawText = await extractPdfText(buffer);
      if (!rawText.trim()) {
        return NextResponse.json(
          { error: "Could not extract text from this PDF." },
          { status: 400 },
        );
      }
      extracted = await extractFromText(rawText);
    } else {
      extracted = await extractFromImage(buffer, file.type);
      rawText = "Image report processed by vision model.";
    }

    const report = {
      id: crypto.randomUUID(),
      fileName: file.name,
      uploadedAt: new Date().toISOString(),
      date: extracted.reportDate || null,
      rawText,
      tests: (extracted.tests || []).map((test) => ({
        name: test.name || test.originalName || "Unknown test",
        originalName: test.originalName || test.name || "Unknown test",
        value: test.value ?? null,
        unit: test.unit ?? null,
        referenceRange: test.referenceRange ?? null,
        critical: test.critical === true,
        dataQuality: test.dataQuality || "good",
        status: status(test.value, test.referenceRange),
      })),
    };

    const rawDir = path.join(process.cwd(), "data", "raw");
    fs.mkdirSync(rawDir, { recursive: true });
    fs.writeFileSync(path.join(rawDir, `${report.id}-${file.name}`), buffer);

    addReport(report);
    return NextResponse.json({ report });
  } catch (error) {
    console.error("UPLOAD ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Upload failed" },
      { status: 500 },
    );
  }
}
