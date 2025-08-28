import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { NanoBananaAPIRequest, NanoBananaAPIResponse } from "../types";

// Helper function to convert base64 data URL to Gemini API Part
const dataUrlToPart = (
  dataUrl: string
): { inlineData: { mimeType: string; data: string } } => {
  const arr = dataUrl.split(",");
  if (arr.length < 2) throw new Error("Invalid data URL");
  const mimeMatch = arr[0].match(/:(.*?);/);
  if (!mimeMatch || !mimeMatch[1])
    throw new Error("Could not parse MIME type from data URL");

  const mimeType = mimeMatch[1];
  const data = arr[1];
  return { inlineData: { mimeType, data } };
};

const handleApiResponse = (
  response: GenerateContentResponse,
  context: string
): NanoBananaAPIResponse => {
  // 1. Check for prompt blocking first
  if (response.promptFeedback?.blockReason) {
    const { blockReason, blockReasonMessage } = response.promptFeedback;
    const errorMessage = `Request was blocked. Reason: ${blockReason}. ${
      blockReasonMessage || ""
    }`;
    console.error(errorMessage, { response });
    throw new Error(errorMessage);
  }

  // 2. Try to find the image part
  const imagePartFromResponse = response.candidates?.[0]?.content?.parts?.find(
    (part) => part.inlineData
  );

  if (imagePartFromResponse?.inlineData) {
    const { mimeType, data } = imagePartFromResponse.inlineData;
    console.log(`Received image data (${mimeType}) for ${context}`);
    return {
      success: true,
      output_image: `data:${mimeType};base64,${data}`,
      image_url: `data:${mimeType};base64,${data}`,
    };
  }

  // 3. If no image, check for other reasons
  const finishReason = response.candidates?.[0]?.finishReason;
  if (finishReason && finishReason !== "STOP") {
    const errorMessage = `Image generation for ${context} stopped unexpectedly. Reason: ${finishReason}. This often relates to safety settings.`;
    console.error(errorMessage, { response });
    throw new Error(errorMessage);
  }

  const textFeedback = response.text?.trim();
  const errorMessage =
    `The AI model did not return an image for the ${context}. ` +
    (textFeedback
      ? `The model responded with text: "${textFeedback}"`
      : "This can happen due to safety filters or if the request is too complex. Please try rephrasing your prompt to be more direct.");

  console.error(
    `Model response did not contain an image part for ${context}.`,
    { response }
  );
  throw new Error(errorMessage);
};

export class GeminiAPI {
  private genAI: GoogleGenAI;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("API密鑰是必需的");
    }
    this.genAI = new GoogleGenAI({ apiKey });
  }

  async virtualTryOn(
    request: NanoBananaAPIRequest
  ): Promise<NanoBananaAPIResponse> {
    try {
      console.log("Starting virtual try-on generation...");

      const userImagePart = dataUrlToPart(request.user_image);
      const clothingImagePart = dataUrlToPart(request.clothing_image);

      const prompt =
        request.prompt ||
        `You are an expert fashion AI. Your task is to create a realistic virtual try-on image.

User Request: Show the person from the first image wearing the clothing item from the second image.

Guidelines:
- The result must look natural and realistic
- Maintain the person's pose, lighting, and background from the original photo
- Ensure the clothing fits naturally on the person's body
- Preserve the person's facial features and body proportions
- The clothing should appear as if it was naturally worn by the person

Safety & Ethics Policy:
- Only modify the clothing, do not alter the person's fundamental appearance
- Maintain realistic proportions and natural lighting

Output: Return ONLY the final try-on image. Do not return text.`;

      const textPart = { text: prompt };

      console.log("Sending images and prompt to Gemini 2.5 Flash Image...");
      const response: GenerateContentResponse =
        await this.genAI.models.generateContent({
          model: "gemini-2.5-flash-image-preview",
          contents: { parts: [userImagePart, clothingImagePart, textPart] },
        });
      console.log("Received response from model.", response);

      return handleApiResponse(response, "virtual try-on");
    } catch (error) {
      console.error("Gemini API錯誤:", error);
      throw error;
    }
  }

  static async validateApiKey(apiKey: string): Promise<boolean> {
    try {
      // Try to list models to validate the API key
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
      );
      return response.ok;
    } catch {
      return false;
    }
  }
}

export async function imageUrlToBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`無法獲取圖片: ${response.status}`);
    }

    const blob = await response.blob();

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("無法轉換圖片格式"));
        }
      };
      reader.onerror = () => reject(new Error("讀取圖片失敗"));
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("圖片轉換錯誤:", error);
    throw error;
  }
}

export function validateImageFormat(dataUrl: string): boolean {
  const supportedFormats = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
  ];
  return supportedFormats.some((format) =>
    dataUrl.startsWith(`data:${format}`)
  );
}

export function compressImage(
  dataUrl: string,
  quality: number = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      // 設置最大尺寸
      const maxWidth = 1024;
      const maxHeight = 1024;

      let { width, height } = img;

      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
      }

      canvas.width = width;
      canvas.height = height;

      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedDataUrl);
      } else {
        reject(new Error("無法創建canvas上下文"));
      }
    };

    img.onerror = () => reject(new Error("圖片加載失敗"));
    img.src = dataUrl;
  });
}
