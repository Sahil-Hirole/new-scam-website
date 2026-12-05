import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import {
  GEMINI_RESPONSE_SCHEMA,
  GEMINI_SYSTEM_INSTRUCTION,
} from "./src/constants.ts";
import { maskSensitiveData } from "./src/lib/rules.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "8mb" }));

  app.post("/api/check", async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: "Gemini API key not configured" });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawText = typeof body.text === "string" ? body.text.slice(0, 12000) : "";
    const rawLink = typeof body.link === "string" ? body.link.slice(0, 2000) : "";
    const imageBase64 =
      typeof body.imageBase64 === "string" ? body.imageBase64 : "";
    const imageMimeType =
      typeof body.imageMimeType === "string" ? body.imageMimeType : "";

    const safeText = maskSensitiveData(rawText).maskedText.trim();
    const safeLink = maskSensitiveData(rawLink).maskedText.trim();
    const hasImage =
      Boolean(imageBase64) &&
      ALLOWED_IMAGE_MIME_TYPES.has(imageMimeType.toLowerCase()) &&
      imageBase64.length <= 5_600_000;

    if (!safeText && !safeLink && !hasImage) {
      res.status(400).json({ error: "No input provided to check." });
      return;
    }

    const promptLines: string[] = ["Check this possible scam."];
    if (hasImage) {
      promptLines.push("A screenshot is attached.");
    }
    if (safeText) {
      promptLines.push(`Message or call script: ${safeText}`);
    }
    if (safeLink) {
      promptLines.push(`Link to analyse as text only: ${safeLink}`);
    }
    promptLines.push(
      "For tactics, copy exact short phrases from the Message or call script above when present. Return only the requested JSON."
    );

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (hasImage) {
      parts.push({
        inlineData: {
          mimeType: imageMimeType.toLowerCase(),
          data: imageBase64,
        },
      });
    }
    parts.push({ text: promptLines.join("\n") });

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts },
        config: {
          temperature: 0.2,
          systemInstruction: GEMINI_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: GEMINI_RESPONSE_SCHEMA,
        },
      });

      const rawJson = (response.text ?? "").trim();
      if (!rawJson) {
        res.status(502).json({ error: "Empty response from Gemini" });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json({ result: parsed });
    } catch (err) {
      console.error("Gemini /api/check error:", err);
      res.status(502).json({ error: "Could not complete check with Gemini" });
    }
  });

  app.post("/api/complaint", async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: "Gemini API key not configured" });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const fields = {
      whatHappened:
        typeof body.whatHappened === "string"
          ? maskSensitiveData(body.whatHappened.slice(0, 2000)).maskedText.trim()
          : "",
      whenHappened:
        typeof body.whenHappened === "string"
          ? maskSensitiveData(body.whenHappened.slice(0, 500)).maskedText.trim()
          : "",
      amountSent:
        typeof body.amountSent === "string"
          ? maskSensitiveData(body.amountSent.slice(0, 500)).maskedText.trim()
          : "",
      howContacted:
        typeof body.howContacted === "string"
          ? maskSensitiveData(body.howContacted.slice(0, 500)).maskedText.trim()
          : "",
      transactionId:
        typeof body.transactionId === "string"
          ? maskSensitiveData(body.transactionId.slice(0, 500)).maskedText.trim()
          : "",
    };

    if (
      !fields.whatHappened ||
      !fields.whenHappened ||
      !fields.amountSent ||
      !fields.howContacted ||
      !fields.transactionId
    ) {
      res.status(400).json({ error: "Please answer all five questions first." });
      return;
    }

    const prompt = [
      "Write a clear, calm cybercrime complaint summary in simple English (Class 6 reading level) that a person in India can read aloud to 1930, paste into cybercrime.gov.in, or send to their bank.",
      "Include: what happened, when it happened, amount lost (if known), how the scammer contacted them, transaction ID (if provided), a request to report the fraud, and a request to block the card, account, and UPI.",
      "CRITICAL: Do NOT include any OTP, card number, Aadhaar number, CVV, UPI PIN, or password. Do not invent facts, phone numbers, or links.",
      `What happened: ${fields.whatHappened}`,
      `When it happened: ${fields.whenHappened}`,
      `Amount sent: ${fields.amountSent}`,
      `How they contacted the user: ${fields.howContacted}`,
      `Transaction ID: ${fields.transactionId}`,
    ].join("\n");

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0.2,
          systemInstruction: GEMINI_SYSTEM_INSTRUCTION,
        },
      });

      const summary = (response.text ?? "").trim();
      if (!summary) {
        res.status(502).json({ error: "Empty complaint response" });
        return;
      }

      res.json({ summary });
    } catch (err) {
      console.error("Gemini /api/complaint error:", err);
      res.status(502).json({ error: "Could not create complaint summary" });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build files not found.");
      }
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`Scam Check server listening on http://localhost:${port}`);
  });
}

startServer();
