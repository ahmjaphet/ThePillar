import { ReactNode } from 'react';

export interface DailyVerse {
  reference: string;
  text: string;
  version: string;
  date: string;
}

export interface StrongsData {
  word: string;
  transliteration: string;
  pronunciation: string;
  strongsNumber: string;
  definition: string;
  origin: string;
  usage: string;
  crossReferences: string[];
}

export interface StrongsResult {
  id: string;
  lemma: string;
  transliteration: string;
  pronunciation: string;
  definition: string;
  usage: string; // "definition (Occurrences: N)"
  origin: string;
  crossReferences: string[];
}

export interface BibleVerse {
  number: number;
  text: string;
}

export interface BibleChapter {
  number: number;
  verses: BibleVerse[];
}

export interface BibleBook {
  number: number;
  name: string;
  chapters: BibleChapter[];
}

export interface BibleData {
  metadata: {
    name: string;
    source_format: string;
  };
  books: BibleBook[];
}

export interface RichTextWord {
  text: string;
  strongs?: string; // If present, clickable
  morph?: string;
  isPunctuation?: boolean;
  isDivineName?: boolean;
  isAdded?: boolean;
}

export interface ChapterVerse {
  v: number;
  translations: {
    [key: string]: string;
  };
  crossReferences?: string[];
  kjvRichText?: RichTextWord[];
}

export interface Passage {
  cat: string;
  ref: string;
  text: string;
  strongs: string[];
}

export interface Doctrine {
  id: string;
  name: string;
  icon: ReactNode;
  summary: string;
  progress: number;
  intro?: string;
  passages?: Passage[];
  prompts?: string[];
}

export interface HistoricalPlan {
  id: string;
  era: string;
  books: string;
  duration: string;
  color: string;
}

export interface ChapterPlan {
  book: string;
  chapters: number;
  category: string;
  progress: number;
  color: string;
}

export interface Topic {
  name: string;
  count: number;
  summary: string;
}

export interface RecentStudy {
  title: string;
  progress: number;
  category: string;
  lastSeen: string;
}

export interface QuickTool {
  label: string;
  icon: ReactNode;
  color: string;
}

export interface SearchResult {
  type: 'scripture' | 'lexicon' | 'doctrine' | 'history';
  ref?: string;
  word?: string;
  name?: string;
  era?: string;
  text?: string;
  definition?: string;
  description?: string;
  strongs?: string;
  category?: string;
}

export type TabId = 'home' | 'bible' | 'study' | 'ai' | 'search' | 'profile' | 'settings';
export type ReaderMode = 'verse' | 'paragraph';
export type StudyMode = 'doctrinal' | 'chapter' | 'chronological' | 'topical';