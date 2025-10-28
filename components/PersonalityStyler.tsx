
import React from 'react';
import { translations, Language } from '../i18n';
import { PERSONALITIES, Personality, PersonalityKey } from '../types';

interface PersonalityStylerProps {
    lang: Language;
    t: (typeof translations)[Language];
    selectedPersonality: Personality;
    onSelectPersonality: (personality: Personality) => void;
}

const PersonalityStyler: React.FC<PersonalityStylerProps> = ({ t, selectedPersonality, onSelectPersonality }) => {
    return (
        <main className="flex-grow overflow-y-auto p-4 md:p-8 space-y-8 bg-black/10">
            <div className="text-center animate-fade-in">
                <h2 className="text-2xl font-bold text-white/90">{t.personalityStyler.title}</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                {PERSONALITIES.map(personality => {
                    const isSelected = selectedPersonality.key === personality.key;
                    const pInfo = t.personalityStyler.personalities[personality.key as PersonalityKey];
                    return (
                        <button
                            key={personality.key}
                            onClick={() => onSelectPersonality(personality)}
                            className={`p-4 border-2 rounded-lg text-left transition-all duration-200 transform hover:-translate-y-1 ${
                                isSelected 
                                ? 'border-airi-pink bg-airi-pink/30 shadow-lg scale-105' 
                                : 'border-white/10 bg-white/5 hover:border-airi-pink/50'
                            }`}
                        >
                            <p className="font-bold text-md text-white">{pInfo.name}</p>
                            <p className="text-sm text-white/70 mt-1">{pInfo.description}</p>
                        </button>
                    );
                })}
            </div>
        </main>
    );
};

export default PersonalityStyler;
