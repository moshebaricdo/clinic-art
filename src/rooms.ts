export const ROOMS = [
  { id: "lobby", label: "Lobby" },
  { id: "hallways", label: "Hallways" },
  { id: "exam-1", label: "Exam 1" },
  { id: "exam-2", label: "Exam 2" },
  { id: "exam-3", label: "Exam 3" },
  { id: "exam-4", label: "Exam 4" },
  { id: "surgery", label: "Surgery" },
  { id: "testing", label: "Testing" },
  { id: "nuclear", label: "Nuclear testing" },
  { id: "laboratory", label: "Laboratory" },
  { id: "bathrooms", label: "Bathrooms" },
  { id: "meeting", label: "Meeting" },
  { id: "reception", label: "Reception" },
  { id: "employee", label: "Employee" },
] as const

export type RoomId = (typeof ROOMS)[number]["id"]

export function roomLabel(id: string) {
  return ROOMS.find((room) => room.id === id)?.label ?? id
}
