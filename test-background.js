// 簡單的測試background script
console.log('Background script starting...');

// 檢查Chrome API
if (typeof chrome === 'undefined') {
  console.error('Chrome API not available');
} else {
  console.log('Chrome API available');
  
  if (chrome.contextMenus) {
    console.log('contextMenus API available');
    
    chrome.runtime.onInstalled.addListener(() => {
      console.log('Extension installed');
      try {
        chrome.contextMenus.create({
          id: "virtualTryOn",
          title: "🍌 虛擬試穿這件衣服",
          contexts: ["image"],
          documentUrlPatterns: ["https://*/*", "http://*/*"],
        });
        console.log('Context menu created successfully');
      } catch (error) {
        console.error('Failed to create context menu:', error);
      }
    });
  } else {
    console.error('contextMenus API not available');
  }
}

console.log('Background script setup complete');