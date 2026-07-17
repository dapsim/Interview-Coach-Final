export interface TranscriptEntry {
  id: string;
  speaker: "interviewer" | "candidate";
  text: string;
  timestamp: number; // in seconds from start
}

/**
 * Formats a given array of transcript entries as a readable plain text transcript.
 * Format: [MM:SS] Speaker: text
 */
export function formatTranscript(entries: TranscriptEntry[]): string {
  return entries
    .map((entry) => {
      const minutes = Math.floor(entry.timestamp / 60);
      const seconds = entry.timestamp % 60;
      const formattedTimestamp = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
      const speakerLabel = entry.speaker === "interviewer" ? "Interviewer" : "Candidate";
      return `[${formattedTimestamp}] ${speakerLabel}: ${entry.text}`;
    })
    .join("\n");
}

/**
 * Generates a unique ID for transcript entries.
 */
export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}
