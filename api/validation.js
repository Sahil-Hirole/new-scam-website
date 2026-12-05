// Strict Zod request validation schemas for /api/gemini-proxy.
import { z } from "zod";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
];

const checkPayloadSchema = z
  .object({
    mode: z.literal("check").default("check"),
    text: z.string().max(12000).optional().default(""),
    link: z.string().max(2000).optional().default(""),
    imageBase64: z.string().max(5_600_000).optional().default(""),
    imageMimeType: z.string().max(40).optional().default(""),
  })
  .superRefine((val, ctx) => {
    const hasText = val.text.trim().length > 0;
    const hasLink = val.link.trim().length > 0;
    const hasImg = val.imageBase64.trim().length > 0;

    if (!hasText && !hasLink && !hasImg) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please add a message, link, or screenshot first.",
      });
    }

    if (hasImg && !ALLOWED_IMAGE_MIME_TYPES.includes(val.imageMimeType.toLowerCase())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Unsupported screenshot image format.",
      });
    }
  });

const storyPayloadSchema = z.object({
  mode: z.literal("story"),
  text: z.string().trim().min(1, "Please paste a message or conversation first.").max(12000),
});

const complaintPayloadSchema = z.object({
  mode: z.literal("complaint"),
  whatHappened: z.string().trim().min(1, "Please answer all five questions first.").max(2000),
  whenHappened: z.string().trim().min(1, "Please answer all five questions first.").max(400),
  amountSent: z.string().trim().min(1, "Please answer all five questions first.").max(400),
  howContacted: z.string().trim().min(1, "Please answer all five questions first.").max(400),
  transactionId: z.string().trim().min(1, "Please answer all five questions first.").max(400),
});

const askPayloadSchema = z.object({
  mode: z.literal("ask"),
  question: z.string().trim().min(1, "Please type or speak your question first.").max(3000),
  language: z.enum(["en", "hi"]).optional().default("en"),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "ruko"]),
        text: z.string().max(1000),
      })
    )
    .max(6)
    .optional()
    .default([]),
});

export const proxyRequestSchema = z.discriminatedUnion("mode", [
  checkPayloadSchema,
  storyPayloadSchema,
  complaintPayloadSchema,
  askPayloadSchema,
]);

export function validateProxyRequest(rawBody) {
  const normalized =
    rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)
      ? { mode: rawBody.mode ?? "check", ...rawBody }
      : {};
  return proxyRequestSchema.safeParse(normalized);
}
