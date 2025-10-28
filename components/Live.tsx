
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { translations, Language } from '../i18n';
import { LiveMessage, Sender } from '../types';
import { connectLiveSession } from '../services/gemini';
import { decode, decodeAudioData } from '../utils/audio';
import { AiriChanAvatar, MicrophoneIcon, MicrophoneOffIcon } from './Icons';
import { LiveServerMessage, Blob as GenAI_Blob } from '@google/genai';

// Helper to encode audio data to base64
function encode(bytes: Uint8Array) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

interface LiveProps {
    lang: Language;
    t: (typeof translations)[Language];
    personalityPrompt: string;
}

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

const Live: React.FC<LiveProps> = ({ t, personalityPrompt }) => {
    const [status, setStatus] = useState<ConnectionStatus>('disconnected');
    const [transcripts, setTranscripts] = useState<LiveMessage[]>([]);
    const [isAiriSpeaking, setIsAiriSpeaking] = useState(false);

    const sessionPromise = useRef<Promise<any> | null>(null);
    const inputAudioContext = useRef<AudioContext | null>(null);
    const outputAudioContext = useRef<AudioContext | null>(null);
    const mediaStream = useRef<MediaStream | null>(null);
    const scriptProcessor = useRef<ScriptProcessorNode | null>(null);
    const transcriptEndRef = useRef<HTMLDivElement>(null);

    let nextStartTime = 0;
    const sources = new Set<AudioBufferSourceNode>();

    const getStatusText = () => {
        switch (status) {
            case 'connecting': return t.live.statusConnecting;
            case 'connected': return t.live.statusConnected;
            case 'error': return t.live.statusError;
            case 'disconnected':
            default: return t.live.statusDisconnected;
        }
    };

    const handleStop = useCallback(() => {
        sessionPromise.current?.then(session => session.close()).catch(console.error);
        sessionPromise.current = null;

        mediaStream.current?.getTracks().forEach(track => track.stop());
        if (scriptProcessor.current) {
            scriptProcessor.current.disconnect();
            scriptProcessor.current = null;
        }
        
        inputAudioContext.current?.close().catch(console.error);
        outputAudioContext.current?.close().catch(console.error);
        
        sources.forEach(source => source.stop());
        sources.clear();

        setStatus('disconnected');
        setIsAiriSpeaking(false);
    }, []);

    const handleStart = async () => {
        if (status !== 'disconnected' && status !== 'error') return;
        handleStop(); // Ensure everything is clean before starting
        setStatus('connecting');
        setTranscripts([]);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStream.current = stream;

            inputAudioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            sessionPromise.current = connectLiveSession({
                onopen: () => {
                    setStatus('connected');
                    const source = inputAudioContext.current!.createMediaStreamSource(stream);
                    const processor = inputAudioContext.current!.createScriptProcessor(4096, 1, 1);
                    scriptProcessor.current = processor;

                    processor.onaudioprocess = (audioProcessingEvent) => {
                        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                        const l = inputData.length;
                        const int16 = new Int16Array(l);
                        for (let i = 0; i < l; i++) {
                            int16[i] = inputData[i] * 32768;
                        }
                        const pcmBlob: GenAI_Blob = {
                            data: encode(new Uint8Array(int16.buffer)),
                            mimeType: 'audio/pcm;rate=16000',
                        };
                        sessionPromise.current?.then((session) => {
                            session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(processor);
                    processor.connect(inputAudioContext.current!.destination);
                },
                onmessage: async (message: LiveServerMessage) => {
                    if (message.serverContent?.outputTranscription) {
                        const text = message.serverContent.outputTranscription.text;
                        setTranscripts(prev => {
                            const last = prev[prev.length - 1];
                            if (last && last.sender === Sender.Bot) {
                                const updatedLast = { ...last, text: last.text + text };
                                return [...prev.slice(0, -1), updatedLast];
                            }
                            return [...prev, { id: `bot-${Date.now()}`, text, sender: Sender.Bot }];
                        });
                    }
                    if (message.serverContent?.inputTranscription) {
                        const text = message.serverContent.inputTranscription.text;
                         setTranscripts(prev => {
                            const last = prev[prev.length - 1];
                            if (last && last.sender === Sender.User) {
                                const updatedLast = { ...last, text: last.text + text };
                                return [...prev.slice(0, -1), updatedLast];
                            }
                            return [...prev, { id: `user-${Date.now()}`, text, sender: Sender.User }];
                        });
                    }
                    
                    const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (base64Audio && outputAudioContext.current) {
                        setIsAiriSpeaking(true);
                        nextStartTime = Math.max(nextStartTime, outputAudioContext.current.currentTime);
                        const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext.current, 24000, 1);
                        const source = outputAudioContext.current.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(outputAudioContext.current.destination);
                        source.addEventListener('ended', () => {
                            sources.delete(source);
                            if (sources.size === 0) {
                                setIsAiriSpeaking(false);
                            }
                        });
                        source.start(nextStartTime);
                        nextStartTime += audioBuffer.duration;
                        sources.add(source);
                    }
                },
                onerror: (e: ErrorEvent) => {
                    console.error('Live session error:', e);
                    setStatus('error');
                    handleStop();
                },
                onclose: () => {
                    handleStop();
                },
            }, personalityPrompt);

        } catch (err) {
            console.error("Failed to get media devices or connect:", err);
            setStatus('error');
        }
    };
    
    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcripts]);

    useEffect(() => {
        return () => {
            handleStop();
        };
    }, [handleStop]);


    return (
        <div className="flex flex-col flex-grow bg-black/10 items-center justify-between p-4">
            <main className="w-full max-w-2xl flex-grow overflow-y-auto space-y-4 pr-2">
                {transcripts.map((msg, index) => (
                    <div key={index} className={`flex w-full animate-fade-in ${msg.sender === Sender.User ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex items-end gap-3 max-w-xl ${msg.sender === Sender.User ? 'flex-row-reverse' : 'flex-row'}`}>
                            {msg.sender === Sender.Bot ? <AiriChanAvatar isSpeaking={isAiriSpeaking} /> : (
                                <div className="w-12 h-12 rounded-full flex-shrink-0 bg-airi-violet flex items-center justify-center font-bold text-airi-text/70 shadow-md">
                                    S
                                </div>
                            )}
                            <div className={`px-4 py-2 rounded-xl ${msg.sender === Sender.User ? 'bg-airi-violet/80 text-airi-text rounded-br-none' : 'bg-airi-pink/90 text-airi-text rounded-bl-none'}`}>
                                <p className="text-sm">{msg.text}</p>
                            </div>
                        </div>
                    </div>
                ))}
                 <div ref={transcriptEndRef} />
            </main>

            <footer className="w-full max-w-2xl text-center p-4">
                <div className="flex flex-col items-center justify-center gap-4">
                    {status === 'connected' && isAiriSpeaking && (
                         <p className="text-sm text-airi-pink animate-pulse">{t.live.AiriIsSpeaking}</p>
                    )}
                     <p className="text-lg font-semibold text-white/80 h-8">{getStatusText()}</p>
                    <button
                        onClick={status === 'connected' ? handleStop : handleStart}
                        disabled={status === 'connecting'}
                        className={`w-20 h-20 rounded-full text-white flex items-center justify-center transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-4 disabled:opacity-50 disabled:cursor-wait
                            ${status === 'connected' ? 'bg-red-500/80 hover:bg-red-500 ring-red-500/50' : 'bg-airi-pink-dark hover:bg-airi-pink ring-airi-pink/50'}`}
                    >
                        {status === 'connected' ? <MicrophoneOffIcon className="w-8 h-8"/> : <MicrophoneIcon className="w-8 h-8" />}
                    </button>
                </div>
            </footer>
        </div>
    );
};

export default Live;
