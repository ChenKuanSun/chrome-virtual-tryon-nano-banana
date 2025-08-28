// 背景腳本 - 處理右鍵菜單和API調用
chrome.runtime.onInstalled.addListener(() => {
  // 創建右鍵菜單項目
  chrome.contextMenus.create({
    id: "virtualTryOn",
    title: "🍌 虛擬試穿這件衣服",
    contexts: ["image"],
    documentUrlPatterns: ["https://*/*", "http://*/*"]
  });
});

// 處理右鍵菜單點擊
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "virtualTryOn") {
    // 檢查是否有用戶照片和API密鑰
    chrome.storage.local.get(['userPhoto', 'apiKey'], (result) => {
      if (!result.userPhoto) {
        // 如果沒有用戶照片，打開popup讓用戶上傳
        chrome.action.openPopup();
        return;
      }
      
      if (!result.apiKey) {
        // 如果沒有API密鑰，提示用戶設置
        chrome.tabs.sendMessage(tab.id, {
          action: "showError",
          message: "請先在擴展設置中輸入Nano Banana API密鑰"
        });
        return;
      }
      
      // 發送消息給content script處理試穿
      chrome.tabs.sendMessage(tab.id, {
        action: "startTryOn",
        clothingImageUrl: info.srcUrl,
        userPhoto: result.userPhoto,
        apiKey: result.apiKey
      });
    });
  }
});

// 處理來自popup的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "saveUserPhoto") {
    chrome.storage.local.set({ userPhoto: message.photoData }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (message.action === "saveApiKey") {
    chrome.storage.local.set({ apiKey: message.apiKey }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (message.action === "processVirtualTryOn") {
    processVirtualTryOn(message.userPhoto, message.clothingImage, message.apiKey)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// 處理虛擬試穿API調用
async function processVirtualTryOn(userPhoto, clothingImage, apiKey) {
  try {
    // 這裡是Nano Banana API的調用
    // 注意：實際的API端點可能需要根據官方文檔調整
    const response = await fetch('https://api.nanobanana.com/v1/virtual-tryon', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_image: userPhoto,
        clothing_image: clothingImage,
        prompt: "Virtual try-on: Replace the person's clothing with the new garment while maintaining natural fit and lighting",
        maintain_face: true,
        maintain_pose: true,
        quality: "high"
      })
    });
    
    if (!response.ok) {
      throw new Error(`API調用失敗: ${response.status} ${response.statusText}`);
    }
    
    const result = await response.json();
    return result;
    
  } catch (error) {
    console.error('虛擬試穿處理錯誤:', error);
    throw error;
  }
}

// 處理圖片轉換為base64
async function imageUrlToBase64(url) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('圖片轉換錯誤:', error);
    throw error;
  }
}
