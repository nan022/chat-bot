/** Isometric cube: the app's identity mark. Lit from above: top face is a tint of the accent, left face the accent itself, right face a shade. */
export function IsoCube({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <g strokeWidth={2} strokeLinejoin="round" style={{ stroke: "var(--iso-edge)" }}>
        <path d="M32 5 57 19.5 32 34 7 19.5Z" style={{ fill: "color-mix(in oklch, var(--iso-accent) 70%, white)" }} />
        <path
          d="M7 19.5 32 34v25L7 44.5Z"
          style={{ fill: "var(--iso-accent)" }}
        />
        <path
          d="M57 19.5 32 34v25l25-14.5Z"
          style={{ fill: "color-mix(in oklch, var(--iso-accent) 70%, black)" }}
        />
      </g>
    </svg>
  )
}
