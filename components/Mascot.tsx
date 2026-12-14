export const MASCOT_NAME = "Kubo"

export const MOODS = [
  "idle",
  "listening",
  "thinking",
  "happy",
  "sad",
  "confused",
  "caring",
  "excited",
] as const

export type Mood = (typeof MOODS)[number]

/** Indonesian labels, also the tags the model writes as `[mood:<label>]`. */
export const MOOD_LABELS: Record<Mood, string> = {
  idle: "menunggu",
  listening: "menyimak",
  thinking: "berpikir",
  happy: "senang",
  sad: "sedih",
  confused: "bingung",
  caring: "peduli",
  excited: "semangat",
}

const ink = { stroke: "var(--mascot-ink)" }
const line = { fill: "none", strokeWidth: 3, strokeLinecap: "round" as const, style: ink }

/**
 * Kubo: a soft, rounded companion with a sprout (growing / healing). Gender-neutral on purpose.
 * Each mood has its own face and motion (keyframes in globals.css, disabled for prefers-reduced-motion).
 */
export function Mascot({ mood = "idle", className }: { mood?: Mood; className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden="true"
      className={`kubo kubo--${mood} overflow-visible ${className ?? ""}`}
    >
      <ellipse className="kubo-shadow" cx="48" cy="88" rx="28" ry="4" style={{ fill: "var(--mascot-ink)" }} opacity={0.15} />

      <g className="kubo-body">
        {/* sprout */}
        <g className="kubo-sprout">
          <path d="M48 24c0-7 1-12 1-12" {...line} style={{ stroke: "var(--mascot-stem)" }} />
          <path d="M49 14c-8-6-16-3-17 1 6 4 13 3 17-1Z" style={{ fill: "var(--mascot-leaf)" }} />
          <path d="M49 13c6-7 15-6 17-2-5 5-13 5-17 2Z" style={{ fill: "var(--mascot-leaf)" }} />
        </g>

        {/* body */}
        <rect x="15" y="22" width="66" height="62" rx="26" strokeWidth={2.5} style={{ fill: "var(--mascot-body)", ...ink }} />
        <path d="M27 34c4-5 10-7 17-7" fill="none" strokeWidth={3} strokeLinecap="round" stroke="white" opacity={0.7} />

        {/* cheeks: stronger when caring */}
        <g style={{ fill: "var(--mascot-blush)" }} opacity={mood === "caring" || mood === "happy" ? 1 : 0.75}>
          <ellipse cx="29" cy="60" rx="6" ry="3.5" />
          <ellipse cx="67" cy="60" rx="6" ry="3.5" />
        </g>

        <Face mood={mood} />
      </g>

      <Extras mood={mood} />
    </svg>
  )
}

function OpenEyes({ dx = 0, dy = 0, r = 1 }: { dx?: number; dy?: number; r?: number }) {
  return (
    <g className="kubo-eyes" style={{ fill: "var(--mascot-ink)" }}>
      <ellipse cx={38 + dx} cy={50 + dy} rx={4.5 * r} ry={5.5 * r} />
      <ellipse cx={58 + dx} cy={50 + dy} rx={4.5 * r} ry={5.5 * r} />
      <circle cx={39.5 + dx} cy={48 + dy} r="1.6" fill="white" />
      <circle cx={59.5 + dx} cy={48 + dy} r="1.6" fill="white" />
    </g>
  )
}

