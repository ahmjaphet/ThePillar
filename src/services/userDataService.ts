import { db } from '../../firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, query, where, Timestamp } from 'firebase/firestore';

export interface UserHighlight {
    id: string; // usually "book_chapter_verse"
    ref: string; // e.g. "Genesis 1:1"
    book: string;
    chapter: number;
    verse: number;
    color: string;
    timestamp: number;
}

export interface UserBookmark {
    id: string;
    ref: string;
    book: string;
    chapter: number;
    verse: number;
    timestamp: number;
}

export interface UserNote {
    id: string;
    ref: string;
    book: string;
    chapter: number;
    verse: number;
    content: string;
    timestamp: number;
}

export interface UserDataState {
    highlights: Record<number, string>; // verse -> color (for current chapter view)
    bookmarks: Record<number, boolean>; // verse -> true (for current chapter view)
    notes: Record<number, string>; // verse -> content (for current chapter view)
}

class UserDataService {
    private static instance: UserDataService;

    private constructor() { }

    public static getInstance(): UserDataService {
        if (!UserDataService.instance) {
            UserDataService.instance = new UserDataService();
        }
        return UserDataService.instance;
    }

    // Generate a consistent ID for interactions: "Genesis_1_1"
    private getDocId(book: string, chapter: number, verse: number) {
        return `${book.replace(/\s+/g, '_')}_${chapter}_${verse}`;
    }

    // --- Highlights ---

    public async saveHighlight(userId: string, book: string, chapter: number, verse: number, color: string) {
        if (!userId) return;
        const id = this.getDocId(book, chapter, verse);
        const ref = doc(db, 'users', userId, 'highlights', id);

        if (!color) {
            // Remove if no color
            await deleteDoc(ref);
        } else {
            const data: UserHighlight = {
                id,
                ref: `${book} ${chapter}:${verse}`,
                book,
                chapter,
                verse,
                color,
                timestamp: Date.now()
            };
            await setDoc(ref, data);
        }
    }

    // --- Bookmarks ---

    public async toggleBookmark(userId: string, book: string, chapter: number, verse: number, isActive: boolean) {
        if (!userId) return;
        const id = this.getDocId(book, chapter, verse);
        const ref = doc(db, 'users', userId, 'bookmarks', id);

        if (!isActive) {
            await deleteDoc(ref);
        } else {
            const data: UserBookmark = {
                id,
                ref: `${book} ${chapter}:${verse}`,
                book,
                chapter,
                verse,
                timestamp: Date.now()
            };
            await setDoc(ref, data);
        }
    }

    // --- Notes ---

    public async saveNote(userId: string, book: string, chapter: number, verse: number, content: string) {
        if (!userId) return;
        const id = this.getDocId(book, chapter, verse);
        const ref = doc(db, 'users', userId, 'notes', id);

        if (!content.trim()) {
            await deleteDoc(ref);
        } else {
            const data: UserNote = {
                id,
                ref: `${book} ${chapter}:${verse}`,
                book,
                chapter,
                verse,
                content,
                timestamp: Date.now()
            };
            await setDoc(ref, data);
        }
    }

    // --- Subscription (Real-time) ---
    // Subscribes to ALL user data for now (assuming manageable size per user)
    // In a larger app, we would subscribe only to the current chapter for Reader, and paginate for Profile.
    public subscribeToUserData(userId: string, callback: (highlights: UserHighlight[], bookmarks: UserBookmark[], notes: UserNote[]) => void) {
        if (!userId) return () => { };

        // We'll set up 3 listeners
        const unsubHighlights = onSnapshot(collection(db, 'users', userId, 'highlights'), (snap) => {
            const highs = snap.docs.map(d => d.data() as UserHighlight);
            // We need to fetch others to pass full state, or manage state externally.
            // For simplicity in this callback style, let's keep separate listeners or combine them?
            // Combining logic inside the component using this service is better.
            // Let's change this method to return just one type, or let the component call 3 distinct subscribes.
        });

        // Actually, let's provide separate subscriptions
        return () => { };
    }

    public subscribeHighlights(userId: string, callback: (data: UserHighlight[]) => void) {
        const q = query(collection(db, 'users', userId, 'highlights'));
        return onSnapshot(q, (snap) => {
            callback(snap.docs.map(d => d.data() as UserHighlight));
        });
    }

    public subscribeBookmarks(userId: string, callback: (data: UserBookmark[]) => void) {
        const q = query(collection(db, 'users', userId, 'bookmarks'));
        return onSnapshot(q, (snap) => {
            callback(snap.docs.map(d => d.data() as UserBookmark));
        });
    }

    public subscribeNotes(userId: string, callback: (data: UserNote[]) => void) {
        const q = query(collection(db, 'users', userId, 'notes'));
        return onSnapshot(q, (snap) => {
            callback(snap.docs.map(d => d.data() as UserNote));
        });
    }
}

export const userDataService = UserDataService.getInstance();
