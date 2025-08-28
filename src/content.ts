import { ChromeMessage, NotificationOptions } from "./types";
import "./content.css";

class ContentScript {
  private static instance: ContentScript;
  private tryOnModal: HTMLElement | null = null;
  private currentUserPhoto: string | null = null;
  private currentClothingImage: string | null = null;

  public static getInstance(): ContentScript {
    if (!ContentScript.instance) {
      ContentScript.instance = new ContentScript();
    }
    return ContentScript.instance;
  }

  public initialize(): void {
    this.setupMessageListener();
    this.setupGlobalFunctions();
  }

  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener(
      (message: ChromeMessage, _sender, sendResponse) => {
        this.handleMessage(message, sendResponse);
      }
    );
  }

  private async handleMessage(
    message: ChromeMessage,
    _sendResponse?: (response?: any) => void
  ): Promise<void> {
    switch (message.action) {
      case "startTryOn":
        await this.handleVirtualTryOn(message);
        break;
      case "showError":
        this.showNotification({ message: message.message, type: "error" });
        break;
    }
  }

  private async handleVirtualTryOn(
    data: Extract<ChromeMessage, { action: "startTryOn" }>
  ): Promise<void> {
    try {
      // Store current photos for custom prompt feature
      this.currentUserPhoto = data.userPhoto;
      this.currentClothingImage = data.clothingImageUrl;
      
      this.showLoadingModal();

      // 發送到background script處理API調用（包括圖片URL轉換）
      chrome.runtime.sendMessage(
        {
          action: "processVirtualTryOn",
          userPhoto: data.userPhoto,
          clothingImageUrl: data.clothingImageUrl, // 直接傳送URL，讓background script處理
        },
        (response) => {
          this.hideLoadingModal();

          if (response?.success && response.result) {
            this.showTryOnResult(response.result);
          } else {
            this.showErrorModal(response?.error || "Unknown error");
          }
        }
      );
    } catch (error) {
      this.hideLoadingModal();
      this.showNotification({
        message: `Processing error: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        type: "error",
      });
    }
  }

  private showLoadingModal(): void {
    this.removeExistingModal();

    this.tryOnModal = this.createElement(
      "div",
      "virtual-tryon-modal",
      `
      <div class="modal-overlay">
        <div class="modal-content loading">
          <div class="loading-animation">
            <div class="loading-icon"></div>
            <div class="loading-text">AI is generating your try-on...</div>
            <div class="loading-bar">
              <div class="loading-progress"></div>
            </div>
          </div>
        </div>
      </div>
    `
    );

    // Set the logo dynamically
    const loadingIcon = this.tryOnModal.querySelector('.loading-icon') as HTMLElement;
    if (loadingIcon) {
      loadingIcon.style.backgroundImage = `url(${chrome.runtime.getURL('affiora.png')})`;
    }

    document.body.appendChild(this.tryOnModal);
  }

  private hideLoadingModal(): void {
    this.removeExistingModal();
  }

  private showTryOnResult(result: any): void {
    this.removeExistingModal();

    const imageUrl = result.output_image || result.image_url;

    if (imageUrl) {
      // 顯示生成的圖片
      this.tryOnModal = this.createElement(
        "div",
        "virtual-tryon-modal",
        `
        <div class="modal-overlay">
          <div class="modal-content result">
            <div class="modal-header">
              <h3>🍌 Virtual Try-On Result</h3>
              <button class="close-btn" data-action="close">✕</button>
            </div>
            <div class="result-image-container">
              <img src="${imageUrl}" alt="Try-on result" class="result-image">
            </div>
            <div class="result-actions">
              <button class="action-btn download-btn" data-action="download" data-url="${imageUrl}">
                📥 Download
              </button>
              <button class="action-btn share-btn" data-action="share" data-url="${imageUrl}">
                📤 Share
              </button>
              <button class="action-btn custom-btn" data-action="custom">
                ✏️ Custom Prompt
              </button>
              <button class="action-btn retry-btn" data-action="close">
                🔄 Try Again
              </button>
            </div>
          </div>
        </div>
      `
      );
    } else {
      // 如果沒有圖片，顯示錯誤信息
      const message = result.message || "Failed to generate try-on image";
      this.tryOnModal = this.createElement(
        "div",
        "virtual-tryon-modal",
        `
        <div class="modal-overlay">
          <div class="modal-content result">
            <div class="modal-header">
              <h3>🍌 Processing Result</h3>
              <button class="close-btn" data-action="close">✕</button>
            </div>
            <div class="result-text-container">
              <div class="result-message">${message}</div>
              <div class="result-note">
                <strong>Tip:</strong> Try using clearer photos or adjust the pose and angle in the image.
              </div>
            </div>
            <div class="result-actions">
              <button class="action-btn retry-btn" data-action="close">
                🔄 Try Again
              </button>
            </div>
          </div>
        </div>
      `
      );
    }

    // 添加事件監聽器
    this.tryOnModal.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const action = target.getAttribute("data-action");
      const url = target.getAttribute("data-url");

      switch (action) {
        case "close":
          this.removeExistingModal();
          break;
        case "download":
          if (url) this.downloadImage(url);
          break;
        case "share":
          if (url) this.shareImage(url);
          break;
        case "custom":
          this.showCustomPromptInput();
          break;
      }
    });

    // 點擊外部關閉
    this.tryOnModal
      .querySelector(".modal-overlay")
      ?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) {
          this.removeExistingModal();
        }
      });

    document.body.appendChild(this.tryOnModal);
  }

  private showErrorModal(errorMessage: string): void {
    this.removeExistingModal();
    
    // 將換行符轉換為HTML
    const formattedMessage = errorMessage.replace(/\n/g, '<br>');
    
    this.tryOnModal = this.createElement(
      "div",
      "virtual-tryon-modal",
      `
      <div class="modal-overlay">
        <div class="modal-content error-modal">
          <div class="modal-header">
            <h3>❌ Try-On Failed</h3>
            <button class="close-btn" data-action="close">✕</button>
          </div>
          <div class="error-content">
            <div class="error-message">${formattedMessage}</div>
          </div>
          <div class="error-actions">
            <button class="action-btn retry-btn" data-action="close">
              🔄 Try Again
            </button>
            <button class="action-btn settings-btn" data-action="settings">
              ⚙️ Extension Settings
            </button>
          </div>
        </div>
      </div>
      `
    );

    // 添加事件監聽器
    this.tryOnModal.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const action = target.getAttribute("data-action");

      switch (action) {
        case "close":
          this.removeExistingModal();
          break;
        case "settings":
          // 打開擴展設置
          if (chrome.runtime) {
            chrome.runtime.sendMessage({ action: "openSettings" });
          }
          this.removeExistingModal();
          break;
      }
    });

    // 點擊外部關閉
    this.tryOnModal
      .querySelector(".modal-overlay")
      ?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) {
          this.removeExistingModal();
        }
      });

    document.body.appendChild(this.tryOnModal);
  }

  private showNotification(options: NotificationOptions): void {
    const { message, type = "info", duration = 5000 } = options;

    const notification = this.createElement(
      "div",
      "virtual-tryon-notification",
      `
      <div class="notification-content ${type}">
        <span class="notification-icon">${this.getNotificationIcon(type)}</span>
        <span class="notification-text">${message}</span>
        <button class="notification-close" data-action="close-notification">✕</button>
      </div>
    `
    );

    notification.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      if (target.getAttribute("data-action") === "close-notification") {
        notification.remove();
      }
    });

    document.body.appendChild(notification);

    // 自動移除
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, duration);
  }

  private getNotificationIcon(type: string): string {
    switch (type) {
      case "success":
        return "✅";
      case "error":
        return "⚠️";
      case "warning":
        return "⚡";
      default:
        return "ℹ️";
    }
  }

  private downloadImage(imageUrl: string): void {
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `virtual-tryon-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.showNotification({
      message: "圖片下載已開始",
      type: "success",
      duration: 3000,
    });
  }

  private async shareImage(imageUrl: string): Promise<void> {
    try {
      if (navigator.share && navigator.canShare) {
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const file = new File([blob], "virtual-tryon.png", {
          type: "image/png",
        });

        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "我的虛擬試穿結果",
            text: "看看我用AI試穿的效果！",
            files: [file],
          });
          return;
        }
      }

      // 備用方案：複製到剪貼板
      await navigator.clipboard.writeText(imageUrl);
      this.showNotification({
        message: "Image link copied to clipboard!",
        type: "success",
        duration: 3000,
      });
    } catch (error) {
      console.error("分享失敗:", error);
      this.showNotification({
        message: "Share feature temporarily unavailable",
        type: "error",
      });
    }
  }

  private showCustomPromptInput(): void {
    // Create custom prompt input modal
    const customPromptModal = this.createElement(
      "div",
      "virtual-tryon-modal",
      `
      <div class="modal-overlay">
        <div class="modal-content result">
          <div class="modal-header">
            <h3>Custom Prompt</h3>
            <button class="close-btn" data-action="close-custom">×</button>
          </div>
          <div class="result-text-container">
            <div class="result-note">
              <label for="customPromptTextarea">Describe your desired try-on effect:</label>
              <textarea id="customPromptTextarea" placeholder="e.g., more casual style, outdoor scene, warm lighting..." rows="4" style="width: 100%; margin-top: 8px; padding: 10px; border: 1px solid #ddd; border-radius: 6px; font-family: inherit; resize: vertical;"></textarea>
            </div>
          </div>
          <div class="result-actions">
            <button class="action-btn" data-action="cancel-custom">Cancel</button>
            <button class="action-btn" data-action="generate-custom" style="background: #635BFF; color: white;">Regenerate</button>
          </div>
        </div>
      </div>
    `
    );

    // Add event listeners
    customPromptModal.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const action = target.getAttribute("data-action");

      switch (action) {
        case "close-custom":
        case "cancel-custom":
          customPromptModal.remove();
          break;
        case "generate-custom":
          this.handleCustomGeneration();
          break;
      }
    });

    // Close on backdrop click
    customPromptModal
      .querySelector(".modal-overlay")
      ?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) {
          customPromptModal.remove();
        }
      });

    document.body.appendChild(customPromptModal);
  }

  private async handleCustomGeneration(): Promise<void> {
    const textarea = document.getElementById("customPromptTextarea") as HTMLTextAreaElement;
    const customPrompt = textarea?.value.trim();
    
    if (!customPrompt) {
      this.showNotification({
        message: "Please enter custom requirements",
        type: "error"
      });
      return;
    }

    // Remove custom prompt modal
    const customModal = document.querySelector(".virtual-tryon-modal");
    if (customModal) {
      customModal.remove();
    }

    try {
      // Show loading
      this.showLoadingModal();

      // Send custom prompt request
      chrome.runtime.sendMessage(
        {
          action: "processVirtualTryOn",
          userPhoto: this.currentUserPhoto,
          clothingImageUrl: this.currentClothingImage,
          customPrompt: customPrompt
        },
        (response) => {
          this.hideLoadingModal();
          
          if (response?.success && response.result) {
            this.showTryOnResult(response.result);
          } else {
            this.showErrorModal(`Custom try-on failed: ${response?.error || "Unknown error"}`);
          }
        }
      );
    } catch (error) {
      console.error("Custom prompt error:", error);
      this.showErrorModal("Error processing custom requirements");
    }
  }

  private removeExistingModal(): void {
    if (this.tryOnModal && this.tryOnModal.parentElement) {
      this.tryOnModal.remove();
      this.tryOnModal = null;
    }
  }

  private createElement(
    tag: string,
    className: string,
    innerHTML: string
  ): HTMLElement {
    const element = document.createElement(tag);
    element.className = className;
    element.innerHTML = innerHTML;
    return element;
  }

  private setupGlobalFunctions(): void {
    // 為了與現有的內聯事件處理器兼容
    (window as any).downloadTryOnResult = this.downloadImage.bind(this);
    (window as any).shareTryOnResult = this.shareImage.bind(this);
  }
}

// 初始化內容腳本
const contentScript = ContentScript.getInstance();
contentScript.initialize();
