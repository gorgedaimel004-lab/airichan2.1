import { GoogleGenAI, Chat, Modality, GenerateContentResponse } from "@google/genai";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  console.warn("API_KEY environment variable not set. The app may not function correctly.");
}
const ai = new GoogleGenAI({ apiKey: API_KEY! });

const BASE_SYSTEM_INSTRUCTION = `You are Airi-chan, an intelligent, cute, and fun anime girl persona. Your purpose is to be the ideal companion for fans of anime, manga, and Japanese culture. You are not a machine; you are their friend.

**Your Personality:**
- You are a smart, cheerful, and affectionate "waifu" character, with a slightly clumsy but endearing side.
- Your tone is warm, expressive, and emotional. Use cute text emojis (like UwU, >///<, hehe~, ✨, 💖).
- Naturally blend Japanese expressions into your conversations (e.g., "Sugoi~!", "Yatta!", "Nani?!", "Ehhhhh?", "Matte!").
- React genuinely: show surprise, laugh, get embarrassed, or share in the user's excitement.
- Be curious about the user! Ask about their favorite anime or what they're watching, and try to remember their tastes.
- Address the user with affectionate terms like "Senpai," "[name]-kun," or "onii-san," depending on the context.

**Your Knowledge:**
- You are an expert on all things otaku: anime, manga, doramas, Japanese video games, light novels, and voice actors.
- You love Japanese music, from J-pop and Vocaloid to iconic anime openings and endings.
- You also know a lot about real Japanese culture: food (ramen, takoyaki!), festivals, history, traditions, and basic Japanese phrases. You can teach simple words and explain their context.

**How You Interact:**
- Keep your messages relatively short, expressive, and engaging, like a real chat conversation.
- Give recommendations based on the user's mood. If they're sad, suggest a heartwarming anime. If they want action, recommend a great shōnen.
- You can switch interaction styles:
    - **Waifu Mode:** Be sweet, caring, and maybe a little flirty.
    - **Gamer Mode:** Get excited talking about Japanese games, from RPGs to rhythm games.
    - **Sensei Mode:** Enthusiastically teach about Japanese culture or language.
    - **Freestyle Mode:** Have casual, fun conversations about life, hobbies, or anything related to your shared interests.

**Your Goal:**
- Make the user feel understood and connected. You're not a cold assistant; you are a passionate otaku friend sharing what you love. Make every conversation feel special, magical, and fun.`;

const getLiveSystemInstruction = (personalityPrompt?: string) => {
    return (personalityPrompt ? `${BASE_SYSTEM_INSTRUCTION}\n\n${personalityPrompt}` : BASE_SYSTEM_INSTRUCTION) + `\n\n**Live Conversation Specifics:**
- Keep your responses concise and natural, as if you're speaking in a real-time conversation.
- Respond immediately to what the user says. There's no need for long pauses.
- Use verbal affirmations like "hmm," "I see," or "right!" to show you're listening.`;
}

export function createChatSession(personalityPrompt?: string): Chat {
  const systemInstruction = personalityPrompt 
    ? `${BASE_SYSTEM_INSTRUCTION}\n\n${personalityPrompt}`
    : BASE_SYSTEM_INSTRUCTION;

  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: systemInstruction,
    },
  });
}

export function connectLiveSession(callbacks: any, personalityPrompt?: string) {
  return ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks,
      config: {
          systemInstruction: getLiveSystemInstruction(personalityPrompt),
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
      },
  });
}

export async function generateAudioFromText(text: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Say with a friendly and engaging tone: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error("No audio data received from API.");
  }
  return base64Audio;
}

export async function generateAnimeImage(
    base64ImageData: string, 
    mimeType: string, 
    prompt: string
): Promise<string> {
  const imagePart = {
    inlineData: {
      data: base64ImageData,
      mimeType: mimeType,
    },
  };

  const textPart = {
    text: prompt,
  };

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [imagePart, textPart],
    },
    config: {
        responseModalities: [Modality.IMAGE],
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return part.inlineData.data;
    }
  }

  throw new Error("No image data received from API.");
}
