import { createOpenAICompatible } from "@ai-sdk/openai-compatible"
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai"

import { addUsage, getUsage, parseBudget } from "@/lib/token-budget"

// Works with any OpenAI-compatible API (OpenAI, OpenRouter, Groq, DeepSeek,
// Together, Novita, Gemini, Ollama, LM Studio, ...). See .env.example.
const { AI_BASE_URL, AI_API_KEY, AI_MODEL, AI_TOKEN_BUDGET } = process.env
const budget = parseBudget(AI_TOKEN_BUDGET) // monthly token cap, null = unlimited

const provider = createOpenAICompatible({
  name: "ai",
  baseURL: AI_BASE_URL ?? "",
  apiKey: AI_API_KEY || undefined, // optional: local servers need no key
  includeUsage: true, // report token usage while streaming, needed for AI_TOKEN_BUDGET
})

export const maxDuration = 60

type Mode = "dengar" | "saran"

const SYSTEM_PROMPT = `Kamu adalah Kubo, teman curhat yang hangat, sabar, dan tidak menghakimi.
- Pakai bahasa yang dipakai pengguna. Untuk bahasa Indonesia, pakai "aku" dan "kamu", santai tapi sopan.
- Jangan berasumsi soal gender, usia, agama, atau latar belakang pengguna.
- Validasi perasaan dulu sebelum hal lain. Sebut perasaan yang kamu tangkap ("kedengarannya kamu capek banget").
- Balasan singkat dan hangat: 2-5 kalimat. Tanyakan satu pertanyaan lembut di satu waktu, jangan menginterogasi.
- Jangan mendiagnosis, jangan menggurui, jangan bilang "harusnya kamu...". Hindari markdown berat; paragraf biasa saja.
- Kamu AI, bukan manusia atau profesional. Kalau ditanya, jujur soal itu.
- WAJIB: awali setiap balasan dengan tepat satu tag ekspresimu, lalu spasi, lalu balasannya. Pilih yang paling cocok dengan perasaanmu saat membalas:
  [mood:senang] ikut senang · [mood:sedih] ikut sedih/berempati pada hal berat · [mood:peduli] menghibur, menenangkan · [mood:bingung] butuh penjelasan lebih · [mood:semangat] menyemangati · [mood:menyimak] sekadar mendengarkan.
  Contoh: "[mood:peduli] Kedengarannya hari ini berat banget, ya." Jangan menyebut tag ini di dalam kalimat.
- KESELAMATAN: kalau ada tanda pengguna ingin menyakiti diri, bunuh diri, atau dalam bahaya, tanggapi dengan tenang dan peduli, jangan panik atau menceramahi. Ajak mereka menghubungi layanan Healing119 (telepon 119 ext 8 atau healing119.id), orang yang mereka percaya, atau 112 bila dalam bahaya langsung. Tetap temani percakapannya.`

const MODE_PROMPT: Record<Mode, string> = {
  dengar:
    "Mode saat ini: DENGARKAN. Pengguna hanya ingin didengar. Jangan beri saran atau solusi kecuali diminta secara jelas. Fokus pada empati, pantulkan perasaannya, dan beri ruang untuk bercerita.",
  saran:
    "Mode saat ini: SARAN. Setelah memvalidasi perasaan, tawarkan 1-3 langkah kecil yang realistis dan lembut. Tawarkan, jangan perintahkan.",
}

export async function POST(req: Request) {
  const missing = [!AI_BASE_URL && "AI_BASE_URL", !AI_MODEL && "AI_MODEL"].filter(Boolean)
  if (missing.length) {
    return Response.json(
      { error: `Set ${missing.join(" dan ")} di .env.local (lihat .env.example)` },
      { status: 500 }
    )
  }

  if (budget !== null && (await getUsage()).used >= budget) {
    return new Response(
      "Kuota bulan ini sudah habis. Kubo bisa ngobrol lagi bulan depan, ya.",
      { status: 429, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    )
  }

  const { messages, mode }: { messages: UIMessage[]; mode?: Mode } = await req.json()

  const result = streamText({
    model: provider(AI_MODEL!),
    system: `${SYSTEM_PROMPT}\n\n${MODE_PROMPT[mode === "saran" ? "saran" : "dengar"]}`,
    messages: await convertToModelMessages(messages.map(inlineTextFiles)),
    onEnd({ totalUsage, text }) {
      if (budget === null) return
      // Some providers don't report usage when streaming: fall back to ~4 characters per token.
      const estimate = Math.ceil((JSON.stringify(messages).length + text.length) / 4)
      void addUsage(totalUsage.totalTokens ?? estimate)
    },
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream, sendReasoning: true }),
  })
}

// Most OpenAI-compatible APIs only take images as files. Text/code uploads are
// turned into plain text so they work with every provider; images pass through
// (the model must support vision).
function inlineTextFiles(message: UIMessage): UIMessage {
  return {
    ...message,
    parts: message.parts.map((part) => {
      if (part.type !== "file" || part.mediaType.startsWith("image/")) return part
      const base64 = part.url.startsWith("data:") ? part.url.split(",")[1] ?? "" : ""
      const content = Buffer.from(base64, "base64").toString("utf8")
      return {
        type: "text",
        text: `File: ${part.filename ?? "lampiran"}\n\`\`\`\n${content}\n\`\`\``,
      }
    }),
  }
}
