import type { Tasting } from "@/lib/cellar"
import { glassColor } from "@/lib/taste-guide"

const MAX_WORDS = 10

/** The glass from above, with the smells you found written around the rim. */
export function Portrait({ tasting, className = "" }: { tasting: Pick<Tasting, "style" | "depth" | "aromas">; className?: string }) {
  const color = glassColor(tasting)
  const words = tasting.aromas.slice(0, MAX_WORDS)
  // One or two words look lost at the top, so they sit at the sides.
  const start = words.length <= 2 ? 0 : -90

  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label={words.length ? `A glass that smells of ${words.join(", ")}` : "A glass of wine, seen from above"}>
      <circle cx="200" cy="150" r="84" fill="white" stroke={color} strokeOpacity="0.45" strokeWidth="3" />
      <circle cx="200" cy="150" r="70" fill={color} className="transition-[fill] duration-500" />
      <path d="M152 134a52 52 0 0 1 32-32" fill="none" stroke="white" strokeOpacity="0.5" strokeWidth="7" strokeLinecap="round" />
      {words.map((word, i) => {
        const angle = ((start + (360 / words.length) * i) * Math.PI) / 180
        const [x, y] = [200 + 104 * Math.cos(angle), 150 + 112 * Math.sin(angle)]
        const side = Math.cos(angle)
        return (
          <text key={word} x={x} y={y} dy="0.35em" textAnchor={Math.abs(side) < 0.2 ? "middle" : side > 0 ? "start" : "end"} className="fill-ink font-display text-[15px]">
            {word}
          </text>
        )
      })}
    </svg>
  )
}
