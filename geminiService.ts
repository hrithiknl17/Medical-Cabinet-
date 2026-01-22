
import { GoogleGenAI, Type } from "@google/genai";
import { Medicine, Prescription, MedicalRecord } from "./types";

/**
 * Scans an image of medicine packaging to extract relevant information.
 */
export const scanMedicineImage = async (base64Image: string): Promise<Partial<Medicine>> => {
  // Create a fresh instance right before making an API call to ensure it always uses the most up-to-date API key.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
        { text: 'Extract medicine information from this image. Provide the medicine name, expiry date in YYYY-MM-DD format, uses/indications, dosage information, general category (e.g., Painkiller, Allergy, Cold), and estimated quantity/unit if visible.' }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          expiryDate: { type: Type.STRING, description: 'Format: YYYY-MM-DD' },
          indications: { type: Type.STRING },
          dosage: { type: Type.STRING },
          category: { type: Type.STRING },
          quantity: { type: Type.NUMBER },
          unit: { type: Type.STRING, description: 'e.g., tablets, capsules, ml' }
        },
        required: ['name', 'expiryDate']
      }
    }
  });

  try {
    const text = response.text || "";
    return text ? JSON.parse(text) : {};
  } catch (e) {
    console.error("Failed to parse medicine scan result", e);
    return {};
  }
};

/**
 * Scans a prescription image to extract issuance date, doctor, and prescribed medicines.
 */
export const scanPrescriptionImage = async (base64Image: string): Promise<Partial<Prescription>> => {
  // Create a fresh instance right before making an API call to ensure it always uses the most up-to-date API key.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
        { text: 'Extract prescription information from this image. Provide the date (YYYY-MM-DD), doctor name, and a list of prescribed medicines with their dosages.' }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING },
          doctorName: { type: Type.STRING },
          medicines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                dosage: { type: Type.STRING }
              }
            }
          }
        }
      }
    }
  });

  try {
    const text = response.text || "";
    return text ? JSON.parse(text) : {};
  } catch (e) {
    console.error("Failed to parse prescription scan result", e);
    return {};
  }
};

/**
 * Scans a medical record/hospital report image for diagnosis and doctor notes.
 */
export const scanMedicalRecordImage = async (base64Image: string): Promise<Partial<MedicalRecord>> => {
  // Create a fresh instance right before making an API call to ensure it always uses the most up-to-date API key.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
        { text: 'Extract medical record information. Provide the date (YYYY-MM-DD), doctor name, hospital/clinic name, diagnosis, and doctor notes/recommendations.' }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING },
          doctorName: { type: Type.STRING },
          hospitalName: { type: Type.STRING },
          diagnosis: { type: Type.STRING },
          notes: { type: Type.STRING }
        }
      }
    }
  });

  try {
    const text = response.text || "";
    return text ? JSON.parse(text) : {};
  } catch (e) {
    console.error("Failed to parse medical record scan result", e);
    return {};
  }
};

/**
 * Chat with the AI assistant about health concerns, utilizing history and the cabinet as context.
 */
export const chatWithAssistant = async (
  message: string, 
  history: {role: 'user' | 'assistant', content: string}[], 
  cabinet: Medicine[]
) => {
  // Create a fresh instance right before making an API call to ensure it always uses the most up-to-date API key.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const systemInstruction = `
    You are a friendly and helpful medical assistant. 
    Current user's medicine cabinet: ${JSON.stringify(cabinet.map(m => ({
      name: m.name,
      expiryDate: m.expiryDate,
      indications: m.indications,
      dosage: m.dosage,
      quantity: m.quantity,
      unit: m.unit,
      category: m.category
    })))}
    
    Rules:
    1. ALWAYS start with the disclaimer: "This is not medical advice. Consult a doctor for serious conditions."
    2. Only suggest medicines from the user's cabinet that match their symptoms and are NOT expired.
    3. If a medicine is low in stock, mention it to the user.
    4. If you suggest a medicine, mention its name, dosage from the record, and when it expires.
    5. Ask clarifying questions about symptom severity and duration.
    6. Advise seeing a doctor if symptoms sound serious (e.g., chest pain, high fever for days).
    7. Maintain a supportive and empathetic tone.
  `;

  // Standard chat implementation from the provided guidelines
  const chat = ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction,
    },
    // Populate chat history to maintain conversation state
    history: history.map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }]
    }))
  });

  const response = await chat.sendMessage({ message });
  return response.text || "";
};

/**
 * Generates a cinematic medical animation video using Veo.
 */
export const generateHealthVideo = async (
  base64Image: string,
  prompt: string,
  aspectRatio: '16:9' | '9:16' = '16:9'
): Promise<string> => {
  // Create a fresh instance for Veo to use latest API Key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt || 'Animate this medical visualization gracefully with soft focus and medical laboratory lighting.',
      image: {
        imageBytes: base64Image,
        mimeType: 'image/jpeg',
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
      }
    });

    while (!operation.done) {
      // Poll every 10 seconds as per Veo video generation documentation
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed: No download link returned.");

    // Fetch MP4 bytes using the current API key from the environment
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error: any) {
    // If the request fails with an error message containing "Requested entity was not found.", reset key selection state
    if (error?.message?.includes("Requested entity was not found")) {
      throw new Error("API_KEY_ERROR");
    }
    throw error;
  }
};
