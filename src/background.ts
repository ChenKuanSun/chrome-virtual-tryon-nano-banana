import { ChromeStorage, StorageQuotaManager } from "./utils/storage";
import { generateVirtualTryOn } from "./utils/gemini-service";
import { ChromeMessage, APIResponse, NanoBananaAPIResponse } from "./types";

// Simple Chrome extension background script

// Create context menu when extension is installed
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "virtualTryOn",
    title: "Virtual Try-On",
    contexts: ["image"],
    documentUrlPatterns: ["https://*/*", "http://*/*"],
  });
});

// Listen for context menu clicks
chrome.contextMenus.onClicked.addListener(
  async (info: chrome.contextMenus.OnClickData, tab?: chrome.tabs.Tab) => {
    if (info.menuItemId === "virtualTryOn" && tab?.id && info.srcUrl) {
      await handleContextMenuClick(info, tab.id);
    }
  }
);

async function handleContextMenuClick(
  info: chrome.contextMenus.OnClickData,
  tabId: number
): Promise<void> {
  try {
    const [userPhoto, apiKey] = await Promise.all([
      ChromeStorage.getUserPhoto(),
      ChromeStorage.getApiKey(),
    ]);

    if (!userPhoto) {
      chrome.action.openPopup();
      return;
    }

    if (!apiKey) {
      chrome.tabs.sendMessage(tabId, {
        action: "showError",
        message: "Please enter your Gemini API key in extension settings",
      });
      return;
    }

    if (!info.srcUrl) {
      chrome.tabs.sendMessage(tabId, {
        action: "showError",
        message: "Unable to get image URL",
      });
      return;
    }

    chrome.tabs.sendMessage(tabId, {
      action: "startTryOn",
      clothingImageUrl: info.srcUrl,
      userPhoto,
    });
  } catch (error) {
    console.error("Context menu click error:", error);
    chrome.tabs.sendMessage(tabId, {
      action: "showError",
      message: "Error processing request",
    });
  }
}

// Handle messages from popup and content script
chrome.runtime.onMessage.addListener(
  (message: ChromeMessage, sender, sendResponse) => {
    handleMessage(message, sender, sendResponse);
    return true; // Keep message channel open
  }
);

async function handleMessage(
  message: ChromeMessage,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: APIResponse) => void
): Promise<void> {
  try {
    switch (message.action) {
      case "saveUserPhoto":
        await ChromeStorage.setUserPhoto(message.photoData);
        sendResponse({ success: true });
        break;

      case "saveApiKey":
        await ChromeStorage.setApiKey(message.apiKey);
        sendResponse({ success: true });
        break;

      case "processVirtualTryOn":
        const clothingImageData =
          message.clothingImage || message.clothingImageUrl;
        if (!clothingImageData) {
          throw new Error("Missing clothing image data");
        }
        const result = await processVirtualTryOn(
          message.userPhoto,
          clothingImageData,
          message.customPrompt,
          message.tryOnMode
        );
        sendResponse({ success: true, result });
        break;

      default:
        sendResponse({ success: false, error: "Unknown message type" });
    }
  } catch (error) {
    console.error("Message handling error:", error);

    // Handle API errors with user-friendly messages
    let errorMessage = "Unknown error";
    if (error instanceof Error) {
      try {
        const errorData = JSON.parse(error.message);
        if (errorData.error?.code === 429) {
          errorMessage =
            "🚫 API Quota Exhausted\n\n" +
            "Free Gemini API quota has reached the limit.\n" +
            "Please try again later or upgrade your plan.\n\n" +
            "💡 Suggested Solutions:\n" +
            "• Wait 36 seconds and retry\n" +
            "• Try again tomorrow (daily quota resets)\n" +
            "• Upgrade your plan at Google AI Studio";
        } else if (errorData.error?.code === 400) {
          errorMessage =
            "❌ Request Format Error\n\nPlease check if image format and API key are correct";
        } else if (errorData.error?.code === 401) {
          errorMessage =
            "🔑 Invalid API Key\n\nPlease check if your Gemini API key is correct";
        } else {
          errorMessage = `⚠️ API Error (${
            errorData.error?.code || "Unknown"
          })\n\n${errorData.error?.message || error.message}`;
        }
      } catch {
        errorMessage = error.message;
      }
    }

    sendResponse({
      success: false,
      error: errorMessage,
    });
  }
}

async function processVirtualTryOn(
  userPhoto: string,
  clothingImage: string,
  customPrompt?: string,
  tryOnMode?: string
): Promise<NanoBananaAPIResponse> {
  let clothingImageBase64: string;

  // Check if it's already base64 or a URL
  if (clothingImage.startsWith("data:")) {
    clothingImageBase64 = clothingImage;
  } else {
    // It's a URL, convert to base64
    clothingImageBase64 = await imageUrlToBase64(clothingImage);
  }

  const resultImageUrl = await generateVirtualTryOn(
    userPhoto,
    clothingImageBase64,
    customPrompt,
    tryOnMode as any
  );

  // Update usage statistics
  await ChromeStorage.setSettings({
    lastUsed: Date.now(),
  });

  return {
    success: true,
    output_image: resultImageUrl,
    image_url: resultImageUrl,
  };
}

// Handle cross-origin image conversion in background script
async function imageUrlToBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }

    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Unable to convert image format"));
        }
      };
      reader.onerror = () => reject(new Error("Failed to read image"));
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("Image conversion error:", error);
    throw error;
  }
}

// Set up storage cleanup
chrome.alarms.create("storageCleanup", {
  delayInMinutes: 1,
  periodInMinutes: 24 * 60,
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "storageCleanup") {
    const isNearLimit = await StorageQuotaManager.isNearLimit(80);
    if (isNearLimit) {
      await StorageQuotaManager.cleanup();
    }
  }
});
