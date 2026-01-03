import React, { useState, useEffect } from 'react';
import { Fingerprint, User, Trophy, LogOut, Bookmark, FileText, Highlighter, Camera, Loader2, ChevronRight, X } from 'lucide-react';
import { auth, storage } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, User as FirebaseUser } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { userDataService, UserHighlight, UserBookmark, UserNote } from '../src/services/userDataService';

interface ProfileViewProps {
  isDarkMode: boolean;
  user: FirebaseUser | null;
  onLogout: () => void;
  onNavigate: (book: string, chapter: number, verse: number) => void;
}

type SectionType = 'bookmarks' | 'notes' | 'highlights' | null;

const ProfileView: React.FC<ProfileViewProps> = ({ isDarkMode, user, onLogout, onNavigate }) => {
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // User Data State
  const [highlights, setHighlights] = useState<UserHighlight[]>([]);
  const [bookmarks, setBookmarks] = useState<UserBookmark[]>([]);
  const [notes, setNotes] = useState<UserNote[]>([]);

  const [activeSection, setActiveSection] = useState<SectionType>(null);

  // Subscribe to data when user is logged in
  useEffect(() => {
    if (!user) {
      setHighlights([]);
      setBookmarks([]);
      setNotes([]);
      return;
    }

    const unsubH = userDataService.subscribeHighlights(user.uid, setHighlights);
    const unsubB = userDataService.subscribeBookmarks(user.uid, setBookmarks);
    const unsubN = userDataService.subscribeNotes(user.uid, setNotes);

    return () => {
      unsubH();
      unsubB();
      unsubN();
    };
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (isSigningUp) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(err.message.replace('Firebase: ', ''));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && user) {
      const file = e.target.files[0];
      const storageRef = ref(storage, `profile_pictures/${user.uid}`);
      setIsLoading(true);
      try {
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        await updateProfile(user, { photoURL: url });
        window.location.reload();
      } catch (err) {
        console.error("Error uploading file: ", err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (!user) {
    return (
      <div className="px-8 pb-32 max-w-lg mx-auto flex flex-col items-center justify-center h-full space-y-8 animate-in fade-in slide-in-from-bottom-5">
        <div className="w-24 h-24 rounded-3xl bg-teal-500/10 flex items-center justify-center text-teal-500 shadow-xl">
          <Fingerprint size={48} />
        </div>
        <div className="text-center">
          <h2 className={`text-3xl font-serif font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{isSigningUp ? 'Join Sanctuary' : 'Identify Your Foundation'}</h2>
          <p className="text-sm opacity-50 mt-2 font-medium">Log in to sync your study progress, notes, and curated bookmarks across all devices.</p>
        </div>

        <form onSubmit={handleAuth} className="w-full space-y-4">
          {isSigningUp && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full p-4 rounded-xl border ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200'} outline-none focus:border-teal-500 transition-all`}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full p-4 rounded-xl border ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200'} outline-none focus:border-teal-500 transition-all`}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`w-full p-4 rounded-xl border ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200'} outline-none focus:border-teal-500 transition-all`}
            required
          />

          {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}

          <button type="submit" disabled={isLoading} className="w-full py-4 rounded-[1.5rem] bg-teal-500 text-slate-900 font-bold shadow-lg shadow-teal-500/20 hover:scale-105 transition-all flex items-center justify-center gap-2">
            {isLoading ? <Loader2 className="animate-spin" /> : (isSigningUp ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        <button onClick={() => setIsSigningUp(!isSigningUp)} className={`text-sm font-bold ${isDarkMode ? 'text-teal-400' : 'text-teal-600'} hover:underline`}>
          {isSigningUp ? 'Already have an account? Sign In' : 'Need an account? Create one'}
        </button>
      </div>
    );
  }

  return (
    <div className="px-8 pb-32 max-w-5xl mx-auto space-y-12 mt-10 animate-in fade-in duration-700 h-full overflow-y-auto custom-scrollbar">
      <header className={`flex flex-col md:flex-row items-center gap-8 p-8 rounded-[3rem] border ${isDarkMode ? 'bg-black/20 border-slate-800' : 'bg-black/5 border-slate-100'}`}>
        <div className="relative group">
          <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-teal-500 to-blue-600 p-1 overflow-hidden">
            {user.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover rounded-[1.4rem]" />
            ) : (
              <div className={`w-full h-full rounded-[1.4rem] flex items-center justify-center ${isDarkMode ? 'bg-[#020617]' : 'bg-white'}`}>
                <User size={64} className="text-teal-500" />
              </div>
            )}
          </div>
          <label className="absolute bottom-[-10px] right-[-10px] p-3 rounded-full bg-slate-800 text-white cursor-pointer hover:scale-110 transition-transform shadow-lg border-2 border-slate-900">
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} disabled={isLoading} />
          </label>
        </div>

        <div className="flex-1 text-center md:text-left">
          <h2 className={`text-4xl font-serif font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{user.displayName || 'Scholar'}</h2>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-[0.3em] mt-2">{user.email}</p>
          <div className="flex flex-wrap gap-4 mt-6 justify-center md:justify-start">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-500 text-[10px] font-black uppercase">
              <Trophy size={14} /> Top Scholar
            </div>
            <button onClick={onLogout} className="flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 text-red-500 text-[10px] font-black uppercase hover:bg-red-500/20 transition-all">
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { id: 'bookmarks', label: 'Bookmarks', count: bookmarks.length, icon: <Bookmark size={20} />, color: 'text-amber-500', bg: 'bg-amber-500' },
          { id: 'notes', label: 'Study Notes', count: notes.length, icon: <FileText size={20} />, color: 'text-blue-500', bg: 'bg-blue-500' },
          { id: 'highlights', label: 'Highlighter', count: highlights.length, icon: <Highlighter size={20} />, color: 'text-purple-500', bg: 'bg-purple-500' }
        ].map(stat => (
          <button
            key={stat.id}
            onClick={() => setActiveSection(activeSection === stat.id ? null : stat.id as SectionType)}
            className={`p-8 rounded-[2rem] border transition-all text-left group shadow-sm relative overflow-hidden
               ${isDarkMode ? 'bg-[#0F172A] border-slate-800 hover:border-teal-500/30' : 'bg-white border-slate-200 hover:shadow-xl'}
               ${activeSection === stat.id ? 'ring-2 ring-teal-500' : ''}
            `}
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 bg-slate-500/5 ${stat.color} relative z-10`}>{stat.icon}</div>
            <span className={`text-3xl font-black block mb-1 relative z-10 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{stat.count}</span>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 relative z-10">{stat.label}</span>

            {/* Active Indicator */}
            {activeSection === stat.id && (
              <div className={`absolute top-0 right-0 p-4 opacity-10 ${stat.bg}`}>
                <div className="transform scale-[5] origin-top-right">{stat.icon}</div>
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Detail View */}
      {activeSection && (
        <div className="animate-in fade-in slide-in-from-bottom-5 duration-500">
          <div className={`p-8 rounded-[3rem] border ${isDarkMode ? 'bg-black/20 border-slate-800' : 'bg-white border-slate-100 shadow-xl'}`}>
            <div className="flex items-center justify-between mb-8">
              <h3 className={`text-2xl font-serif font-black capitalize ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                My {activeSection}
              </h3>
              <button onClick={() => setActiveSection(null)} className="p-2 opacity-50 hover:opacity-100"><X size={20} /></button>
            </div>

            <div className="space-y-4">
              {activeSection === 'bookmarks' && bookmarks.map(item => (
                <div key={item.id}
                  onClick={() => onNavigate(item.book, item.chapter, item.verse)}
                  className={`flex items-center justify-between p-6 rounded-3xl border cursor-pointer transition-all group
                    ${isDarkMode ? 'bg-slate-900/50 border-slate-800 hover:bg-slate-800' : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-md'}`}>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                      <Bookmark size={20} className="fill-current" />
                    </div>
                    <div>
                      <h4 className={`font-serif font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{item.book} {item.chapter}:{item.verse}</h4>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1">{formatDate(item.timestamp)}</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0" />
                </div>
              ))}

              {activeSection === 'highlights' && highlights.map(item => (
                <div key={item.id}
                  onClick={() => onNavigate(item.book, item.chapter, item.verse)}
                  className={`flex items-center justify-between p-6 rounded-3xl border cursor-pointer transition-all group
                    ${isDarkMode ? 'bg-slate-900/50 border-slate-800 hover:bg-slate-800' : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-md'}`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-${item.color}-500/20 text-${item.color}-500`}>
                      <Highlighter size={20} />
                    </div>
                    <div>
                      <h4 className={`font-serif font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{item.book} {item.chapter}:{item.verse}</h4>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1">{formatDate(item.timestamp)}</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0" />
                </div>
              ))}

              {activeSection === 'notes' && notes.map(item => (
                <div key={item.id}
                  onClick={() => onNavigate(item.book, item.chapter, item.verse)}
                  className={`flex flex-col p-6 rounded-3xl border cursor-pointer transition-all group
                    ${isDarkMode ? 'bg-slate-900/50 border-slate-800 hover:bg-slate-800' : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-md'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                        <FileText size={18} />
                      </div>
                      <div>
                        <h4 className={`font-serif font-bold text-sm ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{item.book} {item.chapter}:{item.verse}</h4>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{formatDate(item.timestamp)}</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <p className={`text-sm font-serif italic line-clamp-3 leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>"{item.content}"</p>
                </div>
              ))}

              {((activeSection === 'bookmarks' && bookmarks.length === 0) ||
                (activeSection === 'notes' && notes.length === 0) ||
                (activeSection === 'highlights' && highlights.length === 0)) && (
                  <div className="text-center py-12 opacity-50">
                    <p className="text-sm">No {activeSection} found yet.</p>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileView;