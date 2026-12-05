/**
 * Single source of truth for the student wellbeing vocabulary.
 *
 * Previously this list was duplicated four times (the mood picker, the
 * `VALID_MOODS` guard, the teacher dashboard's score map, and its emoji map),
 * so adding a mood meant editing five places. `scoreForMood` keeps an unknown
 * value from a stale row from throwing.
 */
export const MOODS = [
  { label: "Great", emoji: "😊", score: 5 },
  { label: "Good", emoji: "🙂", score: 4 },
  { label: "Okay", emoji: "😐", score: 3 },
  { label: "Low", emoji: "😔", score: 2 },
  { label: "Angry", emoji: "😡", score: 1 },
] as const;

export type MoodLabel = (typeof MOODS)[number]["label"];
export type Mood = (typeof MOODS)[number];

/** Fallback used when a `mood_logs` row holds a label no longer in MOODS. */
export const DEFAULT_MOOD_SCORE = 3;

const BY_LABEL = new Map<string, Mood>(MOODS.map((m) => [m.label, m]));

export const moodFromLabel = (label: string): Mood | undefined => BY_LABEL.get(label);

export const scoreForMood = (label: string): number => BY_LABEL.get(label)?.score ?? DEFAULT_MOOD_SCORE;

export const emojiForMood = (label: string): string => BY_LABEL.get(label)?.emoji ?? "😐";
