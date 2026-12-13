import { Suspense } from "react"
import { Chat } from "@/components/chat"
import { Nav } from "@/components/nav"

export const metadata = {
  title: "Ask the sommelier | Pour Decisions",
  description: "Ask for a bottle, a food pairing or the meaning of a wine word. Suggestions come from 111,567 real reviews.",
}

export default function ChatPage() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white">
      <Nav />

      <main className="min-h-0 flex-1">
        <h1 className="sr-only">Ask the sommelier</h1>
        <Suspense fallback={null}>
          <Chat />
        </Suspense>
      </main>
    </div>
  )
}
