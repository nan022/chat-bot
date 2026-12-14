import { createOpenAICompatible } from "@ai-sdk/openai-compatible"
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai"

// Works with any OpenAI-compatible API (OpenAI, OpenRouter, Groq, DeepSeek,
// Together, Novita, Gemini, Ollama, LM Studio, ...). See .env.example.
const { AI_BASE_URL, AI_API_KEY, AI_MODEL } = process.env

const provider = createOpenAICompatible({
  name: "ai",
  baseURL: AI_BASE_URL ?? "",
  apiKey: AI_API_KEY || undefined, // optional: local servers need no key
})

export const maxDuration = 60

export async function POST(req: Request) {
  const missing = [!AI_BASE_URL && "AI_BASE_URL", !AI_MODEL && "AI_MODEL"].filter(Boolean)
  if (missing.length) {
    return Response.json(
      { error: `Set ${missing.join(" dan ")} di .env.local (lihat .env.example)` },
      { status: 500 }
    )
  }

  const { messages }: { messages: UIMessage[] } = await req.json()

  const result = streamText({
    model: provider(AI_MODEL!),
    system:
      "Kamu asisten yang ramah dan ringkas. Jawab dalam bahasa yang dipakai pengguna. Gunakan markdown bila membantu.",
    messages: await convertToModelMessages(messages.map(inlineTextFiles)),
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
