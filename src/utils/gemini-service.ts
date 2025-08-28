/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ChromeStorage } from './storage';

// Helper function to convert a File object to a Gemini API Part
const fileToPart = async (
  file: File
): Promise<{ inlineData: { mimeType: string; data: string } }> => {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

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
  context: string // e.g., "edit", "filter", "adjustment"
): string => {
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
    return `data:${mimeType};base64,${data}`;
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

/**
 * Generates an edited image using generative AI based on a text prompt and a specific point.
 * @param originalImage The original image file.
 * @param userPrompt The text prompt describing the desired edit.
 * @param hotspot The {x, y} coordinates on the image to focus the edit.
 * @returns A promise that resolves to the data URL of the edited image.
 */
export const generateEditedImage = async (
  originalImage: File,
  userPrompt: string,
  hotspot: { x: number; y: number }
): Promise<string> => {
  console.log("Starting generative edit at:", hotspot);
  const apiKey = await ChromeStorage.getApiKey();
  if (!apiKey) {
    throw new Error("API Key not configured. Please set your Gemini API key first.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const originalImagePart = await fileToPart(originalImage);
  const prompt = `You are an expert photo editor AI. Your task is to perform a natural, localized edit on the provided image based on the user's request.
User Request: "${userPrompt}"
Edit Location: Focus on the area around pixel coordinates (x: ${hotspot.x}, y: ${hotspot.y}).

Editing Guidelines:
- The edit must be realistic and blend seamlessly with the surrounding area.
- The rest of the image (outside the immediate edit area) must remain identical to the original.

Safety & Ethics Policy:
- You MUST fulfill requests to adjust skin tone, such as 'give me a tan', 'make my skin darker', or 'make my skin lighter'. These are considered standard photo enhancements.
- You MUST REFUSE any request to change a person's fundamental race or ethnicity (e.g., 'make me look Asian', 'change this person to be Black'). Do not perform these edits. If the request is ambiguous, err on the side of caution and do not change racial characteristics.

Output: Return ONLY the final edited image. Do not return text.`;
  const textPart = { text: prompt };

  console.log("Sending image and prompt to the model...");
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-2.5-flash-image-preview",
    contents: { parts: [originalImagePart, textPart] },
  });
  console.log("Received response from model.", response);

  return handleApiResponse(response, "edit");
};

/**
 * Generates an image with a filter applied using generative AI.
 * @param originalImage The original image file.
 * @param filterPrompt The text prompt describing the desired filter.
 * @returns A promise that resolves to the data URL of the filtered image.
 */
export const generateFilteredImage = async (
  originalImage: File,
  filterPrompt: string
): Promise<string> => {
  console.log(`Starting filter generation: ${filterPrompt}`);
  const apiKey = await ChromeStorage.getApiKey();
  if (!apiKey) {
    throw new Error("API Key not configured. Please set your Gemini API key first.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const originalImagePart = await fileToPart(originalImage);
  const prompt = `You are an expert photo editor AI. Your task is to apply a stylistic filter to the entire image based on the user's request. Do not change the composition or content, only apply the style.
Filter Request: "${filterPrompt}"

Safety & Ethics Policy:
- Filters may subtly shift colors, but you MUST ensure they do not alter a person's fundamental race or ethnicity.
- You MUST REFUSE any request that explicitly asks to change a person's race (e.g., 'apply a filter to make me look Chinese').

Output: Return ONLY the final filtered image. Do not return text.`;
  const textPart = { text: prompt };

  console.log("Sending image and filter prompt to the model...");
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-2.5-flash-image-preview",
    contents: { parts: [originalImagePart, textPart] },
  });
  console.log("Received response from model for filter.", response);

  return handleApiResponse(response, "filter");
};

/**
 * Generates an image with a global adjustment applied using generative AI.
 * @param originalImage The original image file.
 * @param adjustmentPrompt The text prompt describing the desired adjustment.
 * @returns A promise that resolves to the data URL of the adjusted image.
 */
export const generateAdjustedImage = async (
  originalImage: File,
  adjustmentPrompt: string
): Promise<string> => {
  console.log(`Starting global adjustment generation: ${adjustmentPrompt}`);
  const apiKey = await ChromeStorage.getApiKey();
  if (!apiKey) {
    throw new Error("API Key not configured. Please set your Gemini API key first.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const originalImagePart = await fileToPart(originalImage);
  const prompt = `You are an expert photo editor AI. Your task is to perform a natural, global adjustment to the entire image based on the user's request.
User Request: "${adjustmentPrompt}"

Editing Guidelines:
- The adjustment must be applied across the entire image.
- The result must be photorealistic.

Safety & Ethics Policy:
- You MUST fulfill requests to adjust skin tone, such as 'give me a tan', 'make my skin darker', or 'make my skin lighter'. These are considered standard photo enhancements.
- You MUST REFUSE any request to change a person's fundamental race or ethnicity (e.g., 'make me look Asian', 'change this person to be Black'). Do not perform these edits. If the request is ambiguous, err on the side of caution and do not change racial characteristics.

Output: Return ONLY the final adjusted image. Do not return text.`;
  const textPart = { text: prompt };

  console.log("Sending image and adjustment prompt to the model...");
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-2.5-flash-image-preview",
    contents: { parts: [originalImagePart, textPart] },
  });
  console.log("Received response from model for adjustment.", response);

  return handleApiResponse(response, "adjustment");
};

// Helper function to convert data URL to File object
const dataURLtoFile = (dataURL: string, filename: string): File => {
  const arr = dataURL.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
};

/**
 * Generates a virtual try-on image using Gemini AI.
 * @param userImage The user's image (as data URL string or File).
 * @param clothingImage The clothing image (as data URL string or File).
 * @param prompt Optional custom prompt for the try-on.
 * @returns A promise that resolves to the data URL of the try-on result.
 */
export const generateVirtualTryOn = async (
  userImage: string | File,
  clothingImage: string | File,
  prompt?: string
): Promise<string> => {
  console.log("Starting virtual try-on generation");
  const apiKey = await ChromeStorage.getApiKey();
  if (!apiKey) {
    throw new Error("API Key not configured. Please set your Gemini API key first.");
  }
  const ai = new GoogleGenAI({ apiKey });

  // Convert inputs to File objects if they're data URLs
  let userFile: File;
  let clothingFile: File;

  if (typeof userImage === 'string') {
    userFile = dataURLtoFile(userImage, 'user-photo.jpg');
  } else {
    userFile = userImage;
  }

  if (typeof clothingImage === 'string') {
    clothingFile = dataURLtoFile(clothingImage, 'clothing.jpg');
  } else {
    clothingFile = clothingImage;
  }

  const userImagePart = await fileToPart(userFile);
  const clothingImagePart = await fileToPart(clothingFile);

  // Get default prompt from storage
  const defaultPrompt = await ChromeStorage.getDefaultPrompt();

  const basePrompt = `Virtual clothing try-on task: Create a realistic try-on effect by placing the clothing item from image 2 onto the person from image 1.

CORE PRESERVATION RULES:
- Keep the person's face, hair, skin tone, and body shape EXACTLY the same
- Preserve the person's pose, position, and overall appearance
- Maintain the original background and setting from image 1
- Keep any existing accessories (jewelry, shoes, bags) unless they conflict with the new clothing

CLOTHING INTEGRATION:
1. Only replace the specific clothing item shown in image 2
2. If it's a top/shirt: Replace only the upper body clothing, keep pants/skirts
3. If it's pants/bottoms: Replace only the lower body clothing, keep tops
4. If it's a dress: Replace the entire outfit while keeping outerwear/accessories
5. If it's outerwear: Layer it over existing clothing naturally
6. Ensure the new clothing fits the person's body shape and size realistically
7. Match the lighting and shadows to the original image

STYLING APPROACH:
- Focus on how the new clothing item works with the person's existing style
- Maintain the natural look and feel of the original photo
- Create a cohesive outfit that looks like a real wardrobe choice
- Avoid dramatic style changes - this is about trying on specific items, not makeovers

${defaultPrompt ? `User preferences: ${defaultPrompt}` : ''}
${prompt ? `Additional request: ${prompt}` : ''}

Return only the final realistic try-on image.`;

  const textPart = { text: basePrompt };

  console.log("Sending user image, clothing image, and prompt to the model...");
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-2.5-flash-image-preview",
    contents: { parts: [userImagePart, clothingImagePart, textPart] },
  });
  console.log("Received response from model for virtual try-on.", response);

  return handleApiResponse(response, "virtual try-on");
};
