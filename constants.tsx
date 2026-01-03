import React from 'react';
import {
  ScrollText,
  RefreshCw,
  Zap,
  Library,
  FileText,
  GraduationCap
} from 'lucide-react';
import {
  DailyVerse,
  StrongsData,
  ChapterVerse,
  Doctrine,
  HistoricalPlan,
  ChapterPlan,
  Topic,
  RecentStudy,
  QuickTool,
  SearchResult
} from './types';

export const DAILY_VERSE: DailyVerse = {
  reference: "Psalm 119:105",
  text: "Your word is a lamp to my feet and a light to my path.",
  version: "NKJV",
  date: "Thursday, May 24"
};

// Default example data
export const STRONGS_DATA: StrongsData = {
  word: "γεννάω",
  transliteration: "gennaō",
  pronunciation: "ghen-nah'-o",
  strongsNumber: "G1080",
  definition: "To beget, to bring forth, to be born. In the NT, used of the act of God in the regeneration of the believer.",
  origin: "From a variation of G1085",
  usage: "Born (39x), Begat (28x), Beget (8x), Bear (1x).",
  crossReferences: ["John 1:13", "1 John 3:9", "1 John 5:1"]
};

// Dictionary of definitions for the mock chapter
export const STRONGS_DICTIONARY: Record<string, StrongsData> = {
  "G444": {
    word: "ἄνθρωπος",
    transliteration: "anthrōpos",
    pronunciation: "anth'-ro-pos",
    strongsNumber: "G444",
    definition: "A human being, whether male or female. Used generically to refer to mankind.",
    origin: "From G435 and G3700",
    usage: "Man (552x), Men (3x), People (2x).",
    crossReferences: ["Romans 5:12", "1 Corinthians 15:21"]
  },
  "G5330": {
    word: "Φαρισαῖος",
    transliteration: "Pharisaios",
    pronunciation: "far-is-ah'-yos",
    strongsNumber: "G5330",
    definition: "A sect that seems to have started after the Jewish exile. In addition to OT books the Pharisees recognized in oral tradition a standard of belief and life.",
    origin: "Of Hebrew origin",
    usage: "Pharisee (98x).",
    crossReferences: ["Matthew 3:7", "Acts 23:6"]
  },
  "G3530": {
    word: "Νικόδημος",
    transliteration: "Nikodēmos",
    pronunciation: "nik-od'-ay-mos",
    strongsNumber: "G3530",
    definition: "Nicodemus = 'conqueror of the people'. A member of the Sanhedrin who took the part of Jesus.",
    origin: "From G3534 and G1218",
    usage: "Nicodemus (5x).",
    crossReferences: ["John 7:50", "John 19:39"]
  },
  "G758": {
    word: "ἄρχων",
    transliteration: "archōn",
    pronunciation: "ar'-khone",
    strongsNumber: "G758",
    definition: "A ruler, commander, chief, leader.",
    origin: "Present participle of G757",
    usage: "Ruler (22x), Prince (11x), Chief (2x).",
    crossReferences: ["Matthew 9:18", "Ephesians 2:2"]
  },
  "G2453": {
    word: "Ἰουδαῖος",
    transliteration: "Ioudaios",
    pronunciation: "ee-oo-dah'-yos",
    strongsNumber: "G2453",
    definition: "Jewish, belonging to the Jewish nation.",
    origin: "From G2448",
    usage: "Jew (195x), of Judea (1x).",
    crossReferences: ["Romans 2:28", "Galatians 3:28"]
  },
  "G1080": STRONGS_DATA // Reuse the default for born/beget
};

export const MOCK_CHAPTER: ChapterVerse[] = [
  {
    v: 1,
    translations: {
      KJV: "There was a man of the Pharisees, named Nicodemus, a ruler of the Jews:",
      NKJV: "There was a man of the Pharisees named Nicodemus, a ruler of the Jews.",
      ERV: "There was a man named Nicodemus. He was one of the Pharisees and an important Jewish leader."
    },
    crossReferences: ["John 7:50", "John 19:39", "Luke 23:13", "Acts 5:34"],
    kjvRichText: [
      { text: "There was", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "a man", strongs: "G444" },
      { text: " ", isPunctuation: true },
      { text: "of", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "the Pharisees,", strongs: "G5330" },
      { text: " ", isPunctuation: true },
      { text: "named", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "Nicodemus,", strongs: "G3530" },
      { text: " ", isPunctuation: true },
      { text: "a ruler", strongs: "G758" },
      { text: " ", isPunctuation: true },
      { text: "of the Jews:", strongs: "G2453" }
    ]
  },
  {
    v: 2,
    translations: {
      KJV: "The same came to Jesus by night...",
      NKJV: "This man came to Jesus by night and said to Him, “Rabbi, we know that You are a teacher come from God; for no one can do these signs that You do unless God is with him.”",
      ERV: "One night he came to Jesus and said, “Teacher, we know that you are a teacher sent from God...”"
    },
    crossReferences: ["John 9:16", "John 9:33", "Acts 2:22", "Acts 10:38"],
    kjvRichText: [
      { text: "The same", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "came", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "to", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "Jesus", strongs: "G2424" },
      { text: " ", isPunctuation: true },
      { text: "by night...", strongs: undefined }
    ]
  },
  {
    v: 3,
    translations: {
      KJV: "Jesus answered and said unto him, Verily, verily, I say unto thee, Except a man be born again...",
      NKJV: "Jesus answered and said to him, “Most assuredly, I say to you, unless one is born again, he cannot see the kingdom of God.”",
      ERV: "Jesus answered, “I tell you the truth. You must be born again.”"
    },
    crossReferences: ["2 Corinthians 5:17", "1 Peter 1:23", "Ephesians 2:1", "Titus 3:5"],
    kjvRichText: [
      { text: "Jesus", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "answered", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "and said", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "unto him,", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "Verily, verily,", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "I say", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "unto thee,", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "Except", strongs: undefined },
      { text: " ", isPunctuation: true },
      { text: "a man", strongs: "G444" },
      { text: " ", isPunctuation: true },
      { text: "be born", strongs: "G1080" },
      { text: " ", isPunctuation: true },
      { text: "again...", strongs: undefined }
    ]
  }
];

