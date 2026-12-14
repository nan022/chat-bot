import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

// Monthly token budget from AI_TOKEN_BUDGET ("1M", "500K", "250000"; empty = unlimited).
// Usage is kept in a small JSON file so it survives restarts on a normal Node server.
// ponytail: file storage; on serverless (e.g. Vercel) the disk is not shared/persistent, swap for Redis/KV there.

const FILE = path.join(process.cwd(), ".data", "token-usage.json")

type Usage = { period: string; used: number }

export function parseBudget(value: string | undefined): number | null {
  const m = value?.trim().match(/^(\d+(?:[.,]\d+)?)\s*([kmb])?$/i)
  if (!m) return null
  const unit = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] ?? "").toLowerCase() as "k" | "m" | "b"] ?? 1
  return Math.round(Number(m[1].replace(",", ".")) * unit)
}

/** "2026-12": the budget resets when the month changes. */
export function currentPeriod(now = new Date()) {
  return now.toISOString().slice(0, 7)
}

async function read(): Promise<Usage> {
  try {
    const data = JSON.parse(await readFile(FILE, "utf8")) as Usage
    return data.period === currentPeriod() ? data : { period: currentPeriod(), used: 0 }
  } catch {
    return { period: currentPeriod(), used: 0 }
  }
}

export async function getUsage() {
  return read()
}

// Writes are chained so concurrent replies don't overwrite each other's count.
let queue: Promise<unknown> = Promise.resolve()

export function addUsage(tokens: number) {
  queue = queue.then(async () => {
    const usage = await read()
    usage.used += tokens
    await mkdir(path.dirname(FILE), { recursive: true })
    await writeFile(FILE, JSON.stringify(usage))
  }).catch((err) => console.error("token-budget: failed to record usage", err))
  return queue
}
