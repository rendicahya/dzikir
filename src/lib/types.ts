export type Session = 'pagi' | 'petang';

export interface Dzikir {
  id: number;
  /** Heading shown at the top of the page, e.g. "Surat Al-Ikhlas". */
  title: string;
  /** Number of repetitions the counter targets. */
  repeat: number;
  /** Human-readable instruction, e.g. "Dibaca 3x". */
  repeatLabel: string;
  arabic: string;
  latin: string;
  translation: string;
  source: string;
  note?: string;
  benefit?: string;
}
