import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const dataUrl = z.string().startsWith("data:image/").max(3_000_000);

function parseDataUrl(url: string) {
  const m = url.match(/^data:([^;]+);base64,(.+)$/);
  if (!m || !m[1] || !m[2]) return null;
  return { mimeType: m[1], data: m[2] };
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

async function askGemini(prompt: string, images: string[]): Promise<string> {
  // .env ファイルから API キーを安全に読み込む
 const apiKey = (process.env["GEMINI_API_KEY"] || process.env["VITE_GEMINI_API_KEY"] || "").trim();
  if (!apiKey || apiKey.includes("ここに")) {
    throw new Error("APIキーが .env に設定されていません");
  }

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: prompt },
  ];

  for (const img of images) {
    const parsed = parseDataUrl(img);
    if (parsed) {
      parts.push({
        inlineData: {
          mimeType: parsed.mimeType,
          data: parsed.data,
        },
      });
    }
  }

  // モデル名を最新の gemini-3.5-flash-lite に更新
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ contents: [{ parts }] }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google HTTP ${res.status}: ${errText}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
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
      const text = await askGemini(
        `高校の落とし物アプリです。写真を見てJSON形式のみで返答してください。
{"title": "品名と主な色(20字以内)", "category": ${JSON.stringify(CATS)}のいずれか, "note": "特徴(80字以内)", "valuable": スマホ/財布/定期券/鍵/イヤホンならtrue}
言語コード: "${data.lang}"。実名やカード番号は絶対に書かないでください。`,
        [data.image],
      );
      const r = parseJson<PhotoAnalysis>(text);
      if (r) {
        return {
          result: {
            title: String(r.title ?? "").slice(0, 40),
            category: CATS.includes(r.category) ? r.category : "other",
            note: String(r.note ?? "").slice(0, 200),
            valuable: Boolean(r.valuable),
          },
        };
      }
      return { result: null, error: "AIの返答を読み取れませんでした" };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error("【Gemini通信エラー】:", msg);
      return { result: null, error: msg };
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
      const text = await askGemini(
        `Compare handwriting styles (${ids}). Image 1 is the target handwriting on the lost item, and the other images are student samples. Reply ONLY with JSON {"matches":[{"id": sample id, "score": 0-100, "reason": "short comment in ${data.lang}"}]}`,
        [data.target, ...data.samples.map((s) => s.image)],
      );
      const r = parseJson<{ matches: HandwritingMatch[] }>(text);
      const valid = new Set(data.samples.map((s) => s.id));
      const matches = (r?.matches ?? [])
        .filter((m) => valid.has(m.id))
        .map((m) => ({
          id: m.id,
          score: Math.max(0, Math.min(100, Math.round(Number(m.score) || 0))),
          reason: String(m.reason ?? ""),
        }))
        .sort((a, b) => b.score - a.score);

      if (matches.length) {
        return { matches };
      }
      return { matches: [], error: "AIの照合結果を読み取れませんでした" };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error("【筆跡照合エラー】:", msg);
      return { matches: [], error: msg };
    }
  });