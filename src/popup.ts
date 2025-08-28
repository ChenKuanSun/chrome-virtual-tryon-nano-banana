import { ChromeStorage } from "./utils/storage";
import { validateImageFormat, compressImage } from "./utils/api";
import "./popup.css";

class PopupController {
  private elements: { [key: string]: HTMLElement } = {};
  private userPhoto: string | null = null;
  private clothingPhoto: string | null = null;

  constructor() {
    this.initializeElements();
    this.setupEventListeners();
    this.loadSavedData();
  }

  private initializeElements(): void {
    const elementIds = [
      // API Setup
      "setupCard",
      "apiKey", 
      "saveApiKey",
      
      // Upload Section
      "uploadSection",
      "userPhotoCard",
      "userPhotoInput",
      "userUploadContent",
      "userPreview",
      "userImage",
      
      "clothingCard", 
      "clothingInput",
      "clothingUploadContent",
      "clothingPreview",
      "clothingImage",
      "uploadClothingBtn",
      
      // Progress Steps
      "photoStep",
      "clothingStep",
      
      // Action Section
      "actionSection",
      "tryOnBtn",
      
      // Result Section
      "resultCard",
      "resultImage", 
      "downloadBtn",
      "shareBtn",
      "retryBtn",
      "closeResult",
      
      // Clear buttons
      "clearUserPhoto",
      "clearClothingPhoto",
      "changeUserPhoto", 
      "changeClothingPhoto",
      
      // Custom Prompt Modal
      "customPromptBtn",
      "customPromptModal", 
      "closeCustomPrompt",
      "cancelCustomPrompt",
      "generateCustomPrompt",
      "customPromptInput",

      // Settings Modal
      "settingsBtn",
      "settingsModal",
      "closeSettings",
      "defaultPromptInput",
      "resetPrompt", 
      "savePromptSettings",
      
      // Status & Toast
      "statusPill",
      "toast"
    ];

    elementIds.forEach((id) => {
      const element = document.getElementById(id);
      if (element) {
        this.elements[id] = element;
      }
    });
  }

  private setupEventListeners(): void {
    // User photo upload
    this.elements.userPhotoCard?.addEventListener("click", () => {
      (this.elements.userPhotoInput as HTMLInputElement)?.click();
    });

    this.elements.userPhotoInput?.addEventListener("change", (e) => {
      this.handlePhotoUpload(e.target as HTMLInputElement);
    });

    // Clothing upload
    this.elements.uploadClothingBtn?.addEventListener("click", () => {
      (this.elements.clothingInput as HTMLInputElement)?.click();
    });

    this.elements.clothingCard?.addEventListener("click", (e) => {
      if (e.target === this.elements.uploadClothingBtn) return;
      (this.elements.clothingInput as HTMLInputElement)?.click();
    });

    this.elements.clothingInput?.addEventListener("change", (e) => {
      this.handleClothingUpload(e.target as HTMLInputElement);
    });

    // Try-on button
    this.elements.tryOnBtn?.addEventListener("click", () => {
      this.handleTryOn();
    });


    // API key save
    this.elements.saveApiKey?.addEventListener("click", () => {
      this.saveApiKey();
    });

    // Result actions
    this.elements.downloadBtn?.addEventListener("click", () => {
      this.downloadResult();
    });

    this.elements.shareBtn?.addEventListener("click", () => {
      this.shareResult();
    });

    this.elements.retryBtn?.addEventListener("click", () => {
      this.resetToUpload();
    });

    this.elements.closeResult?.addEventListener("click", () => {
      this.resetToUpload();
    });

    // Clear photo buttons
    this.elements.clearUserPhoto?.addEventListener("click", () => {
      this.clearUserPhoto();
    });

    this.elements.clearClothingPhoto?.addEventListener("click", () => {
      this.clearClothingPhoto();
    });

    // Change photo buttons (same as clicking upload area)
    this.elements.changeUserPhoto?.addEventListener("click", () => {
      (this.elements.userPhotoInput as HTMLInputElement)?.click();
    });

    this.elements.changeClothingPhoto?.addEventListener("click", () => {
      (this.elements.clothingInput as HTMLInputElement)?.click();
    });

    // Custom Prompt Modal
    this.elements.customPromptBtn?.addEventListener("click", () => {
      this.showCustomPromptModal();
    });

    this.elements.closeCustomPrompt?.addEventListener("click", () => {
      this.hideCustomPromptModal();
    });

    this.elements.cancelCustomPrompt?.addEventListener("click", () => {
      this.hideCustomPromptModal();
    });

    this.elements.generateCustomPrompt?.addEventListener("click", () => {
      this.handleCustomPromptGeneration();
    });

    // Modal backdrop click to close
    this.elements.customPromptModal?.addEventListener("click", (e) => {
      if (e.target === this.elements.customPromptModal || (e.target as Element).classList.contains("modal-backdrop")) {
        this.hideCustomPromptModal();
      }
    });

    // Settings Modal
    this.elements.settingsBtn?.addEventListener("click", () => {
      this.showSettingsModal();
    });
    this.elements.closeSettings?.addEventListener("click", () => {
      this.hideSettingsModal();
    });
    this.elements.resetPrompt?.addEventListener("click", () => {
      this.resetPromptSettings();
    });
    this.elements.savePromptSettings?.addEventListener("click", () => {
      this.savePromptSettings();
    });
    // Modal backdrop click to close
    this.elements.settingsModal?.addEventListener("click", (e) => {
      if (e.target === this.elements.settingsModal || (e.target as Element).classList.contains("modal-backdrop")) {
        this.hideSettingsModal();
      }
    });

    // Drag and drop
    this.setupDragAndDrop();
  }

