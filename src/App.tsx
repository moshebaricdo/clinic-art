import { useEffect, useMemo, useRef, useState } from "react"
import catalog from "./catalog.json"
import { defaultAssignments } from "./plan"
import { ROOMS, roomLabel, type RoomId } from "./rooms"

type Piece = {
  id: string
  src: string
  title: string
  width: number
  height: number
}

type Filter = "all" | RoomId
type View = "image" | "framed"
type Assignments = Record<string, RoomId[]>

const ASSIGN_KEY = "clinic-art.assignments"
const VIEW_KEY = "clinic-art.view"
const pieces = [...(catalog as Piece[])].sort((a, b) => a.title.localeCompare(b.title))
const PIECE_IDS = new Set(pieces.map((piece) => piece.id))

function mediaSrc(src: string) {
  return `${import.meta.env.BASE_URL}${src.replace(/^\//, "")}`
}

const REPLACEMENTS: [string, string][] = [
  ["drazen-nesic-CMx44R4UZR8-unsplash.jpg", "drazen-nesic-FdVtk1U8fuI-unsplash.jpg"],
  ["pexels-james-collington-2147687246-30907310.jpg", "wesley-tingey-9-OCsKoyQlk-unsplash.jpg"],
  ["smooth-blue-water-ripple-surface-06.jpg", "masantocreative-s0Qd0PlXkZU-unsplash.jpg"],
  ["tomi-saputra-Ai04joG_ox8-unsplash.jpg", "trent-haaland-wBCGx4lb5zs-unsplash.jpg"],
  ["gu-dongzhou-bbfTns2lxn8-unsplash.jpg", "ivan-bandura-m7IGjPQGgRo-unsplash (1).jpg"],
]

function applyReplacements(assignments: Assignments): Assignments {
  let next = assignments
  for (const [from, to] of REPLACEMENTS) {
    if (!next[from] || next[to]) continue
    next = { ...next, [to]: next[from] }
    delete next[from]
  }
  return next
}

function readAssignments(): Assignments {
  try {
    const stored = localStorage.getItem(ASSIGN_KEY)
    if (stored == null) return defaultAssignments()
    const raw = JSON.parse(stored) as unknown
    if (!raw || typeof raw !== "object") return {}
    const next: Assignments = {}
    for (const [pieceId, rooms] of Object.entries(raw)) {
      if (!PIECE_IDS.has(pieceId) || !Array.isArray(rooms)) continue
      const clean = ROOMS.map((room) => room.id).filter((id) => rooms.includes(id))
      if (clean.length) next[pieceId] = clean
    }
    return applyReplacements(next)
  } catch {
    return {}
  }
}

function readView(): View {
  if (localStorage.getItem("clinic-art.view-epoch") !== "framed") {
    localStorage.setItem("clinic-art.view-epoch", "framed")
    localStorage.setItem(VIEW_KEY, "framed")
    return "framed"
  }
  return localStorage.getItem(VIEW_KEY) === "image" ? "image" : "framed"
}

function columnCount(width: number, framed: boolean, itemCount: number) {
  const target = framed ? 400 : 300
  const gap = framed ? 16 : 12
  const fit = Math.max(1, Math.floor((width - 40 + gap) / (target + gap)))
  const cap = framed ? 3 : 5
  let count = Math.min(fit, cap, Math.max(1, itemCount))
  if (width >= 520 && itemCount >= 2 && count < 2) count = 2
  return count
}

function packColumns(items: Piece[], count: number, framed: boolean) {
  const columns: Piece[][] = Array.from({ length: count }, () => [])
  const heights = Array(count).fill(0)
  for (const piece of items) {
    let slot = 0
    for (let index = 1; index < count; index += 1) {
      if (heights[index] < heights[slot]) slot = index
    }
    columns[slot].push(piece)
    const ratio = piece.height / piece.width
    heights[slot] += framed ? ratio * 0.64 + 0.42 : ratio
  }
  return columns
}

function shapeLabel(piece: Piece) {
  const ratio = piece.width / piece.height
  const shape = ratio > 1.2 ? "Landscape" : ratio < 0.85 ? "Portrait" : "Square"
  return `${shape} · ${piece.width.toLocaleString()} × ${piece.height.toLocaleString()}`
}

