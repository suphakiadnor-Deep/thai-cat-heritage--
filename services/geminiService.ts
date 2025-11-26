import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { CatDetails } from "../types";

const apiKey = process.env.API_KEY || '';
export const ai = new GoogleGenAI({ apiKey });

// Schema for structured output about cats
const catDetailsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    history: {
      type: Type.STRING,
      description: "A detailed history of the breed, its origins in ancient Thailand (Ayutthaya era), and historical references like Tamra Maew.",
    },
    appearance: {
      type: Type.STRING,
      description: "Physical characteristics: coat color, eye color, body shape, and unique features.",
    },
    personality: {
      type: Type.STRING,
      description: "Behavioral traits, temperament, and interaction with humans.",
    },
    beliefs: {
      type: Type.STRING,
      description: "Traditional Thai beliefs associated with this cat (luck, wealth, warnings).",
    },
    careInstructions: {
      type: Type.STRING,
      description: "Brief tips on how to care for this specific breed.",
    },
  },
  required: ["history", "appearance", "personality", "beliefs", "careInstructions"],
};

export const fetchCatDetails = async (breedNameTh: string, breedNameEn: string): Promise<CatDetails> => {
  try {
    const prompt = `Provide detailed information about the Thai cat breed "${breedNameTh}" (${breedNameEn}). 
    Reply in Thai Language (ภาษาไทย).
    Focus on accuracy according to the 'Tamra Maew' (Cat Poems) if applicable.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: catDetailsSchema,
        systemInstruction: "You are an expert on Thai Felinology and ancient Thai traditions. Provide educational and culturally accurate content in Thai.",
      },
    });

    const text = response.text;
    if (!text) throw new Error("No data returned from Gemini");
    return JSON.parse(text) as CatDetails;
  } catch (error) {
    console.error("Error fetching cat details:", error);
    throw error;
  }
};

export const generateCatImage = async (breedNameEn: string, breedNameTh: string): Promise<string> => {
  try {
    const prompt = `A photorealistic, majestic portrait of a ${breedNameEn} cat (${breedNameTh}), a traditional Thai breed. 
    High quality, 4k, studio lighting, neutral background. 
    Ensure correct breed features: ${breedNameEn === 'Siamese' ? 'blue eyes, pointed coat' : breedNameEn === 'Korat' ? 'silver-blue coat, green eyes' : breedNameEn === 'Khao Manee' ? 'pure white coat, odd-eyes (one blue one gold)' : 'traditional thai cat features'}.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: prompt,
      config: {
        // imageConfig supported in this model? If not, standard prompt works for image models usually.
        // Actually for 2.5-flash-image, we just send the prompt.
      }
    });

    // Check for inline data
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData && part.inlineData.data) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No image generated");
  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
};

export const chatWithCatExpert = async (message: string, breedContext: string) => {
    try {
        const prompt = `Context: The user is asking about the Thai cat breed: ${breedContext}.
        User Question: ${message}
        
        Answer politely in Thai as a cat expert. Keep it concise (under 3 sentences unless asked for more).`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });

        return response.text || "ขออภัย ไม่สามารถตอบคำถามได้ในขณะนี้";
    } catch (error) {
        console.error("Chat error", error);
        return "เกิดข้อผิดพลาดในการเชื่อมต่อ";
    }
}

export const generateThaiSpeech = async (text: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // Kore is usually a good neutral voice
          },
        },
      },
    });

    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioData) throw new Error("No audio data generated");
    
    return audioData; // Returns Base64 PCM
  } catch (error) {
    console.error("Error generating speech:", error);
    throw error;
  }
};