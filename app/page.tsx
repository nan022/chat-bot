import { ChatBot } from "@/components/ChatBot"

export default function Home() {
  return (
    <div className="flex h-[calc(100dvh-3.5rem)] justify-center p-3 sm:p-6">
      <ChatBot />
    </div>
  )
}
