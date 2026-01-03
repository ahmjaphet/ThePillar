import React, { useState } from 'react';
import { User } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Reader from './components/Reader';
import StudyView from './components/StudyView';
import GlobalSearch from './components/GlobalSearch';
import ProfileView from './components/ProfileView';
import SettingsView from './components/SettingsView';
import AIAssistant from './components/AIAssistant';
import LexiconOverlay from './components/LexiconOverlay';
import { TabId, ReaderMode, StudyMode, StrongsData, ChapterVerse } from './types';
import { STRONGS_DATA, MOCK_CHAPTER } from './constants';
import { loadBible, getChapterDataAsync, loadCrossReferences, preloadKJV } from './src/utils/bible';
import { auth, requestForToken } from './firebase';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [fontSize, setFontSize] = useState(19);
  const [readerMode, setReaderMode] = useState<ReaderMode>('verse');
  const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [lexiconData, setLexiconData] = useState<StrongsData | null>(null);

  // AI State
  // Prioritize LocalStorage (user override), then Env Var, then empty
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || import.meta.env.VITE_GEMINI_API_KEY || '');
  const [aiModel, setAiModel] = useState(localStorage.getItem('gemini_model') || 'gemini-2.5-flash');

  const handleSetApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
  };

  const handleSetAiModel = (model: string) => {
    setAiModel(model);
    localStorage.setItem('gemini_model', model);
  };
  // ...

  // ...


  // Bible State
  const [currentBook, setCurrentBook] = useState('Genesis');
  const [currentChapter, setCurrentChapter] = useState(1);
  const [primaryVersion, setPrimaryVersion] = useState('KJV');
  const [chapterData, setChapterData] = useState<ChapterVerse[]>([]);
  const [loadedVersions, setLoadedVersions] = useState<string[]>(['KJV']);
  const [dbLoading, setDbLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [studyViewMode, setStudyViewMode] = useState<StudyMode>('doctrinal');

  // Auth Listener
  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Preload KJV
  React.useEffect(() => {
    preloadKJV();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  // Load primary version on mount/change
  React.useEffect(() => {
    const loadData = async () => {
      setDbError(null);

      try {
        // 1. Try to get content FAST (Async, using Chunks)
        const versionsToFetch = [...new Set([...loadedVersions, primaryVersion])];
        const data = await getChapterDataAsync(currentBook, currentChapter, versionsToFetch);

        if (data.length > 0) {
          setChapterData(data);
        } else {
          // If no data found via chunks, validation error?
          if (versionsToFetch.length > 0) {
            console.warn("No data returned for versions:", versionsToFetch);
          }
        }
        setDbLoading(false);
        // 2. We no longer force loadBible(SQL) here for reading.
        // The SearchService handles DB init when needed (User Explicit Action).
        // This ensures the reader is instant.

      } catch (err) {
        console.error("Data Load Error:", err);
        setDbError("Failed to load chapter content.");
        setDbLoading(false);
      }
    };

    loadData();
  }, [currentBook, currentChapter, primaryVersion, loadedVersions]);

  const handleVersionChange = async (version: string) => {
    const newVersions = [...new Set([...loadedVersions, version])];
    setLoadedVersions(newVersions);

    // Optimistic / Instant Load
    // We do NOT set dbLoading(true) here to avoiding flashing the "Initializing..." screen.
    // The UI handles missing data gracefully.
    try {
      const data = await getChapterDataAsync(currentBook, currentChapter, newVersions);
      setChapterData(data);
    } catch (e) {
      console.error("Failed to load new version", e);
    } finally {
      // Done
    }
  };

  const handleGlobalVersionChange = async (version: string) => {
    if (!loadedVersions.includes(version)) {
      setLoadedVersions(prev => [...prev, version]);
    }
    setPrimaryVersion(version);
  };

  const handleLocationChange = (book: string, chapter: number, verse?: number) => {
    setCurrentBook(book);
    setCurrentChapter(chapter);
    setSelectedVerse(verse || null);
  };

  const toggleTheme = () => setIsDarkMode(!isDarkMode);
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const handleShowLexicon = (data: StrongsData) => {
    setLexiconData(data);
  };

  const handleShowDefaultLexicon = () => {
    setLexiconData(STRONGS_DATA);
  };

  const handleHideLexicon = () => setLexiconData(null);

  const handleNavigateToVerse = (ref: string) => {
    try {
      const lastSpace = ref.lastIndexOf(' ');
      const book = ref.substring(0, lastSpace);
      const chapterVerse = ref.substring(lastSpace + 1);
      const [chapter, verse] = chapterVerse.split(':').map(Number);

      if (book && chapter) {
        handleLocationChange(book, chapter, verse);
        setActiveTab('bible');
      }
    } catch (e) {
      console.error("Failed to parse reference:", ref);
    }
  };

  const handleNavigateToStudy = (mode: StudyMode) => {
    setStudyViewMode(mode);
    setActiveTab('study');
  };

  const handleNavigateToSearch = () => {
    setActiveTab('search');
  };

  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        setIsNotificationsEnabled(true);
      }
    }
  }, []);

  const handleEnableNotifications = async () => {
    if (isNotificationsEnabled) return;

    const token = await requestForToken();
    if (token) {
      setIsNotificationsEnabled(true);
      alert("Notifications enabled! Token: " + token.substring(0, 10) + "...");
    } else {
      alert("Failed to enable notifications. Please reset permissions and try again.");
    }
  };

  return (
    <div className={`min-h-screen font-sans transition-all duration-700 ${isDarkMode ? 'bg-[#020617]/90 text-slate-200' : 'bg-white/90 text-slate-900'}`}>
      <div className="flex h-screen overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSelect={setActiveTab}
          isDarkMode={isDarkMode}
          isSidebarOpen={isSidebarOpen}
          onToggleTheme={toggleTheme}
          onToggleSidebar={toggleSidebar}
        />
        <div className="flex-1 flex flex-col overflow-hidden relative">
          <header className={`flex justify-between items-center px-12 py-10 ${activeTab === 'bible' ? 'hidden' : ''}`}>
            <div>
              <h2 className={`text-4xl font-serif font-black tracking-tight capitalize ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}>
                {activeTab === 'profile' ? 'My Sanctuary' : activeTab === 'settings' ? 'Sanctuary Settings' : activeTab === 'ai' ? 'Assistant' : activeTab}
              </h2>
              <div className="w-12 h-1.5 bg-amber-500 rounded-full mt-3 shadow-[0_0_10px_rgba(245,158,11,0.2)]" />
            </div>
            <button onClick={() => setActiveTab('profile')} className={`w-12 h-12 rounded-2xl ${user ? 'bg-gradient-to-br from-teal-500 to-blue-600' : 'bg-slate-800'} flex items-center justify-center text-white font-bold shadow-lg transition-all active:scale-95 overflow-hidden`}>
              {user && user.photoURL ? <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" /> : (user ? (user.displayName ? user.displayName[0] : 'U') : <User size={20} />)}
            </button>
          </header>
          <main className="flex-1 overflow-hidden relative">
            {activeTab === 'home' &&
              <Dashboard
                isDarkMode={isDarkMode}
                user={user}
                onNavigateToBible={() => setActiveTab('bible')}
                onNavigateToVerse={handleNavigateToVerse}
                onNavigateToStudy={handleNavigateToStudy}
                onNavigateToSearch={handleNavigateToSearch}
              />
            }
            {activeTab === 'bible' && (
              dbLoading ? (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-in fade-in">
                  <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-6"></div>
                  <h3 className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>Initializing The Pillar...</h3>
                  <p className="text-slate-500 max-w-md">Downloading and preparing the Bible database. This happens once and may take a few seconds.</p>
                </div>
              ) : dbError ? (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-in fade-in">
                  <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 mb-6">!</div>
                  <h3 className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>Database Error</h3>
                  <p className="text-red-400 max-w-md mb-6">{dbError}</p>
                  <button onClick={() => window.location.reload()} className="px-6 py-2 bg-teal-500 text-white rounded-lg font-bold hover:bg-teal-600 transition-colors">Retry Connection</button>
                </div>
              ) : (
                <Reader
                  isDarkMode={isDarkMode}
                  fontSize={fontSize}
                  setFontSize={setFontSize}
                  readerMode={readerMode}
                  setReaderMode={setReaderMode}
                  selectedVerse={selectedVerse}
                  setSelectedVerse={setSelectedVerse}
                  onShowLexicon={handleShowLexicon}
                  chapterData={chapterData}
                  onRequestVersion={handleVersionChange}
                  currentBook={currentBook}
                  currentChapter={currentChapter}
                  onChangeLocation={handleLocationChange}
                  primaryVersion={primaryVersion}
                  onGlobalVersionChange={handleGlobalVersionChange}
                  onNavigateToSearch={() => setActiveTab('search')}
                  user={user}
                />
              )
            )}
            {activeTab === 'study' && (
              <StudyView
                isDarkMode={isDarkMode}
                onShowLexicon={handleShowDefaultLexicon}
                onNavigateToVerse={handleNavigateToVerse}
                requestedMode={studyViewMode}
              />
            )}
            {activeTab === 'ai' && (
              <AIAssistant
                isDarkMode={isDarkMode}
                onNavigate={(book, chapter, verse) => {
                  handleLocationChange(book, chapter, verse);
                  setActiveTab('bible');
                }}
                apiKey={apiKey}
                modelName={aiModel}
              />
            )}
            {activeTab === 'search' && <GlobalSearch isDarkMode={isDarkMode} />}
            {activeTab === 'profile' && (
              <ProfileView
                isDarkMode={isDarkMode}
                user={user}
                onLogout={handleLogout}
                onNavigate={(book, chapter, verse) => {
                  handleLocationChange(book, chapter, verse);
                  setActiveTab('bible');
                }}
              />
            )}
            {activeTab === 'settings' &&
              <SettingsView
                isDarkMode={isDarkMode}
                fontSize={fontSize}
                setFontSize={setFontSize}
                onToggleTheme={toggleTheme}
                onEnableNotifications={handleEnableNotifications}
                isNotificationsEnabled={isNotificationsEnabled}
                onSetApiKey={handleSetApiKey}
                apiKey={apiKey}
                aiModel={aiModel}
                onSetAiModel={handleSetAiModel}
              />
            }
          </main>
        </div>
      </div>
      {lexiconData && <LexiconOverlay isDarkMode={isDarkMode} onClose={handleHideLexicon} data={lexiconData} onNavigate={handleNavigateToVerse} />}
    </div>
  );
};

export default App;