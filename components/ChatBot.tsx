"use client"

import { useState } from "react"
import { useChat } from "@ai-sdk/react"
import type { FileUIPart } from "ai"
import {
  CopyIcon,
  PaperclipIcon,
  RefreshCcwIcon,
  SquarePenIcon,
  TriangleAlertIcon,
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
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Button } from "@/components/ui/button"
import { IsoCube } from "@/components/IsoCube"

const SUGGESTIONS = [
  "Jelaskan proyeksi isometrik dengan contoh sederhana",
  "Buatkan REST API kecil di Go dengan net/http",
  "Apa beda Server Component dan Client Component di Next.js?",
]

// Images go to the model as-is (needs a vision model); text/code files are inlined as text by the API route.
const ACCEPT = [
  "image/*", "text/*", "application/json", "application/xml",
  ...".md .csv .json .yml .yaml .toml .xml .sql .html .css .js .jsx .ts .tsx .py .go .java .kt .c .h .cpp .cs .rs .rb .php .sh".split(" "),
].join(",")
const MAX_FILES = 5
const MAX_FILE_SIZE = 2 * 1024 * 1024

const UPLOAD_ERRORS = {
  accept: "Tipe file tidak didukung. Gunakan gambar atau file teks/kode.",
  max_file_size: "Ukuran file maksimal 2 MB.",
  max_files: `Maksimal ${MAX_FILES} file per pesan.`,
}

export function ChatBot() {
  const { messages, sendMessage, status, stop, regenerate, setMessages, error } =
    useChat()
  const [uploadError, setUploadError] = useState<string | null>(null)
  const busy = status === "submitted" || status === "streaming"

  function send(text: string, files: FileUIPart[] = []) {
    if ((!text.trim() && files.length === 0) || busy) return
    setUploadError(null)
    void sendMessage({ text, files })
  }

  return (
    <section className="iso-block flex h-full w-full max-w-3xl min-w-0 flex-col overflow-hidden rounded-lg bg-card">
      <header className="flex items-center justify-between gap-3 border-b-[1.5px] border-(--iso-edge) px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <IsoCube className="size-9 shrink-0" />
          <div className="min-w-0">
            <h1 className="leading-tight font-semibold">Cet Bot</h1>
            <p className="truncate text-xs text-muted-foreground">
              Asisten AI open source
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          aria-label="Mulai chat baru"
          className="iso-block-sm iso-press rounded-md"
          disabled={messages.length === 0}
          onClick={() => {
            void stop()
            setMessages([])
          }}
        >
          <SquarePenIcon />
          <span className="hidden sm:inline">Chat baru</span>
        </Button>
      </header>

      <Conversation className="min-h-0">
        <ConversationContent className="mx-auto w-full max-w-2xl gap-6 px-4 py-6 sm:px-6">
          {messages.length === 0 ? (
            <ConversationEmptyState className="gap-5 py-12">
              <IsoCube className="size-20" />
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold">Mau bahas apa hari ini?</h2>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Ketik pertanyaan di bawah atau pilih salah satu contoh.
                  Jawaban muncul langsung saat model menulis.
                </p>
              </div>
            </ConversationEmptyState>
          ) : (
            messages.map((message, index) => {
              const isLast = index === messages.length - 1
              const streaming = busy && isLast
              const text = message.parts
                .map((part) => (part.type === "text" ? part.text : ""))
                .join("")

              return (
                <Message key={message.id} from={message.role}>
                  <MessageFiles parts={message.parts} />
                  {message.parts.map((part, i) => {
                    if (part.type === "reasoning") {
                      return (
                        <Reasoning
                          key={i}
                          className="w-full"
                          defaultOpen={false}
                          isStreaming={streaming && part.state === "streaming"}
                        >
                          <ReasoningTrigger />
                          <ReasoningContent>{part.text}</ReasoningContent>
                        </Reasoning>
                      )
                    }
                    if (part.type === "text" && part.text) {
                      return (
                        <MessageContent
                          key={i}
                          className="group-[.is-user]:iso-block-sm group-[.is-user]:rounded-md"
                        >
                          <MessageResponse
                            isAnimating={streaming}
                            controls={{ code: { copy: true, download: { filename: "kode" } } }}
                          >
                            {part.text}
                          </MessageResponse>
                        </MessageContent>
                      )
                    }
                    return null
                  })}

                  {message.role === "assistant" && text && !streaming && (
                    <MessageActions>
                      <MessageAction
                        tooltip="Salin"
                        onClick={() => navigator.clipboard.writeText(text)}
                      >
                        <CopyIcon className="size-3.5" />
                      </MessageAction>
                      {isLast && (
                        <MessageAction
                          tooltip="Buat ulang jawaban"
                          onClick={() => void regenerate()}
                        >
                          <RefreshCcwIcon className="size-3.5" />
                        </MessageAction>
                      )}
                    </MessageActions>
                  )}
                </Message>
              )
            })
          )}

          {status === "submitted" && (
            <Shimmer className="text-sm">Menyiapkan jawaban...</Shimmer>
          )}

          {error && (
            <div
              role="alert"
              className="iso-block-sm flex flex-wrap items-start gap-3 rounded-md bg-destructive/10 p-3 text-sm"
            >
              <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">Jawaban gagal dimuat</p>
                <p className="break-words text-muted-foreground">
                  {error.message || "Periksa koneksi atau API key, lalu coba lagi."}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="iso-press rounded-md"
                onClick={() => void regenerate()}
              >
                Coba lagi
              </Button>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton className="iso-block-sm" />
      </Conversation>

      <div className="border-t-[1.5px] border-(--iso-edge) px-4 pt-3 pb-5 sm:px-6">
        <div className="mx-auto w-full max-w-2xl space-y-3">
          {messages.length === 0 && (
            <Suggestions className="gap-3 pr-1 pb-1">
              {SUGGESTIONS.map((suggestion) => (
                <Suggestion
                  key={suggestion}
                  suggestion={suggestion}
                  onClick={send}
                  className="iso-block-sm iso-press rounded-md"
                />
              ))}
            </Suggestions>
          )}

          <PromptInput
            onSubmit={(message) => send(message.text, message.files)}
            onError={(err) => setUploadError(UPLOAD_ERRORS[err.code])}
            accept={ACCEPT}
            multiple
            maxFiles={MAX_FILES}
            maxFileSize={MAX_FILE_SIZE}
            className="[&>div]:iso-block-sm [&>div]:rounded-md [&>div]:bg-background"
          >
            <PendingAttachments />
            <PromptInputBody>
              <PromptInputTextarea placeholder="Tulis pesan..." />
            </PromptInputBody>
            <PromptInputFooter>
              <AttachButton />
              <span className="mr-auto px-1 text-xs text-muted-foreground max-sm:hidden">
                Enter untuk kirim, Shift + Enter untuk baris baru
              </span>
              <PromptInputSubmit
                status={status}
                onStop={() => void stop()}
                className="iso-block-sm iso-press rounded-md bg-(--iso-accent) text-(--iso-accent-fg) hover:bg-(--iso-accent)"
              />
            </PromptInputFooter>
          </PromptInput>
          {uploadError && (
            <p role="alert" className="text-xs text-destructive">
              {uploadError}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

function AttachButton() {
  const { openFileDialog } = usePromptInputAttachments()
  return (
    <PromptInputButton
      tooltip="Lampirkan gambar atau file kode"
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
            <Attachment key={i} data={{ ...file, id: String(i) }} className="iso-block-sm rounded-md">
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
