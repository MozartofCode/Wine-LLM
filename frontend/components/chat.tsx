"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChatMessage } from "@/components/chat-message"
import { Send, AlertCircle } from "lucide-react"
import type { Wine, ChatApiResponse } from "@/lib/types"
import { track, type AnalyticsEvents } from "@/lib/analytics"
import { API_URL } from "@/lib/api"
import { tastePrompt, tasteProfile } from "@/lib/taste-profile"
import { useProgress } from "@/lib/use-progress"

const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant" as const,
  content:
    "Tell me what you like, what you're eating or what you want to spend, and I'll suggest bottles from 111,567 reviews. You can also ask what a wine term means.",
}

const SUGGESTIONS = [
  "A bold red under $20",
  "What pairs well with grilled salmon?",
  "A safe bottle to bring to dinner, under $15",
  "Something bubbly for a celebration",
  "What is tannin?",
]

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 py-1">
      <span className="h-2 w-2 rounded-full bg-rose-300 animate-bounce [animation-delay:-0.3s]" />
      <span className="h-2 w-2 rounded-full bg-rose-300 animate-bounce [animation-delay:-0.15s]" />
      <span className="h-2 w-2 rounded-full bg-rose-300 animate-bounce" />
    </div>
  )
}

export function Chat() {
  const [messages, setMessages] = useState<
    {
      id: string
      role: "user" | "assistant"
      content: string
      wines?: Wine[]
    }[]
  >([WELCOME_MESSAGE])

  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const searchParams = useSearchParams()
  const progress = useProgress()

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [isMounted, setIsMounted] = useState(false)
  const hasAutoSentRef = useRef(false)

  useEffect(() => {
    setIsMounted(true)
    const prompt = searchParams.get("prompt")
    if (prompt) {
      if (!hasAutoSentRef.current) {
        hasAutoSentRef.current = true
        // Drop the prompt from the address so a refresh doesn't ask (and pay) again.
        window.history.replaceState(null, "", "/chat")
        sendMessage(prompt, "link")
      }
    } else {
      inputRef.current?.focus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" })
    }
  }, [messages, isLoading])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value)
  }

  const sendMessage = async (content: string, from: AnalyticsEvents["chat_message_sent"]["from"]) => {
    if (!content.trim() || isLoading) return
    track("chat_message_sent", { from })

    const lastWines = messages.filter((m) => m.wines?.length).at(-1)?.wines ?? []
    const userMessage = {
      id: Date.now().toString(),
      role: "user" as const,
      content,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // The welcome text is ours, not part of the conversation.
          messages: [...messages, userMessage].filter((m) => m.id !== "welcome").map(({ role, content }) => ({ role, content })),
          shown_ids: lastWines.map((w) => w.id),
        }),
      })

      const data: ChatApiResponse & { error?: string } = await response.json().catch(() => ({ text: "" }))
      if (!response.ok || !data.text) {
        throw new Error(data.error || "The wine guide couldn't answer that. Try again in a minute.")
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "assistant",
          content: data.text,
          wines: data.wines,
        },
      ])
    } catch (err) {
      // fetch() throws a TypeError when the server can't be reached at all.
      setError(err instanceof Error && !(err instanceof TypeError) ? err.message : "Can't reach the wine guide. Check your connection and try again.")
      setMessages((prev) => prev.filter((m) => m.id !== userMessage.id))
      setInput(content)
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input, "typed")
  }

  const refine = (instruction: string) => sendMessage(instruction, "refine")

  if (!isMounted) {
    return null
  }

  const showSuggestions = messages.length === 1
  const taste = showSuggestions && progress ? tasteProfile(progress.tastings) : null
  const suggestions = [...(taste ? [{ label: "Something that fits my taste", ask: tastePrompt(taste) }] : []), ...SUGGESTIONS.map((s) => ({ label: s, ask: s }))]
  const latestWineMessageId = messages.filter((m) => m.role === "assistant" && m.wines?.length).at(-1)?.id

  return (
    <div className="flex h-full flex-col bg-white pb-14 md:pb-0">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
          {messages.map((message, i) => (
            <ChatMessage
              key={message.id}
              message={message}
              question={messages[i - 1]?.content}
              onRefine={refine}
              showRefineChips={message.id === latestWineMessageId}
              isLoading={isLoading}
            />
          ))}

          {showSuggestions && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => sendMessage(s.ask, "suggestion")}
                  className="px-3 py-1.5 rounded-full text-sm border border-rose-200 text-rose-700 bg-white hover:bg-rose-50 hover:border-rose-300 transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {isLoading && <TypingIndicator />}

          {error && (
            <div className="flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="border-t border-rose-100 px-4 py-3">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl items-center gap-2 rounded-full border border-rose-200 bg-white shadow-sm p-1.5 focus-within:ring-2 focus-within:ring-rose-300"
        >
          <Input
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            placeholder="Ask about a bottle, a dish or a wine word"
            className="flex-1 border-none shadow-none rounded-full focus-visible:ring-0 focus-visible:ring-offset-0"
            maxLength={600}
            aria-label="Your question"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="icon"
            disabled={isLoading || !input.trim()}
            className="rounded-full bg-rose-700 hover:bg-rose-800 shrink-0"
          >
            <Send className="h-4 w-4" />
            <span className="sr-only">Send</span>
          </Button>
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-xs text-ink/70">
          Answers are written by AI and can be wrong. Please don&apos;t type personal details.{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
            Privacy
          </Link>
        </p>
      </div>
    </div>
  )
}