// DOCTRINES, HISTORICAL_PLANS, CHAPTER_PLANS, TOPICS removed. Replaced by JSON data in StudyView.

export const RECENT_STUDIES: RecentStudy[] = [
  { title: "Bibliology 101", progress: 65, category: "Doctrine", lastSeen: "2h ago" },
  { title: "The Gospel of John", progress: 20, category: "Chapter Study", lastSeen: "Yesterday" },
  { title: "The Nature of God", progress: 0, category: "Topical Study", lastSeen: "New" }
];

export const QUICK_TOOLS: QuickTool[] = [
  { label: "Lexicon", icon: <Zap size={18} />, color: "text-amber-500 bg-amber-500/10 border-amber-500/20" },
  { label: "Dictionary", icon: <Library size={18} />, color: "text-blue-500 bg-blue-500/10 border-blue-500/20" },
  { label: "Notes", icon: <FileText size={18} />, color: "text-purple-500 bg-purple-500/10 border-purple-500/20" },
  { label: "Doctrinal", icon: <GraduationCap size={18} />, color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" }
];

export const SEARCH_RESULTS: SearchResult[] = [
  { type: 'scripture', ref: 'John 3:16', text: 'For God so loved the world...', category: 'Gospels' },
  { type: 'lexicon', word: 'Agapē', strongs: 'G26', definition: 'The highest form of love, charity.' },
  { type: 'doctrine', name: 'Soteriology', description: 'The theological study of salvation.' },
  { type: 'history', era: 'Patriarchal', description: 'The time of Abraham, Isaac, and Jacob.' }
];

export const BIBLE_BOOKS = [
  { name: 'Genesis', chapters: 50 }, { name: 'Exodus', chapters: 40 }, { name: 'Leviticus', chapters: 27 },
  { name: 'Numbers', chapters: 36 }, { name: 'Deuteronomy', chapters: 34 }, { name: 'Joshua', chapters: 24 },
  { name: 'Judges', chapters: 21 }, { name: 'Ruth', chapters: 4 }, { name: '1 Samuel', chapters: 31 },
  { name: '2 Samuel', chapters: 24 }, { name: '1 Kings', chapters: 22 }, { name: '2 Kings', chapters: 25 },
  { name: '1 Chronicles', chapters: 29 }, { name: '2 Chronicles', chapters: 36 }, { name: 'Ezra', chapters: 10 },
  { name: 'Nehemiah', chapters: 13 }, { name: 'Esther', chapters: 10 }, { name: 'Job', chapters: 42 },
  { name: 'Psalms', chapters: 150 }, { name: 'Proverbs', chapters: 31 }, { name: 'Ecclesiastes', chapters: 12 },
  { name: 'Song of Solomon', chapters: 8 }, { name: 'Isaiah', chapters: 66 }, { name: 'Jeremiah', chapters: 52 },
  { name: 'Lamentations', chapters: 5 }, { name: 'Ezekiel', chapters: 48 }, { name: 'Daniel', chapters: 12 },
  { name: 'Hosea', chapters: 14 }, { name: 'Joel', chapters: 3 }, { name: 'Amos', chapters: 9 },
  { name: 'Obadiah', chapters: 1 }, { name: 'Jonah', chapters: 4 }, { name: 'Micah', chapters: 7 },
  { name: 'Nahum', chapters: 3 }, { name: 'Habakkuk', chapters: 3 }, { name: 'Zephaniah', chapters: 3 },
  { name: 'Haggai', chapters: 2 }, { name: 'Zechariah', chapters: 14 }, { name: 'Malachi', chapters: 4 },
  { name: 'Matthew', chapters: 28 }, { name: 'Mark', chapters: 16 }, { name: 'Luke', chapters: 24 },
  { name: 'John', chapters: 21 }, { name: 'Acts', chapters: 28 }, { name: 'Romans', chapters: 16 },
  { name: '1 Corinthians', chapters: 16 }, { name: '2 Corinthians', chapters: 13 }, { name: 'Galatians', chapters: 6 },
  { name: 'Ephesians', chapters: 6 }, { name: 'Philippians', chapters: 4 }, { name: 'Colossians', chapters: 4 },
  { name: '1 Thessalonians', chapters: 5 }, { name: '2 Thessalonians', chapters: 3 }, { name: '1 Timothy', chapters: 6 },
  { name: '2 Timothy', chapters: 4 }, { name: 'Titus', chapters: 3 }, { name: 'Philemon', chapters: 1 },
  { name: 'Hebrews', chapters: 13 }, { name: 'James', chapters: 5 }, { name: '1 Peter', chapters: 5 },
  { name: '2 Peter', chapters: 3 }, { name: '1 John', chapters: 5 }, { name: '2 John', chapters: 1 },
  { name: '3 John', chapters: 1 }, { name: 'Jude', chapters: 1 }, { name: 'Revelation', chapters: 22 }
];