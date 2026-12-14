import { ChatBot } from "@/components/ChatBot"

export default function Home() {
  return (
    <div className="iso-grid flex h-[calc(100dvh-3.5rem)] justify-center p-3 pr-4 pb-4 sm:p-6 sm:pr-7 sm:pb-7">
      <ChatBot />
    </div>
  )
}