function planText(assignments: Assignments) {
  const lines: string[] = []
  for (const room of ROOMS) {
    const titles = pieces
      .filter((piece) => assignments[piece.id]?.includes(room.id))
      .map((piece) => piece.title)
    if (lines.length) lines.push("")
    lines.push(room.label)
    lines.push(titles.length ? titles.map((title) => `• ${title}`).join("\n") : "• None")
  }
  return lines.join("\n")
}

function placedLine(ids: string[]) {
  const labels = ids.map(roomLabel)
  if (labels.length === 0) return "Not in a room yet"
  if (labels.length === 1) return `In ${labels[0]}`
  if (labels.length === 2) return `In ${labels[0]} and ${labels[1]}`
  return `In ${labels.slice(0, -1).join(", ")}, and ${labels.at(-1)}`
}

export default function App() {
  const [filter, setFilter] = useState<Filter>("all")
  const [view, setView] = useState<View>(readView)
  const [assignments, setAssignments] = useState<Assignments>(readAssignments)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [viewport, setViewport] = useState(() => window.innerWidth)
  const copiedTimer = useRef<number | null>(null)

  useEffect(() => {
    const onResize = () => setViewport(window.innerWidth)
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  useEffect(() => {
    localStorage.setItem(ASSIGN_KEY, JSON.stringify(assignments))
  }, [assignments])

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, view)
  }, [view])

  useEffect(() => {
    return () => {
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current)
    }
  }, [])

  const open = activeId !== null
  useEffect(() => {
    if (!open) return
    const y = window.scrollY
    document.body.style.position = "fixed"
    document.body.style.top = `-${y}px`
    document.body.style.left = "0"
    document.body.style.right = "0"
    return () => {
      document.body.style.position = ""
      document.body.style.top = ""
      document.body.style.left = ""
      document.body.style.right = ""
      window.scrollTo(0, y)
    }
  }, [open])

  const placed = useMemo(
    () => pieces.filter((piece) => (assignments[piece.id] ?? []).length > 0),
    [assignments],
  )

  const counts = useMemo(() => {
    const next: Record<string, number> = { all: placed.length }
    for (const room of ROOMS) next[room.id] = 0
    for (const piece of placed) {
      for (const roomId of assignments[piece.id] ?? []) next[roomId] += 1
    }
    return next
  }, [assignments, placed])

  const visible = useMemo(() => {
    if (filter === "all") return placed
    return placed.filter((piece) => (assignments[piece.id] ?? []).includes(filter))
  }, [assignments, filter, placed])

  const columns = useMemo(
    () => packColumns(visible, columnCount(viewport, view === "framed", visible.length), view === "framed"),
    [visible, view, viewport],
  )

  const active = pieces.find((piece) => piece.id === activeId) ?? null
  const activeIndex = visible.findIndex((piece) => piece.id === activeId)

  function go(direction: number) {
    if (!visible.length) return
    const start = activeIndex === -1 ? 0 : activeIndex
    const next = (start + direction + visible.length) % visible.length
    setActiveId(visible[next].id)
  }

  function setRoom(pieceId: string, roomId: RoomId, on: boolean) {
    setAssignments((current) => {
      const selected = new Set(current[pieceId] ?? [])
      if (on) selected.add(roomId)
      else selected.delete(roomId)
      const next = { ...current }
      const ordered = ROOMS.map((room) => room.id).filter((id) => selected.has(id))
      if (ordered.length) next[pieceId] = ordered
      else delete next[pieceId]
      return next
    })
  }

  function clearPiece(pieceId: string) {
    setAssignments((current) => {
      if (!current[pieceId]) return current
      const next = { ...current }
      delete next[pieceId]
      return next
    })
  }

  async function copyPlan() {
    const text = planText(assignments)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement("textarea")
      area.value = text
      area.setAttribute("readonly", "")
      document.body.appendChild(area)
      area.select()
      document.execCommand("copy")
      area.remove()
    }
    setCopied(true)
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current)
    copiedTimer.current = window.setTimeout(() => setCopied(false), 1600)
  }

  const roomOptions = [
    { value: "all" as const, label: "All", count: counts.all },
    ...ROOMS.map((room) => ({ value: room.id, label: room.label, count: counts[room.id] })),
  ]

  return (
    <>
      <h1 className="theme">
        <span className="theme-name">Subtle Motion</span>
        <span>Quiet movement and simple moments, with texture as the subject.</span>
      </h1>
      <div className="top">
        <div className="bar">
          <Segmented
            label="Rooms"
            value={filter}
            onChange={setFilter}
            options={roomOptions}
            scrollable
          />
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "image", label: "Image" },
              { value: "framed", label: "Framed" },
            ]}
          />
          <span className="bar-divider" aria-hidden="true" />
          <button
            type="button"
            className="copy"
            aria-label={copied ? "Copied" : "Copy"}
            data-tip={copied ? "Copied" : "Copy"}
            onClick={copyPlan}
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <Empty
          title={filter === "all" ? "No pieces placed" : `${roomLabel(filter)} is empty`}
          body={
            filter === "all"
              ? "Pieces that aren’t in a room stay hidden."
              : "Open a piece from All and add it to this room."
          }
          action={filter === "all" ? undefined : { label: "Show all art", onClick: () => setFilter("all") }}
        />
      ) : (
        <div className={view === "framed" ? "grid framed" : "grid"}>
          {columns.map((column, index) => (
            <div className="col" key={index}>
              {column.map((piece) => {
                const rooms = assignments[piece.id] ?? []
                return (
                  <Tile
                    key={piece.id}
                    piece={piece}
                    view={view}
                    rooms={rooms}
                    onOpen={() => setActiveId(piece.id)}
                    onRemove={
                      filter === "all"
                        ? undefined
                        : () => setRoom(piece.id, filter, false)
                    }
                  />
                )
              })}
            </div>
          ))}
        </div>
      )}

      <Viewer
        piece={active}
        view={view}
        setView={setView}
        rooms={active ? assignments[active.id] ?? [] : []}
        onClose={() => setActiveId(null)}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
        onToggle={(roomId, on) => active && setRoom(active.id, roomId, on)}
        onClear={() => active && clearPiece(active.id)}
      />
    </>
  )
}

