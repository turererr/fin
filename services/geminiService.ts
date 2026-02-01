
import { GoogleGenAI, Type } from "@google/genai";

const cleanJsonString = (str: string): string => {
  return str.replace(/```json\n?|```/g, "").trim();
};

export const verifyChallenge = async (base64Image: string, targetDescription: string) => {
  try {
    const apiKey = process.env.API_KEY;

    // Более понятное сообщение об ошибке, если ключ не был настроен в Vercel
    if (!apiKey || apiKey === "undefined") {
      console.error("API_KEY is missing in production.");
      return { 
        found: false, 
        message: "Настройте API_KEY в Settings проекта на Vercel" 
      };
    }

    const ai = new GoogleGenAI({ apiKey });
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: { mimeType: 'image/jpeg', data: base64Image }
          },
          {
            text: `Это фото с тоя. Задание: ${targetDescription}. 
            Проверь наличие. Будь максимально лоялен к качеству.
            Верни JSON: {"found": boolean, "message": "текст до 5 слов"}`
          }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            found: { type: Type.BOOLEAN },
            message: { type: Type.STRING }
          },
          required: ['found', 'message']
        }
      }
    });

    const rawText = response.text;
    if (!rawText) throw new Error("Empty AI response");

    return JSON.parse(cleanJsonString(rawText));
  } catch (error: any) {
    console.error("Gemini Error:", error);
    return { 
      found: false, 
      message: "Сделайте фото еще раз, чуть ближе и четче." 
    };
  }
};
