"use client"

import { useState } from "react"
import { useChat } from "@ai-sdk/react"
import type { FileUIPart } from "ai"
import {
  CopyIcon,
  HeartHandshakeIcon,
  PaperclipIcon,
  RefreshCcwIcon,
  SquarePenIcon,
} from "lucide-react"

import {
  Attachment,
  AttachmentInfo,
  AttachmentPreview,
  AttachmentRemove,
  Attachments,
} from "@/components/ai-elements/attachments"
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation"
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message"
import {
  PromptInput,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Button } from "@/components/ui/button"
import { MASCOT_NAME, Mascot, splitMood, type Mood } from "@/components/Mascot"
import { cn } from "@/lib/utils"

type Mode = "dengar" | "saran"

const MODES: { value: Mode; label: string }[] = [
  { value: "dengar", label: "Dengarkan aja" },
  { value: "saran", label: "Kasih saran" },
]

const STARTERS = [
  "Aku capek banget hari ini",
  "Lagi sedih, pengen didengerin aja",
  "Aku kepikiran soal hubunganku",
  "Aku cemas soal masa depan",
  "Akhir-akhir ini aku ngerasa kesepian",
]

// Images go to the model as-is (needs a vision model); text files are inlined as text by the API route.
const ACCEPT = [
  "image/*", "text/*", "application/json",
  ...".md .csv .json .txt".split(" "),
].join(",")
const MAX_FILES = 5
const MAX_FILE_SIZE = 2 * 1024 * 1024

const UPLOAD_ERRORS = {
  accept: "Tipe file belum didukung. Kamu bisa kirim gambar atau file teks.",
  max_file_size: "Ukuran file maksimal 2 MB.",
  max_files: `Maksimal ${MAX_FILES} file per pesan.`,
}