function Tile({
  piece,
  view,
  rooms,
  onOpen,
  onRemove,
}: {
  piece: Piece
  view: View
  rooms: RoomId[]
  onOpen: () => void
  onRemove?: () => void
}) {
  const placed = rooms.map(roomLabel).join(" · ")
  const label = placed ? `${piece.title}. ${placed}` : piece.title

  return (
    <article className={view === "framed" ? "tile is-framed" : "tile is-image"}>
      <Artwork piece={piece} framed={view === "framed"} />
      {view === "image" && <div className="scrim" />}
      <div className={onRemove ? "caption has-remove" : "caption"}>
        <p>{piece.title}</p>
        {placed && <p className="rooms">{placed}</p>}
      </div>
      <button type="button" className="hit" aria-label={label} onClick={onOpen} />
      {onRemove && (
        <button type="button" className="remove" onClick={onRemove}>
          Remove
        </button>
      )}
    </article>
  )
}

function Artwork({ piece, framed, stage = false }: { piece: Piece; framed: boolean; stage?: boolean }) {
  const ratio = `${piece.width} / ${piece.height}`
  if (!framed) {
    return (
      <img
        className={stage ? "stage-photo" : "photo"}
        src={mediaSrc(piece.src)}
        alt=""
        width={piece.width}
        height={piece.height}
        style={{ aspectRatio: ratio }}
        loading={stage ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
      />
    )
  }

  const image = (
    <img
      className={stage ? "stage-art" : undefined}
      src={mediaSrc(piece.src)}
      alt=""
      width={piece.width}
      height={piece.height}
      style={{ aspectRatio: ratio }}
      loading={stage ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
    />
  )

  const framedArt = (
    <div className={stage ? "frame stage-frame" : "frame"}>
      <div className="mat">{image}</div>
    </div>
  )

  if (stage) return framedArt
  return <div className="wall">{framedArt}</div>
}

function Viewer({
  piece,
  view,
  setView,
  rooms,
  onClose,
  onPrev,
  onNext,
  onToggle,
  onClear,
}: {
  piece: Piece | null
  view: View
  setView: (view: View) => void
  rooms: RoomId[]
  onClose: () => void
  onPrev: () => void
  onNext: () => void
  onToggle: (roomId: RoomId, on: boolean) => void
  onClear: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (piece && !dialog.open) dialog.showModal()
    if (!piece && dialog.open) dialog.close()
  }, [piece])

  useEffect(() => {
    if (piece && !wasOpen.current) closeRef.current?.focus()
    wasOpen.current = piece !== null
  }, [piece])

  useEffect(() => {
    if (!piece) return
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest(".room-toggle") || target?.tagName === "INPUT") return
      if (event.key === "ArrowRight") {
        event.preventDefault()
        onNext()
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        onPrev()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onNext, onPrev, piece])

  return (
    <dialog
      ref={dialogRef}
      className="viewer"
      aria-label={piece?.title ?? "Piece"}
      onClose={onClose}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {piece && (
        <div className="viewer-body">
          <div className={view === "framed" ? "preview is-framed" : "preview"}>
            <button type="button" className="nav prev" aria-label="Previous piece" onClick={onPrev}>
              <Chevron dir="left" />
            </button>
            <Artwork piece={piece} framed={view === "framed"} stage />
            <button type="button" className="nav next" aria-label="Next piece" onClick={onNext}>
              <Chevron dir="right" />
            </button>
          </div>
          <aside className="meta">
            <div className="meta-top">
              <Segmented
                label="View"
                value={view}
                onChange={setView}
                options={[
                  { value: "image", label: "Image" },
                  { value: "framed", label: "Framed" },
                ]}
              />
              <button ref={closeRef} type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
                <CloseIcon />
              </button>
            </div>
            <h2>{piece.title}</h2>
            <p className="sub">{shapeLabel(piece)}</p>
            <p className="placed">{placedLine(rooms)}</p>
            <p className="room-label">Rooms</p>
            <div className="room-list">
              {ROOMS.map((room) => {
                const on = rooms.includes(room.id)
                return (
                  <button
                    key={room.id}
                    type="button"
                    className="room-toggle"
                    aria-pressed={on}
                    onClick={() => onToggle(room.id, !on)}
                  >
                    <span>{room.label}</span>
                    <Mark on={on} />
                  </button>
                )
              })}
            </div>
            {rooms.length > 0 && (
              <button type="button" className="linkish" onClick={onClear}>
                Remove from all rooms
              </button>
            )}
          </aside>
        </div>
      )}
    </dialog>
  )
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  scrollable = false,
}: {
  label: string
  value: T
  options: { value: T; label: string; count?: number }[]
  onChange: (value: T) => void
  scrollable?: boolean
}) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const skipScroll = useRef(true)

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const update = () => {
      setEdges({
        left: el.scrollLeft > 4,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      })
    }
    update()
    el.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      el.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [options.length, scrollable])

  useEffect(() => {
    if (!scrollable) return
    if (skipScroll.current) {
      skipScroll.current = false
      return
    }
    const parent = scrollerRef.current
    const child = parent?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (!parent || !child) return
    const target = child.offsetLeft - (parent.clientWidth - child.offsetWidth) / 2
    parent.scrollTo({ left: Math.max(0, target), behavior: "smooth" })
  }, [scrollable, value])

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    event.preventDefault()
    event.stopPropagation()
    const index = options.findIndex((option) => option.value === value)
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % options.length
        : (index - 1 + options.length) % options.length
    onChange(options[next].value)
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    buttons[next]?.focus()
  }

  return (
    <div className={scrollable ? "segmented full" : "segmented"} onKeyDown={onKeyDown}>
      {scrollable && edges.left && <span className="fade left" />}
      <div
        ref={scrollerRef}
        className="scroller"
        role="radiogroup"
        aria-label={label}
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {option.count != null && option.count > 0 && <span className="count">{option.count}</span>}
          </button>
        ))}
      </div>
      {scrollable && edges.right && <span className="fade right" />}
    </div>
  )
}

function Empty({
  title,
  body,
  action,
}: {
  title: string
  body: string
  action?: { label: string; onClick: () => void }
}) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      <p className="empty-body">{body}</p>
      {action && (
        <button type="button" className="solid" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  )
}

function Mark({ on }: { on: boolean }) {
  return (
    <svg className="mark" viewBox="0 0 16 16" aria-hidden="true">
      {on ? (
        <path
          d="M3.2 8.2 6.4 11.2 12.8 4.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <circle cx="8" cy="8" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.4" />
      )}
    </svg>
  )
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d={dir === "left" ? "M10 3.2 5.2 8 10 12.8" : "M6 3.2 10.8 8 6 12.8"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="5.75" y="5.75" width="7.5" height="7.5" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10.25 5.6V3.9A1.4 1.4 0 0 0 8.85 2.5H3.9A1.4 1.4 0 0 0 2.5 3.9v4.95A1.4 1.4 0 0 0 3.9 10.25H5.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3.2 8.3 6.4 11.3 12.8 4.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.2 2.2 9.8 9.8M9.8 2.2 2.2 9.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}
