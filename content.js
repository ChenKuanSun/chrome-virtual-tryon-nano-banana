// Content Script - 處理頁面交互和結果顯示
let tryOnModal = null;

// 監聽來自background script的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "startTryOn") {
    handleVirtualTryOn(message);
  } else if (message.action === "showError") {
    showErrorNotification(message.message);
  }
});

// 處理虛擬試穿
async function handleVirtualTryOn(data) {
  try {
    showLoadingModal();
    
    // 將衣服圖片URL轉換為base64
    const clothingImageBase64 = await imageUrlToBase64(data.clothingImageUrl);
    
    // 發送到background script處理API調用
    chrome.runtime.sendMessage({
      action: "processVirtualTryOn",
      userPhoto: data.userPhoto,
      clothingImage: clothingImageBase64,
      apiKey: data.apiKey
    }, (response) => {
      hideLoadingModal();
      
      if (response.success) {
        showTryOnResult(response.result);
      } else {
        showErrorNotification(`試穿失敗: ${response.error}`);
      }
    });
    
  } catch (error) {
    hideLoadingModal();
    showErrorNotification(`處理錯誤: ${error.message}`);
  }
}

// 顯示載入中的模態框
function showLoadingModal() {
  if (tryOnModal) {
    document.body.removeChild(tryOnModal);
  }
  
  tryOnModal = document.createElement('div');
  tryOnModal.className = 'virtual-tryon-modal';
  tryOnModal.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-content loading">
        <div class="loading-animation">
          <div class="banana-icon">🍌</div>
          <div class="loading-text">AI正在為您試穿中...</div>
          <div class="loading-bar">
            <div class="loading-progress"></div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(tryOnModal);
}

// 隱藏載入模態框
function hideLoadingModal() {
  if (tryOnModal) {
    document.body.removeChild(tryOnModal);
    tryOnModal = null;
  }
}

// 顯示試穿結果
function showTryOnResult(result) {
  if (tryOnModal) {
    document.body.removeChild(tryOnModal);
  }
  
  tryOnModal = document.createElement('div');
  tryOnModal.className = 'virtual-tryon-modal';
  tryOnModal.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-content result">
        <div class="modal-header">
          <h3>🍌 虛擬試穿結果</h3>
          <button class="close-btn" onclick="this.closest('.virtual-tryon-modal').remove()">✕</button>
        </div>
        <div class="result-image-container">
          <img src="${result.output_image || result.image_url}" alt="試穿結果" class="result-image">
        </div>
        <div class="result-actions">
          <button class="action-btn download-btn" onclick="downloadTryOnResult('${result.output_image || result.image_url}')">
            📥 下載圖片
          </button>
          <button class="action-btn share-btn" onclick="shareTryOnResult('${result.output_image || result.image_url}')">
            📤 分享
          </button>
          <button class="action-btn retry-btn" onclick="this.closest('.virtual-tryon-modal').remove()">
            🔄 重新試穿
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(tryOnModal);
  
  // 點擊外部關閉模態框
  tryOnModal.querySelector('.modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      document.body.removeChild(tryOnModal);
      tryOnModal = null;
    }
  });
}

// 顯示錯誤通知
function showErrorNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'virtual-tryon-notification error';
  notification.innerHTML = `
    <div class="notification-content">
      <span class="notification-icon">⚠️</span>
      <span class="notification-text">${message}</span>
      <button class="notification-close" onclick="this.parentElement.parentElement.remove()">✕</button>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  // 3秒後自動移除
  setTimeout(() => {
    if (notification.parentElement) {
      document.body.removeChild(notification);
    }
  }, 5000);
}

// 下載試穿結果
function downloadTryOnResult(imageUrl) {
  const link = document.createElement('a');
  link.href = imageUrl;
  link.download = `virtual-tryon-${Date.now()}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// 分享試穿結果
function shareTryOnResult(imageUrl) {
  if (navigator.share) {
    // 使用原生分享API
    fetch(imageUrl)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], 'virtual-tryon.png', { type: 'image/png' });
        navigator.share({
          title: '我的虛擬試穿結果',
          text: '看看我用AI試穿的效果！',
          files: [file]
        });
      });
  } else {
    // 複製到剪貼板
    navigator.clipboard.writeText(imageUrl).then(() => {
      showErrorNotification('圖片連結已複製到剪貼板！');
    });
  }
}

// 將圖片URL轉換為base64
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

// 全局函數，供HTML內聯事件使用
window.downloadTryOnResult = downloadTryOnResult;
window.shareTryOnResult = shareTryOnResult;
