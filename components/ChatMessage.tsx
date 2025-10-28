
import React from 'react';
import { Message, Sender } from '../types';
import { PlayIcon, AudioErrorIcon, AiriChanAvatar, SoundWaveIcon } from './Icons';

interface ChatMessageProps {
  message: Message;
  onPlayAudio: (audioBuffer: AudioBuffer) => void;
  isBotTyping: boolean;
  generatingAudioText: string;
  audioFailedText: string;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, onPlayAudio, isBotTyping, generatingAudioText, audioFailedText }) => {
    const isUser = message.sender === Sender.User;

    const handlePlay = () => {
        if (message.audioBuffer) {
            onPlayAudio(message.audioBuffer);
        }
    };
    
    return (
        <div className={`flex w-full animate-fade-in ${isUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex items-end gap-3 max-w-xl ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                {isUser ? (
                    <div className="w-12 h-12 rounded-full flex-shrink-0 bg-airi-violet flex items-center justify-center font-bold text-airi-text/70 shadow-md">
                        S
                    </div>
                ) : (
                    <AiriChanAvatar isBreathing={!isBotTyping} />
                )}
                <div className={`px-4 py-3 rounded-2xl shadow-md ${isUser ? 'bg-airi-violet/80 text-airi-text rounded-br-none' : 'bg-airi-pink/90 text-airi-text rounded-bl-none'}`}>
                    <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                    {message.sender === Sender.Bot && (
                        <div className="mt-2.5 min-h-[28px] flex items-center">
                            {isBotTyping && !message.audioBuffer && !message.audioError && <div className="flex items-center gap-2 text-xs text-airi-text/60"><SoundWaveIcon className="w-5 h-5 text-airi-pink-dark animate-pulse" /> <span>{generatingAudioText}</span></div>}
                            {message.audioBuffer && (
                                <button
                                    onClick={handlePlay}
                                    className="p-1.5 bg-white/50 hover:bg-white/80 transition-colors duration-200 rounded-full text-airi-pink-dark focus:outline-none focus:ring-2 focus:ring-airi-pink-dark"
                                    aria-label="Play audio response"
                                >
                                    <PlayIcon />
                                </button>
                            )}
                            {message.audioError && (
                                <div className="flex items-center gap-2" title="Could not generate audio">
                                    <AudioErrorIcon />
                                    <span className="text-xs text-red-500/80">{audioFailedText}</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatMessage;
