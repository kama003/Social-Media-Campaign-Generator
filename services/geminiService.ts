import { GoogleGenAI, Type, Chat } from '@google/genai';
import { PlatformCampaign } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCampaignContent = async (prompt: string): Promise<{ facebook: PlatformCampaign; instagram: PlatformCampaign; }> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: `Based on the following product description, generate a social media campaign for Facebook and Instagram.
For each platform, provide one compelling headline and one body copy.
The tone should be engaging and persuasive.
Return ONLY the JSON object.

Product Description:
---
${prompt}
---
`,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        facebook: {
                            type: Type.OBJECT,
                            properties: {
                                headline: { type: Type.STRING },
                                body: { type: Type.STRING }
                            },
                            required: ['headline', 'body']
                        },
                        instagram: {
                            type: Type.OBJECT,
                            properties: {
                                headline: { type: Type.STRING },
                                body: { type: Type.STRING }
                            },
                            required: ['headline', 'body']
                        }
                    },
                    required: ['facebook', 'instagram']
                }
            }
        });

        const jsonString = response.text.trim();
        return JSON.parse(jsonString);

    } catch (error) {
        console.error("Error generating campaign content:", error);
        throw new Error("Failed to generate campaign content.");
    }
};

export const generateCampaignImage = async (prompt: string, style: string, aspectRatio: string): Promise<string> => {
    try {
        const imagePrompt = `A stunning, high-quality, ${style.toLowerCase()} marketing image for a social media campaign about: ${prompt}. The image should be eye-catching and professional.`;

        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: imagePrompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: aspectRatio,
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        }
        throw new Error("No image was generated.");

    } catch (error) {
        console.error("Error generating campaign image:", error);
        throw new Error("Failed to generate campaign image.");
    }
};

export const initializeChat = (): Chat => {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'You are a helpful and friendly marketing assistant. You answer questions about marketing, social media, and campaign strategy.',
        },
    });
};

export const sendMessageToBot = async (chat: Chat, message: string): Promise<string> => {
    try {
        const response = await chat.sendMessage({ message });
        return response.text;
    } catch (error) {
        console.error("Error sending message to bot:", error);
        throw new Error("Failed to get a response from the bot.");
    }
}