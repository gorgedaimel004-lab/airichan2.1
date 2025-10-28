
import React, { useState } from 'react';
import { generateAnimeImage } from '../services/gemini';
import { ANIME_STYLES, AnimeStyle, AnimeStyleKey } from '../types';
import { translations, Language } from '../i18n';
import { ImageIcon, LoadingSpinner, DownloadIcon, ArrowRightIcon, SparklesIcon } from './Icons';

interface ImageStylerProps {
    lang: Language;
    t: (typeof translations)[Language];
}

const ImageStyler: React.FC<ImageStylerProps> = ({ t }) => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [originalImage, setOriginalImage] = useState<string | null>(null);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [selectedStyle, setSelectedStyle] = useState<AnimeStyle>(ANIME_STYLES[0]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const processFile = (file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            setSelectedFile(file);
            setOriginalImage(reader.result as string);
            setGeneratedImage(null);
            setError(null);
        };
        reader.readAsDataURL(file);
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            processFile(file);
        }
    };

    const handleDrop = (event: React.DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        event.stopPropagation();
        const file = event.dataTransfer.files?.[0];
        if (file && file.type.startsWith('image/')) {
            processFile(file);
        }
    };

    const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        event.stopPropagation();
    };

    const handleConvert = async () => {
        if (!selectedFile || !originalImage) return;

        setIsLoading(true);
        setError(null);
        setGeneratedImage(null);
        
        try {
            const base64Data = originalImage.split(',')[1];
            const resultBase64 = await generateAnimeImage(base64Data, selectedFile.type, selectedStyle.prompt);
            setGeneratedImage(`data:image/jpeg;base64,${resultBase64}`);
        } catch (e) {
            console.error("Image generation failed:", e);
            setError(t.imageStyler.error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="flex-grow overflow-y-auto p-4 md:p-8 space-y-8 bg-black/10">
            <div className="text-center animate-fade-in">
                <h2 className="text-2xl font-bold text-white/90">{t.imageStyler.title}</h2>
            </div>
            
            {!originalImage && (
                <div className="max-w-xl mx-auto animate-fade-in" style={{animationDelay: '0.2s'}}>
                    <label 
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        className="relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-airi-pink/50 rounded-lg cursor-pointer bg-white/5 hover:bg-white/10 transition-colors"
                    >
                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-white/70">
                            <ImageIcon />
                            <p className="mb-2 text-sm font-semibold">{t.imageStyler.uploadPrompt}</p>
                            <p className="text-xs">{t.imageStyler.uploadSubprompt}</p>
                            <p className="mt-2 text-xs text-white/50">{t.imageStyler.supportedFormats}</p>
                        </div>
                        <input id="dropzone-file" type="file" className="sr-only" accept="image/png, image/jpeg, image/webp" onChange={handleFileChange} />
                    </label>
                </div>
            )}
            
            {originalImage && (
                <div className="space-y-6 animate-fade-in">
                    <div>
                        <h3 className="text-lg font-semibold mb-3 text-white/80">{t.imageStyler.selectStyle}</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                            {ANIME_STYLES.map(style => (
                                <button
                                    key={style.key}
                                    onClick={() => setSelectedStyle(style)}
                                    className={`p-3 border-2 rounded-lg text-left transition-all duration-200 transform hover:-translate-y-1 ${selectedStyle.key === style.key ? 'border-airi-pink bg-airi-pink/20 shadow-lg scale-105' : 'border-white/10 bg-white/5 hover:border-airi-pink/50'}`}
                                >
                                    <p className="font-bold text-sm text-white">{t.imageStyler.styles[style.key as AnimeStyleKey].name}</p>
                                    <p className="text-xs text-white/60 mt-1">{t.imageStyler.styles[style.key as AnimeStyleKey].description}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                     <div className="flex justify-center">
                        <button
                            onClick={handleConvert}
                            disabled={isLoading}
                            className="inline-flex items-center justify-center px-8 py-3 font-bold text-white bg-gradient-to-r from-airi-pink-dark to-airi-blue-dark rounded-full hover:from-airi-pink hover:to-airi-blue disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-airi-pink-light/10 focus:ring-pink-500"
                        >
                            {isLoading ? (
                                <>
                                    <LoadingSpinner />
                                    <span className="ml-2">{t.imageStyler.convertingButton}</span>
                                </>
                            ) : (
                                <>
                                    <SparklesIcon />
                                    <span className="ml-2">{t.imageStyler.convertButton}</span>
                                </>
                            )}
                        </button>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 items-center relative">
                        {/* Original Image */}
                        <div className="text-center p-4 border border-white/10 rounded-lg bg-white/5">
                            <h4 className="font-bold mb-2 text-white/70">{t.imageStyler.original}</h4>
                            <img src={originalImage} alt="Original" className="rounded-lg max-h-96 mx-auto shadow-lg" />
                             <label className="inline-block mt-4 text-sm text-airi-pink/80 hover:text-airi-pink cursor-pointer font-semibold">
                                {t.imageStyler.uploadPrompt}
                                <input type="file" className="sr-only" accept="image/png, image/jpeg, image/webp" onChange={handleFileChange} />
                            </label>
                        </div>
                        
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:flex items-center justify-center bg-white/10 p-2 rounded-full">
                            <ArrowRightIcon />
                        </div>

                        {/* Generated Image */}
                        <div className="text-center p-4 border border-white/10 rounded-lg bg-white/5 min-h-[440px] flex flex-col justify-center items-center">
                            <h4 className="font-bold mb-2 text-white/70">{t.imageStyler.result}</h4>
                            {isLoading && <LoadingSpinner className="h-10 w-10 text-airi-pink" />}
                            {error && <p className="text-red-400">{error}</p>}
                            {generatedImage && (
                                <>
                                    <img src={generatedImage} alt="Generated Anime Style" className="rounded-lg max-h-96 mx-auto shadow-lg" />
                                    <a
                                        href={generatedImage}
                                        download={`airi-chan-style-${selectedStyle.key}.jpg`}
                                        className="inline-flex items-center mt-4 px-4 py-2 text-sm font-medium text-white bg-airi-violet-dark/80 border border-transparent rounded-full hover:bg-airi-violet-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500 transition-colors"
                                    >
                                        <DownloadIcon />
                                        <span className="ml-2">{t.imageStyler.downloadButton}</span>
                                    </a>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}

export default ImageStyler;
