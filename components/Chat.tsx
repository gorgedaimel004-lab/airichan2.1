
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Message, Sender } from '../types';
import { createChatSession, generateAudioFromText } from '../services/gemini';
import { decode, decodeAudioData } from '../utils/audio';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import { AiriChanAvatar } from './Icons';
import type { Chat as GeminiChat } from '@google/genai';
import { translations, Language } from '../i18n';

interface ChatProps {
    lang: Language;
    t: (typeof translations)[Language];
    personalityPrompt: string;
}

const Chat: React.FC<ChatProps> = ({ lang, t, personalityPrompt }) => {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const savedMessages = localStorage.getItem('airi-chat-history');
      if (savedMessages) {
        const parsedMessages = JSON.parse(savedMessages);
        if (Array.isArray(parsedMessages) && parsedMessages.length > 0) {
          return parsedMessages.filter(m => m.sender !== Sender.System); // Do not restore system messages
        }
      }
    } catch (error) {
      console.error("Failed to load messages from localStorage", error);
    }
    return [{ id: 'init-1', text: t.initialMessage, sender: Sender.Bot }];
  });

  const [userInput, setUserInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const chatSession = useRef<GeminiChat | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const messageEndRef = useRef<HTMLDivElement>(null);

  const initChat = useCallback((prompt: string) => {
    chatSession.current = createChatSession(prompt);
  }, []);

  useEffect(() => {
    try {
      const serializableMessages = messages
        .filter(m => m.sender !== Sender.System) // Do not save system messages
        .map(({ audioBuffer, ...rest }) => rest);
      localStorage.setItem('airi-chat-history', JSON.stringify(serializableMessages));
    } catch (error) {
      console.error("Failed to save messages to localStorage", error);
    }
  }, [messages]);
  
  // Initialize chat session on mount and when personality changes
  useEffect(() => {
    initChat(personalityPrompt);
    // Add a system message when personality changes, but not on initial load.
    // Check if it's not the very first render.
    const isInitialRender = messages.length === 1 && messages[0].id === 'init-1';
    if (!isInitialRender) {
         setMessages(prev => [...prev, {
            id: `system-${Date.now()}`,
            text: t.personalityStyler.changeMessage,
            sender: Sender.System,
        }]);
    }
  }, [personalityPrompt, initChat, t.personalityStyler.changeMessage]);

  useEffect(() => {
    if (!audioContext.current) {
        audioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  useEffect(() => {
    const currentT = translations[lang];
    setMessages(prev => {
        if (prev.length === 1 && prev[0].id === 'init-1') {
            if (prev[0].text !== currentT.initialMessage) {
                return [{ ...prev[0], text: currentT.initialMessage }];
            }
        }
        return prev;
    });
  }, [lang]);

  const handlePlayAudio = useCallback((audioBuffer: AudioBuffer) => {
    if (!audioContext.current) return;
    const source = audioContext.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.current.destination);
    source.start(0);
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading || !chatSession.current) return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      text: userInput.trim(),
      sender: Sender.User,
    };

    setMessages(prev => [...prev, userMessage]);
    setUserInput('');
    setIsLoading(true);

    const botMessageId = (Date.now() + 1).toString();

    try {
      const response = await chatSession.current.sendMessage({ message: userMessage.text });
      const botText = response.text;
      
      const botMessage: Message = {
        id: botMessageId,
        text: botText,
        sender: Sender.Bot,
      };
      setMessages(prev => [...prev, botMessage]);

      try {
        const audioBase64 = await generateAudioFromText(botText);
        if (audioContext.current) {
          const audioBytes = decode(audioBase64);
          const buffer = await decodeAudioData(audioBytes, audioContext.current, 24000, 1);
          setMessages(prev => prev.map(msg => 
            msg.id === botMessageId ? { ...msg, audioBuffer: buffer } : msg
          ));
        }
      } catch (audioError) {
        console.error("Failed to generate or decode audio:", audioError);
        setMessages(prev => prev.map(msg => 
          msg.id === botMessageId ? { ...msg, audioError: true } : msg
        ));
      }
    } catch (error) {
      console.error("Failed to get response from Gemini:", error);
      const errorMessage: Message = {
        id: botMessageId,
        text: t.errorMessage,
        sender: Sender.Bot,
        audioError: true,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

    return (
        <div className="flex flex-col flex-grow bg-black/10">
            <main className="flex-grow overflow-y-auto p-4 space-y-6">
                {messages.map((msg) => {
                    if (msg.sender === Sender.System) {
                        return (
                            <div key={msg.id} className="text-center text-xs text-airi-violet-dark/80 italic animate-fade-in">
                                {msg.text}
                            </div>
                        )
                    }
                    return (
                        <ChatMessage 
                            key={msg.id} 
                            message={msg} 
                            onPlayAudio={handlePlayAudio}
                            isBotTyping={isLoading && messages[messages.length - 1].id === msg.id}
                            generatingAudioText={t.generatingAudio}
                            audioFailedText={t.audioFailed}
                        />
                    );
                })}
                {isLoading && messages.length > 0 && messages[messages.length -1].sender === Sender.User && (
                    <div className="flex justify-start animate-fade-in">
                        <div className="flex items-start gap-3 max-w-xl">
                            <AiriChanAvatar isThinking={true} />
                        </div>
                    </div>
                )}
                <div ref={messageEndRef} />
            </main>

            <footer className="sticky bottom-0">
                <ChatInput 
                userInput={userInput}
                setUserInput={setUserInput}
                onSendMessage={handleSendMessage}
                isLoading={isLoading}
                placeholder={isLoading ? t.inputPlaceholderLoading : t.inputPlaceholder}
                />
            </footer>
        </div>
    );
}

export default Chat;
