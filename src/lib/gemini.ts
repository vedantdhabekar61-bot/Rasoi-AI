import { GoogleGenAI, Type } from "@google/genai";
import { SuggestionResponse, Recipe } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getDishSuggestions(ingredients: string[], imageData?: string): Promise<SuggestionResponse> {
  const prompt = `You are a helpful Indian house cook. Based on these ingredients: ${ingredients.join(", ")}, suggest 3 popular Indian dishes. 
  The response should be in a JSON format. 
  - English name: 'name'
  - Hindi name: 'hindiName'
  - Hinglish description: 'description' (Use a natural mix of Hindi and English, e.g., "Ye dish bahut tasty aur easy hai, paneer ke saath perfect match.") 
  Make sure the results feel authentic to Indian kitchens.`;

  const parts: any[] = [{ text: prompt }];
  if (imageData) {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: imageData.split(',')[1] || imageData
      }
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash", // Using gemini-2.0-flash for high stability
      contents: [{ role: "user", parts }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dishes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                  hindiName: { type: Type.STRING }
                },
                required: ["name", "description", "hindiName"]
              }
            }
          },
          required: ["dishes"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    return JSON.parse(text) as SuggestionResponse;
  } catch (error) {
    console.error("Gemini Error (Suggestions):", error);
    throw error;
  }
}

export async function getFullRecipe(dishName: string): Promise<Recipe> {
  const prompt = `Provide a simple recipe for "${dishName}" for an Indian household. 
  Keep it strictly under 6 steps. 
  CRITICAL: Use a mix of Hindi and English (Hinglish). 
  Example step: "Sabse pehle kadhai mein tel garam karein aur usme jeera dalein."
  Ingredients should also be in Hinglish or bilingual.
  Also provide an optimized YouTube search query like "how to make ${dishName} recipe in hindi" to find a helpful video.
  Respond in JSON format.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            hindiName: { type: Type.STRING },
            ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
            steps: { type: Type.ARRAY, items: { type: Type.STRING } },
            videoSearchQuery: { type: Type.STRING }
          },
          required: ["name", "hindiName", "ingredients", "steps", "videoSearchQuery"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    return JSON.parse(text) as Recipe;
  } catch (error) {
    console.error("Gemini Error (Recipe):", error);
    throw error;
  }
}