function Face({ mood }: { mood: Mood }) {
  switch (mood) {
    case "listening":
      return (
        <>
          <OpenEyes dy={1} />
          <path d="M44 62q4 3 8 0" {...line} />
        </>
      )
    case "thinking":
      return (
        <>
          <OpenEyes dx={-2} dy={-3} r={0.9} />
          <ellipse cx="50" cy="63" rx="3" ry="2.5" strokeWidth={2.5} style={ink} fill="none" />
        </>
      )
    case "happy":
      return (
        <>
          <g {...line}>
            <path d="M33 52q5-6 10 0" />
            <path d="M53 52q5-6 10 0" />
          </g>
          <path d="M40 60q8 9 16 0" {...line} />
        </>
      )
    case "sad":
      return (
        <>
          <g {...line} strokeWidth={2.5}>
            <path d="M31 45l9-4" />
            <path d="M65 45l-9-4" />
          </g>
          <OpenEyes dy={3} r={0.85} />
          <path d="M42 66q6-5 12 0" {...line} />
        </>
      )
    case "confused":
      return (
        <>
          <g style={{ fill: "var(--mascot-ink)" }}>
            <ellipse cx="38" cy="50" rx="3.5" ry="4" />
            <ellipse cx="58" cy="49" rx="5.5" ry="6.5" />
            <circle cx="59.5" cy="47" r="1.8" fill="white" />
          </g>
          <path d="M33 42l9-2" {...line} strokeWidth={2.5} />
          <path d="M40 63q3-3 5 0t5 0 5 0" {...line} />
        </>
      )
    case "caring":
      return (
        <>
          <g {...line}>
            <path d="M33 51q5 4 10 0" />
            <path d="M53 51q5 4 10 0" />
          </g>
          <path d="M42 61q6 5 12 0" {...line} />
        </>
      )
    case "excited":
      return (
        <>
          <OpenEyes r={1.15} />
          <g fill="white">
            <circle cx="36" cy="52" r="1" />
            <circle cx="56" cy="52" r="1" />
          </g>
          <path d="M40 59h16q-1 9-8 9t-8-9Z" strokeWidth={2.5} strokeLinejoin="round" style={{ fill: "var(--mascot-ink)", ...ink }} />
        </>
      )
    default:
      return (
        <>
          <OpenEyes />
          <path d="M43 61q5 5 10 0" {...line} />
        </>
      )
  }
}

/** Props floating around Kubo that make the mood readable at a glance. */
function Extras({ mood }: { mood: Mood }) {
  if (mood === "thinking") {
    return (
      <g className="kubo-dots" style={{ fill: "var(--mascot-mark)" }}>
        <circle cx="70" cy="10" r="3" />
        <circle cx="79" cy="10" r="3" />
        <circle cx="88" cy="10" r="3" />
      </g>
    )
  }
  if (mood === "sad") {
    return <path className="kubo-tear" d="M33 58q-3 5 0 7t0-7Z" fill="#8cc8e8" stroke="#5a9fc4" strokeWidth={1} />
  }
  if (mood === "confused") {
    return (
      <text className="kubo-question" x="76" y="20" fontSize="20" fontWeight="800" style={{ fill: "var(--mascot-mark)" }}>
        ?
      </text>
    )
  }
  if (mood === "caring") {
    return (
      <path
        className="kubo-heart"
        d="M78 22c-3-4-9-2-8 3 1 4 8 8 8 8s7-4 8-8c1-5-5-7-8-3Z"
        style={{ fill: "var(--mascot-blush)", stroke: "var(--mascot-mark)" }}
        strokeWidth={1.5}
      />
    )
  }
  if (mood === "excited") {
    return (
      <g className="kubo-sparkles" style={{ fill: "var(--mascot-leaf)" }}>
        <path d="M10 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
        <path d="M84 30l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5Z" />
      </g>
    )
  }
  return null
}

const LABEL_TO_MOOD = Object.fromEntries(
  Object.entries(MOOD_LABELS).map(([mood, label]) => [label, mood])
) as Record<string, Mood>

/**
 * The model starts each reply with `[mood:<label>]`. Split it off so it never shows in the UI or copied text.
 * While the tag is still streaming in (e.g. "[mood:se"), the body is empty so nothing flickers.
 */
export function splitMood(text: string): { mood?: Mood; body: string } {
  const tag = text.match(/^\s*\[mood:\s*([a-z]+)\s*\]\s*/i)
  if (tag) return { mood: LABEL_TO_MOOD[tag[1].toLowerCase()], body: text.slice(tag[0].length) }
  if (/^\s*\[[^\]]{0,24}$/.test(text)) return { body: "" }
  return { body: text }
}
