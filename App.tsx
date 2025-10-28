
import React, { useState, useEffect } from 'react';
import { translations, getLanguage, Language, availableLanguages } from './i18n';
import { LanguageIcon, HeartIcon } from './components/Icons';
import Chat from './components/Chat';
import ImageStyler from './components/ImageStyler';
import Live from './components/Live';
import PersonalityStyler from './components/PersonalityStyler';
import { PERSONALITIES, Personality, PersonalityKey } from './types';

type Mode = 'chat' | 'image' | 'live' | 'personality';

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(getLanguage);
  const [mode, setMode] = useState<Mode>('chat');
  const [selectedPersonality, setSelectedPersonality] = useState<Personality>(() => {
    try {
      const savedKey = localStorage.getItem('airi-personality') as PersonalityKey;
      const savedPersonality = PERSONALITIES.find(p => p.key === savedKey);
      return savedPersonality || PERSONALITIES[8]; // Default to Deredere
    } catch {
      return PERSONALITIES[8];
    }
  });

  const t = translations[lang];

  useEffect(() => {
    try {
      localStorage.setItem('airi-personality', selectedPersonality.key);
    } catch (error) {
      console.error("Failed to save personality to localStorage", error);
    }
  }, [selectedPersonality]);

  const headerStyles = "p-4 bg-black/20 backdrop-blur-sm border-b border-white/10 shadow-lg sticky top-0 z-10";

  const renderContent = () => {
    switch (mode) {
        case 'chat':
            return <Chat lang={lang} t={t} personalityPrompt={selectedPersonality.prompt} />;
        case 'image':
            return <ImageStyler lang={lang} t={t} />;
        case 'live':
            return <Live lang={lang} t={t} personalityPrompt={selectedPersonality.prompt} />;
        case 'personality':
            return <PersonalityStyler lang={lang} t={t} selectedPersonality={selectedPersonality} onSelectPersonality={setSelectedPersonality} />;
        default:
            return <Chat lang={lang} t={t} personalityPrompt={selectedPersonality.prompt} />;
    }
  }

  return (
    <div 
      className="flex flex-col h-screen text-white font-sans bg-gradient-to-br from-airi-pink-light via-airi-blue-light to-airi-violet-light animate-gradient-pan"
      style={{
        backgroundSize: '400% 400%',
      }}
    >
      <header className={headerStyles}>
        <div className="flex justify-between items-center">
            <h1 className="text-xl font-bold text-center text-white/90">
              {t.headerTitle}
            </h1>
            <div className="relative group">
                <button className="p-2 rounded-full hover:bg-white/20 transition-colors" aria-label="Change language">
                    <LanguageIcon />
                </button>
                <div className="absolute top-full right-0 mt-2 w-28 bg-airi-text/80 backdrop-blur-md border border-white/10 rounded-md shadow-lg opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 invisible group-hover:visible group-focus-within:visible z-20">
                    {availableLanguages.map((l) => (
                        <button 
                            key={l}
                            onClick={() => setLang(l)}
                            className={`w-full text-left px-4 py-2 text-sm ${lang === l ? 'bg-airi-pink text-airi-text font-bold' : 'hover:bg-white/20'}`}
                        >
                            {l.toUpperCase()}
                        </button>
                    ))}
                </div>
            </div>
        </div>
        <div className="mt-4 border-b border-white/10">
            <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                 <button
                    onClick={() => setMode('chat')}
                    className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                        mode === 'chat'
                        ? 'border-airi-pink text-white'
                        : 'border-transparent text-white/60 hover:text-white hover:border-white/30'
                    }`}
                >
                    {t.chatTab}
                </button>
                 <button
                    onClick={() => setMode('image')}
                    className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                        mode === 'image'
                        ? 'border-airi-pink text-white'
                        : 'border-transparent text-white/60 hover:text-white hover:border-white/30'
                    }`}
                >
                    {t.imageStylerTab}
                </button>
                <button
                    onClick={() => setMode('live')}
                    className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                        mode === 'live'
                        ? 'border-airi-pink text-white'
                        : 'border-transparent text-white/60 hover:text-white hover:border-white/30'
                    }`}
                >
                    {t.liveTab}
                </button>
                <button
                    onClick={() => setMode('personality')}
                    className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-1.5 ${
                        mode === 'personality'
                        ? 'border-airi-pink text-white'
                        : 'border-transparent text-white/60 hover:text-white hover:border-white/30'
                    }`}
                >
                    <HeartIcon className="w-4 h-4" />
                    {t.personalityTab}
                </button>
            </nav>
        </div>
      </header>
      
      {renderContent()}

    </div>
  );
};

export default App;
