export type Session = 'pagi' | 'petang';

export interface Dzikir {
  id: number;
  /** Heading shown at the top of the page, e.g. "Surat Al-Ikhlas". */
  title: string;
  /** Number of repetitions the counter targets. */
  repeat: number;
  /** Human-readable instruction, e.g. "Dibaca 3×". */
  repeatLabel: string;
  arabic: string;
  /** Recitation clips in public/audio/ (without .mp3), played in order. Absent when no recording matches the text. */
  audio?: string[];
  /**
   * Where each phrase starts in the audio, as [clip index, seconds]. The phrases are the
   * `arabic` parts split on "٠" and the `latin` clauses split after , . ; ! ? — one entry each.
   */
  sync?: number[][];
  latin: string;
  translation: string;
  /** `translation` cut into one part per `sync` phrase (joined with spaces it is `translation`). */
  translationParts?: string[];
  /** Short citation, e.g. "HR. Muslim no. 2723" or "QS. An-Nahl: 98". */
  source: string;
  /** Text of the hadith (or verse) the reading is taken from, one paragraph per entry. */
  hadith: string[];
  note?: string;
  benefit?: string;
}
