import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const artDir = path.join(root, "Art")
const outDir = path.join(root, "public", "media")
const manifestPath = path.join(root, "src", "catalog.json")

fs.mkdirSync(outDir, { recursive: true })

function isIdToken(token) {
  if (!/^[A-Za-z0-9_]+$/.test(token)) return false
  const hasDigit = /\d/.test(token)
  const mixed = /[a-z]/.test(token) && /[A-Z]/.test(token)
  if (token.length >= 8 && (hasDigit || mixed)) return true
  return token.length >= 4 && hasDigit && mixed
}

function titleFrom(filename) {
  let base = filename.replace(/\.[^.]+$/i, "")
  base = base.replace(/\s*\(\d+\)$/, "")
  base = base.replace(/-unsplash$/i, "")
  base = base.replace(/(?:-\d{5,})+$/, "")
  base = base.replace(/^pexels-/i, "")

  const parts = base.split("-").filter((part) => /[a-z0-9]/i.test(part))
  let changed = true
  while (changed && parts.length) {
    changed = false
    const last = parts[parts.length - 1]
    const prev = parts[parts.length - 2]
    if (prev && !/^[a-z]+$/.test(prev)) {
      const joined = `${prev}-${last}`
      if (joined.length >= 10 && joined.length <= 13 && /\d/.test(joined) && /[A-Za-z]/.test(joined)) {
        parts.pop()
        parts.pop()
        changed = true
        continue
      }
    }
    if (isIdToken(last)) {
      parts.pop()
      changed = true
    }
  }

  return parts
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b[a-z]/g, (char) => char.toUpperCase())
}

const files = fs
  .readdirSync(artDir)
  .filter((file) => /\.jpe?g$/i.test(file) && !file.startsWith("."))

const items = []

for (const file of files) {
  const src = path.join(artDir, file)
  const dest = path.join(outDir, file)
  const fresh = fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs

  if (!fresh) {
    if (fs.existsSync(dest)) fs.unlinkSync(dest)
    execFileSync("sips", [
      "-s",
      "format",
      "jpeg",
      "-s",
      "formatOptions",
      "72",
      "-Z",
      "1600",
      src,
      "--out",
      dest,
    ])
    process.stdout.write(`thumb ${file}\n`)
  }

  const info = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", src], {
    encoding: "utf8",
  })
  const width = Number(info.match(/pixelWidth:\s+(\d+)/)?.[1])
  const height = Number(info.match(/pixelHeight:\s+(\d+)/)?.[1])
  const version = Math.round(fs.statSync(src).mtimeMs)

  items.push({
    id: file,
    src: `media/${encodeURIComponent(file)}?v=${version}`,
    title: titleFrom(file),
    width,
    height,
  })
}

items.sort((a, b) => a.title.localeCompare(b.title))
fs.writeFileSync(manifestPath, JSON.stringify(items, null, 2))
process.stdout.write(`manifest ${items.length} pieces\n`)
for (const item of items) process.stdout.write(`  ${item.title}\n`)
