const AVATARS = ["🦊", "🐼", "🦁", "🐸", "🦄", "🐙", "🐯", "🐵", "🦉", "🐨", "🐳", "🦋", "🐝", "🐢", "🦕", "🐲", "🦝", "🐧", "🦩", "🐿️"]
const BG = ["bg-amber-500/15 text-amber-700 dark:text-amber-300", "bg-sky-500/15 text-sky-700 dark:text-sky-300", "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", "bg-violet-500/15 text-violet-700 dark:text-violet-300", "bg-rose-500/15 text-rose-700 dark:text-rose-300", "bg-lime-500/15 text-lime-700 dark:text-lime-300"]

function hash(str: string) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}

export function funAvatar(seed: string) {
  const h = hash(seed || "guest")
  return { emoji: AVATARS[h % AVATARS.length], bg: BG[h % BG.length] }
}
