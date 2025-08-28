import { ChromeStorage, StorageQuotaManager } from "./utils/storage";
import { generateVirtualTryOn } from "./utils/gemini-service";
import { ChromeMessage, APIResponse, NanoBananaAPIResponse } from "./types";

// 按照Chrome官方範例的簡單寫法
console.log('Background script starting...');

// 在擴展安裝時創建context menu
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extension installed, creating context menu...');
  
  chrome.contextMenus.create({
    id: "virtualTryOn",
    title: "🍌 Virtual Try-On",
    contexts: ["image"],
    documentUrlPatterns: ["https://*/*", "http://*/*"]
  });
  
  console.log('Context menu created');
});

// 監聽context menu點擊
chrome.contextMenus.onClicked.addListener(async (info: chrome.contextMenus.OnClickData, tab?: chrome.tabs.Tab) => {
  console.log('Context menu clicked:', info.menuItemId);
  
  if (info.menuItemId === "virtualTryOn" && tab?.id && info.srcUrl) {
    await handleContextMenuClick(info, tab.id);
  }
});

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
    console.error("處理右鍵菜單點擊錯誤:", error);
    chrome.tabs.sendMessage(tabId, {
      action: "showError",
      message: "Error processing request",
    });
  }
}

// 處理來自popup和content script的消息
chrome.runtime.onMessage.addListener((message: ChromeMessage, sender, sendResponse) => {
  console.log('Received message:', message);
  handleMessage(message, sender, sendResponse);
  return true; // 保持消息通道開放
});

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
        const clothingImageData = message.clothingImage || message.clothingImageUrl;
        if (!clothingImageData) {
          throw new Error("Missing clothing image data");
        }
        const result = await processVirtualTryOn(
          message.userPhoto,
          clothingImageData,
          message.customPrompt
        );
        sendResponse({ success: true, result });
        break;

      default:
        sendResponse({ success: false, error: "未知的消息類型" });
    }
  } catch (error) {
    console.error("處理消息錯誤:", error);
    
    // 處理API錯誤，提供更友好的錯誤訊息
    let errorMessage = "未知錯誤";
    if (error instanceof Error) {
      try {
        const errorData = JSON.parse(error.message);
        if (errorData.error?.code === 429) {
          errorMessage = "🚫 API配額已用完\n\n" +
            "免費版Gemini API配額已達上限。\n" +
            "請稍後再試或升級您的方案。\n\n" +
            "💡 建議解決方案：\n" +
            "• 等待 36 秒後重試\n" +
            "• 明天再使用（每日配額會重置）\n" +
            "• 前往 Google AI Studio 升級方案";
        } else if (errorData.error?.code === 400) {
          errorMessage = "❌ 請求格式錯誤\n\n請檢查圖片格式和API密鑰是否正確";
        } else if (errorData.error?.code === 401) {
          errorMessage = "🔑 API密鑰無效\n\n請檢查您的Gemini API密鑰是否正確";
        } else {
          errorMessage = `⚠️ API錯誤 (${errorData.error?.code || 'Unknown'})\n\n${errorData.error?.message || error.message}`;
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
  customPrompt?: string
): Promise<NanoBananaAPIResponse> {
  let clothingImageBase64: string;
  
  // Check if it's already base64 or a URL
  if (clothingImage.startsWith('data:')) {
    clothingImageBase64 = clothingImage;
  } else {
    // It's a URL, convert to base64
    clothingImageBase64 = await imageUrlToBase64(clothingImage);
  }
  
  const resultImageUrl = await generateVirtualTryOn(userPhoto, clothingImageBase64, customPrompt);

  // 更新使用統計
  await ChromeStorage.setSettings({
    lastUsed: Date.now(),
  });

  return {
    success: true,
    output_image: resultImageUrl,
    image_url: resultImageUrl,
  };
}

// 在background script中處理跨域圖片轉換
async function imageUrlToBase64(url: string): Promise<string> {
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

// 設置存儲清理
chrome.alarms.create("storageCleanup", {
  delayInMinutes: 1,
  periodInMinutes: 24 * 60,
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "storageCleanup") {
    const isNearLimit = await StorageQuotaManager.isNearLimit(80);
    if (isNearLimit) {
      await StorageQuotaManager.cleanup();
      console.log("執行了存儲清理");
    }
  }
});

console.log('Background script setup complete');
