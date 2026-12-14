import pagi from '../data/pagi.json';
import petang from '../data/petang.json';
import type { Dzikir, Session } from './types';

export const readings: Record<Session, Dzikir[]> = { pagi, petang };

export const sessionLabel: Record<Session, string> = {
  pagi: 'Dzikir Pagi',
  petang: 'Dzikir Petang',
};