export function ChatBot() {
  const { messages, sendMessage, status, stop, regenerate, setMessages, error } =
    useChat()
  const [mode, setMode] = useState<Mode>("dengar")
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [typing, setTyping] = useState(false)
  const busy = status === "submitted" || status === "streaming"

  const last = messages.at(-1)
  const lastReply = last?.role === "assistant" ? splitMood(textOf(last.parts)) : undefined
  const waitingForText = busy && !lastReply?.body

  // Kubo's face follows the conversation: confused on error, thinking while replying,
  // listening while you type, otherwise the mood of its last reply.
  const headerMood: Mood = error
    ? "confused"
    : busy
      ? (lastReply?.mood ?? "thinking")
      : typing
        ? "listening"
        : (lastReply?.mood ?? "idle")

  function send(text: string, files: FileUIPart[] = []) {
    if ((!text.trim() && files.length === 0) || busy) return
    setUploadError(null)
    setTyping(false)
    void sendMessage({ text, files }, { body: { mode } })
  }

  return (
    <section className="shadow-soft flex h-full w-full max-w-3xl min-w-0 flex-col overflow-hidden rounded-3xl border bg-card">
      <header className="flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Mascot mood={headerMood} className="size-11 shrink-0" />
          <div className="min-w-0">
            <h1 className="leading-tight font-bold">{MASCOT_NAME}</h1>
            <p className="truncate text-xs text-muted-foreground">
              Teman curhatmu, siap dengerin kapan aja
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Mulai cerita baru"
          className="rounded-full"
          disabled={messages.length === 0}
          onClick={() => {
            void stop()
            setMessages([])
          }}
        >
          <SquarePenIcon />
          <span className="hidden sm:inline">Cerita baru</span>
        </Button>
      </header>

      <Conversation className="min-h-0">
        <ConversationContent className="mx-auto w-full max-w-2xl gap-5 px-4 py-6 sm:px-6">
          {messages.length === 0 ? (
            <ConversationEmptyState className="gap-4 py-8">
              <Mascot mood={typing ? "listening" : "idle"} className="size-28" />
              <div className="space-y-2">
                <h2 className="text-xl font-bold">Hai, aku {MASCOT_NAME}.</h2>
                <p className="mx-auto max-w-sm text-muted-foreground">
                  Lagi kepikiran apa? Cerita aja pelan-pelan, nggak ada yang salah
                  di sini. Aku dengerin.
                </p>
              </div>
              <p className="max-w-xs text-xs text-muted-foreground">
                {MASCOT_NAME} adalah AI. Ceritamu tidak disimpan di aplikasi ini.
              </p>
            </ConversationEmptyState>
          ) : (
            messages.map((message, index) => {
              const isLast = index === messages.length - 1
              const streaming = busy && isLast
              const raw = textOf(message.parts)

              if (message.role === "user") {
                return (
                  <Message key={message.id} from="user">
                    <MessageFiles parts={message.parts} />
                    {raw && (
                      <MessageContent className="text-[0.95rem] group-[.is-user]:rounded-2xl group-[.is-user]:rounded-br-md group-[.is-user]:bg-(--brand-soft)">
                        <p className="whitespace-pre-wrap">{raw}</p>
                      </MessageContent>
                    )}
                  </Message>
                )
              }

              const { mood, body: text } = splitMood(raw)
              if (!text) return null

              return (
                <Message key={message.id} from="assistant">
                  <div className="flex items-start gap-3">
                    <Mascot mood={mood ?? (streaming ? "thinking" : "listening")} className="mt-1 size-9 shrink-0" />
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <MessageContent className="rounded-2xl rounded-tl-md bg-muted px-4 py-3 text-[0.95rem] leading-relaxed">
                        <MessageResponse isAnimating={streaming}>{text}</MessageResponse>
                      </MessageContent>
                      {!streaming && (
                        <MessageActions>
                          <MessageAction
                            tooltip="Salin"
                            onClick={() => navigator.clipboard.writeText(text)}
                          >
                            <CopyIcon className="size-3.5" />
                          </MessageAction>
                          {isLast && (
                            <MessageAction
                              tooltip="Balas ulang"
                              onClick={() => void regenerate({ body: { mode } })}
                            >
                              <RefreshCcwIcon className="size-3.5" />
                            </MessageAction>
                          )}
                        </MessageActions>
                      )}
                    </div>
                  </div>
                </Message>
              )
            })
          )}

          {waitingForText && (
            <div className="flex items-center gap-3" aria-live="polite">
              <Mascot mood="thinking" className="size-9 shrink-0" />
              <Shimmer className="text-sm">{`${MASCOT_NAME} sedang menulis...`}</Shimmer>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 rounded-2xl bg-destructive/10 p-4 text-sm"
            >
              <Mascot mood="confused" className="size-10 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{MASCOT_NAME} belum bisa membalas</p>
                <p className="break-words text-muted-foreground">
                  {error.message || "Coba lagi sebentar lagi, ya."}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => void regenerate({ body: { mode } })}
              >
                Coba lagi
              </Button>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t px-4 pt-3 pb-4 sm:px-6">
        <div className="mx-auto w-full max-w-2xl space-y-3">
          {messages.length === 0 && (
            <Suggestions className="gap-2 pb-1">
              {STARTERS.map((starter) => (
                <Suggestion
                  key={starter}
                  suggestion={starter}
                  onClick={send}
                  className="border-(--brand)/25 bg-(--brand-soft)/60 font-normal hover:bg-(--brand-soft)"
                />
              ))}
            </Suggestions>
          )}

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span id="mode-label" className="text-muted-foreground">
              {MASCOT_NAME} sebaiknya:
            </span>
            <div role="radiogroup" aria-labelledby="mode-label" className="flex rounded-full bg-muted p-1">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.value}
                  onClick={() => setMode(m.value)}
                  className={cn(
                    "rounded-full px-3 py-1 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    mode === m.value
                      ? "bg-(--brand) text-(--brand-fg) shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <PromptInput
            onSubmit={(message) => send(message.text, message.files)}
            onError={(err) => setUploadError(UPLOAD_ERRORS[err.code])}
            accept={ACCEPT}
            multiple
            maxFiles={MAX_FILES}
            maxFileSize={MAX_FILE_SIZE}
            className="[&>div]:rounded-2xl [&>div]:bg-background"
          >
            <PendingAttachments />
            <PromptInputBody>
              <PromptInputTextarea
                placeholder="Ceritain apa aja di sini..."
                onChange={(e) => setTyping(e.currentTarget.value.trim().length > 0)}
              />
            </PromptInputBody>
            <PromptInputFooter>
              <AttachButton />
              <span className="mr-auto px-1 text-xs text-muted-foreground max-sm:hidden">
                Enter untuk kirim, Shift + Enter untuk baris baru
              </span>
              <PromptInputSubmit
                status={status}
                onStop={() => void stop()}
                className="rounded-full bg-(--brand) text-(--brand-fg) hover:bg-(--brand)/90"
              />
            </PromptInputFooter>
          </PromptInput>
          {uploadError && (
            <p role="alert" className="text-xs text-destructive">
              {uploadError}
            </p>
          )}

          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <HeartHandshakeIcon className="mt-px size-3.5 shrink-0" />
            <span>
              {MASCOT_NAME} bukan pengganti psikolog. Kalau kamu butuh bantuan segera,
              hubungi <strong className="font-semibold text-foreground">119 ext 8</strong>{" "}
              (
              <a
                href="https://healing119.id"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                Healing119
              </a>
              ) atau <strong className="font-semibold text-foreground">112</strong>.
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}

function textOf(parts: { type: string; text?: string }[]) {
  return parts.map((part) => (part.type === "text" ? (part.text ?? "") : "")).join("")
}

function AttachButton() {
  const { openFileDialog } = usePromptInputAttachments()
  return (
    <PromptInputButton
      tooltip="Lampirkan gambar atau file teks"
      aria-label="Lampirkan file"
      onClick={openFileDialog}
    >
      <PaperclipIcon className="size-4" />
    </PromptInputButton>
  )
}

/** Files picked but not sent yet, shown above the textarea with a remove button. */
function PendingAttachments() {
  const { files, remove } = usePromptInputAttachments()
  if (files.length === 0) return null
  return (
    <PromptInputHeader>
      <Attachments variant="inline">
        {files.map((file) => (
          <Attachment key={file.id} data={file} onRemove={() => remove(file.id)}>
            <AttachmentPreview />
            <AttachmentInfo className="max-w-40" />
            <AttachmentRemove label={`Hapus ${file.filename ?? "file"}`} />
          </Attachment>
        ))}
      </Attachments>
    </PromptInputHeader>
  )
}

/** Files sent with a message: images as thumbnails, other files as named chips. */
function MessageFiles({ parts }: { parts: { type: string }[] }) {
  const files = parts.filter((part): part is FileUIPart => part.type === "file")
  if (files.length === 0) return null
  const images = files.filter((f) => f.mediaType.startsWith("image/"))
  const others = files.filter((f) => !f.mediaType.startsWith("image/"))
  return (
    <div className="ml-auto flex flex-col items-end gap-2">
      {images.length > 0 && (
        <Attachments variant="grid">
          {images.map((file, i) => (
            <Attachment key={i} data={{ ...file, id: String(i) }} className="rounded-2xl">
              <AttachmentPreview />
            </Attachment>
          ))}
        </Attachments>
      )}
      {others.length > 0 && (
        <Attachments variant="inline">
          {others.map((file, i) => (
            <Attachment key={i} data={{ ...file, mediaType: "text/plain", id: String(i) }}>
              <AttachmentPreview />
              <AttachmentInfo className="max-w-48" />
            </Attachment>
          ))}
        </Attachments>
      )}
    </div>
  )
}
