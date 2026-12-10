import type { RoomId } from "./rooms"

const PLAN: Record<string, RoomId[]> = {
  "close-up-blue-water-rings-darker-spots.jpg": ["lobby"],
  "iuliu-illes-0tFQa4Ff3Sk-unsplash.jpg": ["lobby"],
  "stream-flowing-through-rocks.jpg": ["lobby"],
  "wavy-waters-pool-with-darker-blue-spots-flat-lay.jpg": ["lobby"],
  "daniel-mirlea-vwRElpS3RZk-unsplash.jpg": ["hallways"],
  "eugene-golovesov-vTJQzJRmSLQ-unsplash.jpg": ["hallways"],
  "joshua-earle-TIIbyME1Dl4-unsplash.jpg": ["hallways"],
  "samuele-giglio-gbaJ62BfECE-unsplash.jpg": ["hallways"],
  "shadows-blue-surface (1).jpg": ["hallways"],
  "abstract-water-edit.jpg": ["exam-1"],
  "roberta-sant-anna-cOLR2ApAqJg-unsplash.jpg": ["exam-2"],
  "soft-blue-shadow-leaf-reflection-02.jpg": ["exam-3"],
  "annie-spratt-NJILX5gji9E-unsplash.jpg": ["exam-4"],
  "blue-splashing-cosmetic-moisturizer-micellar-water-toner-emulsion-background.jpg": ["surgery"],
  "ivy-tang-YJ1VxvkWeJU-unsplash.jpg": ["surgery"],
  "tomi-saputra-Ai04joG_ox8-unsplash.jpg": ["testing"],
  "drazen-nesic-FdVtk1U8fuI-unsplash.jpg": ["nuclear"],
  "reesmada-bQkxWCRECcM-unsplash.jpg": ["nuclear"],
  "nick-design-VSg6eiwbGsI-unsplash.jpg": ["laboratory"],
  "smooth-blue-water-ripple-surface-06.jpg": ["laboratory"],
  "aider-barrios-xZ3T9HnmoE0-unsplash.jpg": ["bathrooms"],
  "soft-blue-sunlit-leaf-shadow-02.jpg": ["bathrooms"],
  "andrew-petrischev-750SfJxA30A-unsplash.jpg": ["meeting"],
  "andrew-petrischev-FoscDxpEUSg-unsplash.jpg": ["meeting"],
  "ciocan-ciprian-M7G2Y85-dgw-unsplash.jpg": ["meeting"],
  "simon-Jp5Lv17Mq4M-unsplash.jpg": ["meeting"],
  "pexels-james-collington-2147687246-30907310.jpg": ["reception"],
  "gu-dongzhou-bbfTns2lxn8-unsplash.jpg": ["employee"],
}

export function defaultAssignments(): Record<string, RoomId[]> {
  return structuredClone(PLAN)
}
