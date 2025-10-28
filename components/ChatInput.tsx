
import React from 'react';
import { SendIcon, LoadingSpinner } from './Icons';

interface ChatInputProps {
  userInput: string;
  setUserInput: (value: string) => void;
  onSendMessage: (e: React.FormEvent) => void;
  isLoading: boolean;
  placeholder: string;
}

const ChatInput: React.FC<ChatInputProps> = ({ userInput, setUserInput, onSendMessage, isLoading, placeholder }) => {
  return (
    <form onSubmit={onSendMessage} className="flex items-center gap-3 p-4 bg-black/10 backdrop-blur-sm border-t border-white/10">
      <input
        type="text"
        value={userInput}
        onChange={(e) => setUserInput(e.target.value)}
        placeholder={placeholder}
        disabled={isLoading}
        className="flex-grow bg-white/10 border border-white/20 rounded-full py-3 px-5 text-white placeholder:text-gray-300/60 focus:outline-none focus:ring-2 focus:ring-airi-pink transition-all duration-200 disabled:opacity-50"
      />
      <button
        type="submit"
        disabled={isLoading || !userInput.trim()}
        className="bg-gradient-to-br from-airi-pink-dark to-airi-blue-dark hover:from-airi-pink hover:to-airi-blue disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-full p-3.5 transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-airi-pink"
        aria-label="Send message"
      >
        {isLoading ? <LoadingSpinner /> : <SendIcon />}
      </button>
    </form>
  );
};

export default ChatInput;
