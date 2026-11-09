import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

const MODEL = "openai/gpt-6-astra";
const dataUrl = z.string().startsWith("data:image/").max(3_000_000);

function outputText(res: unknown): string {
  const out = (res as { output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }> }).output ?? [];
  return out
    .flatMap((o) => (o.type === "message" ? (o.content ?? []) : []))
    .filter((c) => c.type === "output_text")
    .map((c) => c.text ?? "")
    .join("");
}

function parseJson<T>(text: string): T | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]) as T;
  } catch {
    return null;
  }
}

async function ask(prompt: string, images: string[]) {
  const res = await generateResponse({
    model: MODEL,
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: prompt },
          ...images.map((image_url) => ({ type: "input_image" as const, image_url, detail: "auto" as const })),
        ],
      },
    ],
  });
  return outputText(res);
}

const CATS = ["stationery", "clothing", "bottle", "bag", "umbrella", "music", "electronics", "card", "other"];

export type PhotoAnalysis = {
  title: string;
  category: string;
  note: string;
  valuable: boolean;
};

export const analyzePhoto = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ image: dataUrl, lang: z.string().max(10) }).parse(d))
  .handler(async ({ data }): Promise<{ result: PhotoAnalysis | null; error?: string }> => {
    try {
      const text = await ask(
        `You help a high school lost-and-found app. Look at the photo of a lost item and reply ONLY with JSON:
{"title": short item name with main color (max 20 chars), "category": one of ${JSON.stringify(CATS)}, "note": features useful to identify it such as color, brand-like shape, stickers, keychains, written text (max 80 chars), "valuable": true if wallet, phone, earphones, IC/commuter card, student ID, keys, or money}.
Write title and note in the language with code "${data.lang}". Never transcribe full names, ID numbers or card numbers; say "name written" instead.`,
        [data.image],
      );
      const r = parseJson<PhotoAnalysis>(text);
      if (!r) return { result: null, error: "parse" };
      return {
        result: {
          title: String(r.title ?? "").slice(0, 40),
          category: CATS.includes(r.category) ? r.category : "other",
          note: String(r.note ?? "").slice(0, 200),
          valuable: Boolean(r.valuable),
        },
      };
    } catch (e) {
      console.error("analyzePhoto", e instanceof GatewayError ? e.code : e);
      return { result: null, error: e instanceof GatewayError ? e.code : "failed" };
    }
  });

export type HandwritingMatch = { id: string; score: number; reason: string };

export const compareHandwriting = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        target: dataUrl,
        samples: z.array(z.object({ id: z.string().max(40), image: dataUrl })).min(1).max(8),
        lang: z.string().max(10),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<{ matches: HandwritingMatch[]; error?: string }> => {
    try {
      const ids = data.samples.map((s, i) => `Image ${i + 2} = id "${s.id}"`).join(", ");
      const text = await ask(
        `Image 1 is unknown handwriting from an unnamed school item or paper. The other images are registered handwriting samples: ${ids}.
Compare stroke style (slant, stops, sweeps, pressure, letter spacing, size). Reply ONLY with JSON {"matches":[{"id": sample id, "score": 0-100 similarity, "reason": one short sentence in language "${data.lang}"}]} covering every sample, sorted by score descending. Be conservative; do not exceed 95.`,
        [data.target, ...data.samples.map((s) => s.image)],
      );
      const r = parseJson<{ matches: HandwritingMatch[] }>(text);
      const valid = new Set(data.samples.map((s) => s.id));
      const matches = (r?.matches ?? [])
        .filter((m) => valid.has(m.id))
        .map((m) => ({ id: m.id, score: Math.max(0, Math.min(100, Math.round(Number(m.score) || 0))), reason: String(m.reason ?? "").slice(0, 160) }))
        .sort((a, b) => b.score - a.score);
      return matches.length ? { matches } : { matches: [], error: "parse" };
    } catch (e) {
      console.error("compareHandwriting", e instanceof GatewayError ? e.code : e);
      return { matches: [], error: e instanceof GatewayError ? e.code : "failed" };
    }
  });