  private setupDragAndDrop(): void {
    [this.elements.userPhotoCard, this.elements.clothingCard].forEach(
      (element) => {
        if (!element) return;

        element.addEventListener("dragover", (e) => {
          e.preventDefault();
          element.classList.add("active");
        });

        element.addEventListener("dragleave", () => {
          element.classList.remove("active");
        });

        element.addEventListener("drop", (e) => {
          e.preventDefault();
          element.classList.remove("active");

          const files = e.dataTransfer?.files;
          if (files && files.length > 0) {
            const isUserPhoto = element === this.elements.userPhotoCard;
            this.handleFileUpload(files[0], isUserPhoto);
          }
        });
      }
    );
  }

  private async handlePhotoUpload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (file) {
      await this.handleFileUpload(file, true);
    }
  }

  private async handleClothingUpload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (file) {
      await this.handleFileUpload(file, false);
    }
  }

  private async handleFileUpload(
    file: File,
    isUserPhoto: boolean
  ): Promise<void> {
    try {
      if (!file.type.startsWith("image/")) {
        this.showError("請選擇圖片文件");
        return;
      }

      // 檢查文件大小 (5MB限制)
      if (file.size > 5 * 1024 * 1024) {
        this.showError("圖片文件不能超過5MB");
        return;
      }

      const dataUrl = await this.fileToDataUrl(file);

      if (!validateImageFormat(dataUrl)) {
        this.showError("不支持的圖片格式，請使用 JPG、PNG 或 WebP");
        return;
      }

      // 壓縮圖片
      const compressedDataUrl = await compressImage(dataUrl, 0.8);

      if (isUserPhoto) {
        this.userPhoto = compressedDataUrl;
        await ChromeStorage.setUserPhoto(compressedDataUrl);
        this.updatePhotoPreview(
          this.elements.userImage as HTMLImageElement,
          compressedDataUrl
        );
        this.showUploadPreview("user", compressedDataUrl);
      } else {
        this.clothingPhoto = compressedDataUrl;
        this.updatePhotoPreview(
          this.elements.clothingImage as HTMLImageElement,
          compressedDataUrl
        );
        this.showUploadPreview("clothing", compressedDataUrl);
      }

      this.updateUI();
      this.showSuccess(isUserPhoto ? "用戶照片已上傳" : "衣服圖片已上傳");
    } catch (error) {
      console.error("文件上傳錯誤:", error);
      this.showError("上傳失敗，請重試");
    }
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("無法讀取文件"));
        }
      };
      reader.onerror = () => reject(new Error("文件讀取失敗"));
      reader.readAsDataURL(file);
    });
  }

  private updatePhotoPreview(
    imgElement: HTMLImageElement,
    dataUrl: string
  ): void {
    if (imgElement) {
      imgElement.src = dataUrl;
      imgElement.style.display = "block";
    }
  }

  private updateUI(): void {
    const hasUserPhoto = Boolean(this.userPhoto);
    const hasClothingPhoto = Boolean(this.clothingPhoto);

    // Show upload and action sections
    if (this.elements.uploadSection) {
      this.elements.uploadSection.style.display = "block";
    }
    
    if (hasUserPhoto || hasClothingPhoto) {
      if (this.elements.actionSection) {
        this.elements.actionSection.style.display = "block";
      }
    }

    // Enable try-on button
    const tryOnBtn = this.elements.tryOnBtn as HTMLButtonElement;
    if (tryOnBtn) {
      tryOnBtn.disabled = !(hasUserPhoto && hasClothingPhoto);
    }

    // Update progress steps
    if (hasUserPhoto) {
      this.elements.photoStep?.classList.add("completed");
    }
    
    if (hasClothingPhoto) {
      this.elements.clothingStep?.classList.add("completed");
    }
  }

  private async handleTryOn(): Promise<void> {
    if (!this.userPhoto || !this.clothingPhoto) {
      this.showError("請先上傳用戶照片和衣服圖片");
      return;
    }

    const apiKey = await ChromeStorage.getApiKey();
    if (!apiKey) {
      this.showError("請先設置API密鑰");
      return;
    }

    try {
      this.setLoadingState(true);

      // 發送消息給background script
      chrome.runtime.sendMessage(
        {
          action: "processVirtualTryOn",
          userPhoto: this.userPhoto,
          clothingImage: this.clothingPhoto,
        },
        (response) => {
          this.setLoadingState(false);

          if (response?.success && response.result) {
            this.showResult(response.result);
          } else {
            this.showError(`試穿失敗: ${response?.error || "未知錯誤"}`);
          }
        }
      );
    } catch (error) {
      this.setLoadingState(false);
      console.error("試穿處理錯誤:", error);
      this.showError("處理請求時發生錯誤");
    }
  }


  private async saveApiKey(): Promise<void> {
    const keyInput = this.elements.apiKey as HTMLInputElement;
    const apiKey = keyInput.value.trim();

    if (!apiKey) {
      this.showError("請輸入API密鑰");
      return;
    }

    try {
      // 驗證API密鑰
      const isValid = await this.validateApiKey(apiKey);
      if (!isValid) {
        this.showError("API密鑰無效，請檢查後重試");
        return;
      }

      await ChromeStorage.setApiKey(apiKey);
      this.showSuccess("Gemini API密鑰已保存");
      keyInput.type = "password";
      
      // Hide setup card and show upload section
      if (this.elements.setupCard) {
        this.elements.setupCard.style.display = "none";
      }
      
      this.updateUI();
    } catch (error) {
      console.error("保存API密鑰錯誤:", error);
      this.showError("保存失敗，請重試");
    }
  }

  private showResult(result: any): void {
    const imageUrl = result.output_image || result.image_url;
    if (!imageUrl) {
      this.showError("未收到試穿結果");
      return;
    }

    const resultImg = this.elements.resultImage as HTMLImageElement;
    if (resultImg) {
      resultImg.src = imageUrl;
      resultImg.setAttribute("data-url", imageUrl);
    }

    if (this.elements.resultCard) {
      this.elements.resultCard.style.display = "block";
    }
    
    if (this.elements.uploadSection) {
      this.elements.uploadSection.style.display = "none";
    }
    
    if (this.elements.actionSection) {
      this.elements.actionSection.style.display = "none";
    }
  }

  private downloadResult(): void {
    const resultImg = this.elements.resultImage as HTMLImageElement;
    const imageUrl = resultImg?.getAttribute("data-url");

    if (imageUrl) {
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = `virtual-tryon-${Date.now()}.png`;
      link.click();
      this.showSuccess("下載已開始");
    }
  }

  private async shareResult(): Promise<void> {
    const resultImg = this.elements.resultImage as HTMLImageElement;
    const imageUrl = resultImg?.getAttribute("data-url");

    if (!imageUrl) return;

    try {
      if (navigator.share) {
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const file = new File([blob], "virtual-tryon.png", {
          type: "image/png",
        });

        await navigator.share({
          title: "我的虛擬試穿結果",
          files: [file],
        });
      } else {
        await navigator.clipboard.writeText(imageUrl);
        this.showSuccess("圖片連結已複製到剪貼板");
      }
    } catch (error) {
      console.error("分享失敗:", error);
      this.showError("分享功能暫時不可用");
    }
  }

  private resetToUpload(): void {
    if (this.elements.resultCard) {
      this.elements.resultCard.style.display = "none";
    }
    
    if (this.elements.uploadSection) {
      this.elements.uploadSection.style.display = "block";
    }
    
    if (this.elements.actionSection) {
      this.elements.actionSection.style.display = "block";
    }
  }

  private setLoadingState(isLoading: boolean): void {
    const tryOnBtn = this.elements.tryOnBtn as HTMLButtonElement;
    const btnText = tryOnBtn?.querySelector(".btn-text");
    const spinner = tryOnBtn?.querySelector(".loading-spinner") as HTMLElement;

    if (tryOnBtn) {
      tryOnBtn.disabled = isLoading;
    }

    if (btnText) {
      btnText.textContent = isLoading ? "處理中..." : "開始試穿";
    }

    if (spinner) {
      spinner.style.display = isLoading ? "block" : "none";
    }
  }

  private async loadSavedData(): Promise<void> {
    try {
      const [userPhoto, apiKey] = await Promise.all([
        ChromeStorage.getUserPhoto(),
        ChromeStorage.getApiKey(),
      ]);

      if (userPhoto) {
        this.userPhoto = userPhoto;
        this.updatePhotoPreview(
          this.elements.userImage as HTMLImageElement,
          userPhoto
        );
        this.showUploadPreview("user", userPhoto);
      }

      if (apiKey) {
        const input = this.elements.apiKey as HTMLInputElement;
        if (input) {
          input.value = apiKey;
          input.type = "password";
        }
      }

      this.updateUI();
    } catch (error) {
      console.error("加載保存的數據失敗:", error);
    }
  }

  private showError(message: string): void {
    this.showMessage(message, "error");
  }

  private showSuccess(message: string): void {
    this.showMessage(message, "success");
  }


  private async validateApiKey(apiKey: string): Promise<boolean> {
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

  private showMessage(
    message: string,
    type: "error" | "success" | "info"
  ): void {
    const toastElement = this.elements.toast;
    if (toastElement) {
      toastElement.textContent = message;
      toastElement.className = `toast ${type}`;
      toastElement.style.display = "block";

      setTimeout(() => {
        toastElement.style.display = "none";
      }, 5000);
    }
  }

  private showUploadPreview(type: "user" | "clothing", _dataUrl: string): void {
    if (type === "user") {
      if (this.elements.userPreview) {
        this.elements.userPreview.style.display = "block";
      }
      if (this.elements.userUploadContent) {
        this.elements.userUploadContent.style.display = "none";
      }
    } else {
      if (this.elements.clothingPreview) {
        this.elements.clothingPreview.style.display = "block";
      }
      if (this.elements.clothingUploadContent) {
        this.elements.clothingUploadContent.style.display = "none";
      }
    }
  }

  private async clearUserPhoto(): Promise<void> {
    this.userPhoto = null;
    await ChromeStorage.clearUserPhoto();
    
    // Hide preview and show upload content
    if (this.elements.userPreview) {
      this.elements.userPreview.style.display = "none";
    }
    if (this.elements.userUploadContent) {
      this.elements.userUploadContent.style.display = "block";
    }
    
    // Clear the input
    const input = this.elements.userPhotoInput as HTMLInputElement;
    if (input) {
      input.value = "";
    }
    
    this.updateUI();
    this.showSuccess("User photo cleared");
  }

  private clearClothingPhoto(): void {
    this.clothingPhoto = null;
    
    // Hide preview and show upload content
    if (this.elements.clothingPreview) {
      this.elements.clothingPreview.style.display = "none";
    }
    if (this.elements.clothingUploadContent) {
      this.elements.clothingUploadContent.style.display = "block";
    }
    
    // Clear the input
    const input = this.elements.clothingInput as HTMLInputElement;
    if (input) {
      input.value = "";
    }
    
    this.updateUI();
    this.showSuccess("Clothing photo cleared");
  }

  private showCustomPromptModal(): void {
    if (this.elements.customPromptModal) {
      this.elements.customPromptModal.style.display = "block";
    }
    
    // Clear previous input
    const input = this.elements.customPromptInput as HTMLTextAreaElement;
    if (input) {
      input.value = "";
      input.focus();
    }
  }

  private hideCustomPromptModal(): void {
    if (this.elements.customPromptModal) {
      this.elements.customPromptModal.style.display = "none";
    }
  }

  private async handleCustomPromptGeneration(): Promise<void> {
    const input = this.elements.customPromptInput as HTMLTextAreaElement;
    const customPrompt = input?.value.trim();
    
    if (!customPrompt) {
      this.showError("Please enter a custom prompt");
      return;
    }
    
    if (!this.userPhoto || !this.clothingPhoto) {
      this.showError("Please upload both user photo and clothing image first");
      return;
    }
    
    // Hide modal
    this.hideCustomPromptModal();
    
    try {
      this.setLoadingState(true);
      
      // Send message to background script with custom prompt
      chrome.runtime.sendMessage(
        {
          action: "processVirtualTryOn",
          userPhoto: this.userPhoto,
          clothingImage: this.clothingPhoto,
          customPrompt: customPrompt
        },
        (response) => {
          this.setLoadingState(false);
          
          if (response?.success && response.result) {
            this.showResult(response.result);
          } else {
            this.showError(`Custom try-on failed: ${response?.error || "Unknown error"}`);
          }
        }
      );
    } catch (error) {
      this.setLoadingState(false);
      console.error("Custom prompt try-on error:", error);
      this.showError("Error processing custom try-on");
    }
  }

  // Settings Modal Methods
  private async showSettingsModal(): Promise<void> {
    if (this.elements.settingsModal) {
      this.elements.settingsModal.style.display = "block";
      
      // Load current default prompt
      const defaultPrompt = await ChromeStorage.getDefaultPrompt();
      const input = this.elements.defaultPromptInput as HTMLTextAreaElement;
      if (input) {
        input.value = defaultPrompt || "";
      }
    }
  }

  private hideSettingsModal(): void {
    if (this.elements.settingsModal) {
      this.elements.settingsModal.style.display = "none";
    }
  }

  private async resetPromptSettings(): Promise<void> {
    const input = this.elements.defaultPromptInput as HTMLTextAreaElement;
    if (input) {
      input.value = "";
    }
    
    await ChromeStorage.clearDefaultPrompt();
    this.showSuccess("Prompt settings reset to default");
  }

  private async savePromptSettings(): Promise<void> {
    const input = this.elements.defaultPromptInput as HTMLTextAreaElement;
    const defaultPrompt = input?.value.trim();
    
    await ChromeStorage.setDefaultPrompt(defaultPrompt || "");
    this.hideSettingsModal();
    this.showSuccess("Prompt settings saved successfully");
  }
}

// 初始化彈出窗口
document.addEventListener("DOMContentLoaded", () => {
  new PopupController();
});
