import { ChromeStorage } from "./utils/storage";
import "./popup.css";

class SimplePopupController {
  private elements: { [key: string]: HTMLElement | null } = {};
  private userPhoto: string | null = null;
  private clothingPhoto: string | null = null;
  private boundHandleChangeApiKey: () => void;

  constructor() {
    this.boundHandleChangeApiKey = this.handleChangeApiKey.bind(this);
    this.initializeElements();
    this.setupBasicEventListeners();
    this.loadSavedData();
  }

  private initializeElements(): void {
    const elementIds = [
      "setupCard",
      "apiKey",
      "saveApiKey",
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
      "photoStep",
      "clothingStep",
      "actionSection",
      "tryOnBtn",
      "resultCard",
      "resultImage",
      "downloadBtn",
      "shareBtn",
      "retryBtn",
      "closeResult",
      "clearUserPhoto",
      "clearClothingPhoto",
      "changeUserPhoto",
      "changeClothingPhoto",
      "customPromptBtn",
      "customPromptModal",
      "closeCustomPrompt",
      "cancelCustomPrompt",
      "generateCustomPrompt",
      "customPromptInput",
      "settingsBtn",
      "settingsModal",
      "closeSettings",
      "defaultPromptInput",
      "resetPrompt",
      "savePromptSettings",
      "overallModeBtn",
      "directModeBtn",
      "modeDescriptionInline",
      "statusPill",
      "toast",
      "apiKeySettingsInput",
      "changeApiKey",
      "resetApiKey",
      "changeApiKeySettings",
      "toggleApiKey",
      "apiStatus",
    ];

    elementIds.forEach((id) => {
      this.elements[id] = document.getElementById(id);
      if (this.elements[id]) {
      } else {
        console.warn(`Element not found: ${id}`);
      }
    });
  }

  private setupBasicEventListeners(): void {
    // API key save
    if (this.elements.saveApiKey) {
      this.elements.saveApiKey.addEventListener("click", () => {
        this.saveApiKey();
      });
    }

    // User photo upload
    if (this.elements.userPhotoCard) {
      this.elements.userPhotoCard.addEventListener("click", () => {
        const input = this.elements.userPhotoInput as HTMLInputElement;
        if (input) input.click();
      });
    }

    if (this.elements.userPhotoInput) {
      this.elements.userPhotoInput.addEventListener("change", (e) => {
        this.handlePhotoUpload(e.target as HTMLInputElement, true);
      });
    }

    // Clothing upload
    if (this.elements.uploadClothingBtn) {
      this.elements.uploadClothingBtn.addEventListener("click", () => {
        const input = this.elements.clothingInput as HTMLInputElement;
        if (input) input.click();
      });
    }

    if (this.elements.clothingCard) {
      this.elements.clothingCard.addEventListener("click", (e) => {
        if (e.target === this.elements.uploadClothingBtn) return;
        const input = this.elements.clothingInput as HTMLInputElement;
        if (input) input.click();
      });
    }

    if (this.elements.clothingInput) {
      this.elements.clothingInput.addEventListener("change", (e) => {
        this.handlePhotoUpload(e.target as HTMLInputElement, false);
      });
    }

    // Try-on button
    if (this.elements.tryOnBtn) {
      this.elements.tryOnBtn.addEventListener("click", () => {
        this.handleTryOn();
      });
    }

    // Result actions
    if (this.elements.downloadBtn) {
      this.elements.downloadBtn.addEventListener("click", () => {
        this.downloadResult();
      });
    }

    if (this.elements.shareBtn) {
      this.elements.shareBtn.addEventListener("click", () => {
        this.shareResult();
      });
    }

    if (this.elements.retryBtn) {
      this.elements.retryBtn.addEventListener("click", () => {
        this.resetToUpload();
      });
    }

    if (this.elements.closeResult) {
      this.elements.closeResult.addEventListener("click", () => {
        this.resetToUpload();
      });
    }

    // Clear photo buttons
    if (this.elements.clearUserPhoto) {
      this.elements.clearUserPhoto.addEventListener("click", () => {
        this.clearUserPhoto();
      });
    }

    if (this.elements.clearClothingPhoto) {
      this.elements.clearClothingPhoto.addEventListener("click", () => {
        this.clearClothingPhoto();
      });
    }

    // Change photo buttons (same as clicking upload area)
    if (this.elements.changeUserPhoto) {
      this.elements.changeUserPhoto.addEventListener("click", () => {
        const input = this.elements.userPhotoInput as HTMLInputElement;
        if (input) input.click();
      });
    }

    if (this.elements.changeClothingPhoto) {
      this.elements.changeClothingPhoto.addEventListener("click", () => {
        const input = this.elements.clothingInput as HTMLInputElement;
        if (input) input.click();
      });
    }

    // Custom Prompt Modal
    if (this.elements.customPromptBtn) {
      this.elements.customPromptBtn.addEventListener("click", () => {
        this.showCustomPromptModal();
      });
    }

    if (this.elements.closeCustomPrompt) {
      this.elements.closeCustomPrompt.addEventListener("click", () => {
        this.hideCustomPromptModal();
      });
    }

    if (this.elements.cancelCustomPrompt) {
      this.elements.cancelCustomPrompt.addEventListener("click", () => {
        this.hideCustomPromptModal();
      });
    }

    if (this.elements.generateCustomPrompt) {
      this.elements.generateCustomPrompt.addEventListener("click", () => {
        this.handleCustomPromptGeneration();
      });
    }

    // Modal backdrop click to close
    if (this.elements.customPromptModal) {
      this.elements.customPromptModal.addEventListener("click", (e) => {
        if (
          e.target === this.elements.customPromptModal ||
          (e.target as Element).classList.contains("modal-backdrop")
        ) {
          this.hideCustomPromptModal();
        }
      });
    }

    // Settings Modal
    if (this.elements.settingsBtn) {
      this.elements.settingsBtn.addEventListener("click", () => {
        this.showSettingsModal();
      });
    }

    if (this.elements.closeSettings) {
      this.elements.closeSettings.addEventListener("click", () => {
        this.hideSettingsModal();
      });
    }

    if (this.elements.resetPrompt) {
      this.elements.resetPrompt.addEventListener("click", () => {
        this.resetPromptSettings();
      });
    }

    if (this.elements.savePromptSettings) {
      this.elements.savePromptSettings.addEventListener("click", () => {
        this.savePromptSettings();
      });
    }

    // Modal backdrop click to close
    if (this.elements.settingsModal) {
      this.elements.settingsModal.addEventListener("click", (e) => {
        if (
          e.target === this.elements.settingsModal ||
          (e.target as Element).classList.contains("modal-backdrop")
        ) {
          this.hideSettingsModal();
        }
      });
    }

    // Mode toggle buttons
    if (this.elements.overallModeBtn) {
      this.elements.overallModeBtn.addEventListener("click", () => {
        this.switchMode("overall");
      });
    }

    if (this.elements.directModeBtn) {
      this.elements.directModeBtn.addEventListener("click", () => {
        this.switchMode("direct");
      });
    }

    // API Key management buttons
    if (this.elements.resetApiKey) {
      this.elements.resetApiKey.addEventListener("click", () => {
        this.resetApiKey();
      });
    }

    if (this.elements.changeApiKeySettings) {
      this.elements.changeApiKeySettings.addEventListener("click", this.boundHandleChangeApiKey);
    }

    // Toggle API key visibility
    if (this.elements.toggleApiKey) {
      this.elements.toggleApiKey.addEventListener("click", () => {
        this.toggleApiKeyVisibility();
      });
    }

    // Change API key button (in API status)
    if (this.elements.changeApiKey) {
      this.elements.changeApiKey.addEventListener("click", () => {
        this.showApiKeyInput();
      });
    }

    // Drag and drop
    this.setupDragAndDrop();
  }

  private async saveApiKey(): Promise<void> {
    try {
      const keyInput = this.elements.apiKey as HTMLInputElement;
      const apiKey = keyInput?.value?.trim();

      if (!apiKey) {
        this.showError("Please enter API key");
        return;
      }

      const isValid = await this.validateApiKey(apiKey);
      if (!isValid) {
        this.showError("Invalid API key, please check and try again");
        return;
      }

      await ChromeStorage.setApiKey(apiKey);
      this.showSuccess("Gemini API key saved");
      keyInput.type = "password";

      // Hide setup card and show upload section
      if (this.elements.setupCard) {
        this.elements.setupCard.style.display = "none";
      }

      this.updateUI();
    } catch (error) {
      console.error("Save API key error:", error);
      this.showError("Save failed, please try again");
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
        const img = this.elements.userImage as HTMLImageElement;
        if (img) img.src = userPhoto;
        this.showUploadPreview("user", userPhoto);
      }

      if (apiKey) {
        const input = this.elements.apiKey as HTMLInputElement;
        const settingsInput = this.elements
          .apiKeySettingsInput as HTMLInputElement;

        if (input) {
          input.value = apiKey;
          input.type = "password";
        }

        // Initialize settings input with masked value
        if (settingsInput) {
          settingsInput.value = "•".repeat(20);
          settingsInput.type = "password";
          settingsInput.readOnly = true;
        }

        // Show API key status instead of input
        this.showApiKeyStatus(true);
        // Hide setup card immediately if API key exists
        if (this.elements.setupCard) {
          this.elements.setupCard.style.display = "none";
        }
      } else {
        // Show API key input if no key exists
        this.showApiKeyInput();
        // Clear settings input
        const settingsInput = this.elements
          .apiKeySettingsInput as HTMLInputElement;
        if (settingsInput) {
          settingsInput.value = "";
          settingsInput.placeholder = "No API key configured";
        }
      }

      this.updateUI();

      // Load initial mode
      const currentMode = await ChromeStorage.getTryOnMode();
      this.updateModeUI(currentMode);
    } catch (error) {
      console.error("Failed to load saved data:", error);
    }
  }

  private showError(message: string): void {
    this.showMessage(message, "error");
  }

  private showSuccess(message: string): void {
    this.showMessage(message, "success");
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

  private async handlePhotoUpload(
    input: HTMLInputElement,
    isUserPhoto: boolean
  ): Promise<void> {
    const file = input.files?.[0];
    if (!file) return;

    try {
      // Basic validation
      if (!file.type.startsWith("image/")) {
        this.showError("Please select an image file");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        this.showError("Image file cannot exceed 5MB");
        return;
      }

      const dataUrl = await this.fileToDataUrl(file);

      if (isUserPhoto) {
        this.userPhoto = dataUrl;
        await ChromeStorage.setUserPhoto(dataUrl);
        this.showUploadPreview("user", dataUrl);
        this.showSuccess("User photo uploaded");
      } else {
        this.clothingPhoto = dataUrl;
        this.showUploadPreview("clothing", dataUrl);
        this.showSuccess("Clothing image uploaded");
      }

      this.updateUI();
    } catch (error) {
      console.error("Photo upload error:", error);
      this.showError("Upload failed, please try again");
    }
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Unable to read file"));
        }
      };
      reader.onerror = () => reject(new Error("File read failed"));
      reader.readAsDataURL(file);
    });
  }

  private showUploadPreview(type: "user" | "clothing", dataUrl: string): void {
    if (type === "user") {
      // Update image
      const img = this.elements.userImage as HTMLImageElement;
      if (img) img.src = dataUrl;

      // Show preview, hide upload content
      if (this.elements.userPreview) {
        this.elements.userPreview.style.display = "block";
      }
      if (this.elements.userUploadContent) {
        this.elements.userUploadContent.style.display = "none";
      }
    } else {
      // Update image
      const img = this.elements.clothingImage as HTMLImageElement;
      if (img) img.src = dataUrl;

      // Show preview, hide upload content
      if (this.elements.clothingPreview) {
        this.elements.clothingPreview.style.display = "block";
      }
      if (this.elements.clothingUploadContent) {
        this.elements.clothingUploadContent.style.display = "none";
      }
    }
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
            this.handlePhotoUpload({ files } as HTMLInputElement, isUserPhoto);
          }
        });
      }
    );
  }

  private updateUI(): void {
    const hasUserPhoto = Boolean(this.userPhoto);
    const hasClothingPhoto = Boolean(this.clothingPhoto);

    // Show upload section
    if (this.elements.uploadSection) {
      this.elements.uploadSection.style.display = "block";
    } else {
      console.error("Upload section element not found");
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
      this.showError("Please upload both user photo and clothing image first");
      return;
    }

    const apiKey = await ChromeStorage.getApiKey();
    if (!apiKey) {
      this.showError("Please set your API key first");
      return;
    }

    try {
      this.setLoadingState(true);

      // Send message to background script
      chrome.runtime.sendMessage(
        {
          action: "processVirtualTryOn",
          userPhoto: this.userPhoto,
          clothingImage: this.clothingPhoto,
          tryOnMode: await ChromeStorage.getTryOnMode(),
        },
        (response) => {
          this.setLoadingState(false);

          if (response?.success && response.result) {
            this.showResult(response.result);
          } else {
            this.showError(
              `Try-on failed: ${response?.error || "Unknown error"}`
            );
          }
        }
      );
    } catch (error) {
      this.setLoadingState(false);
      console.error("Try-on processing error:", error);
      this.showError("Error processing request");
    }
  }

  private showResult(result: any): void {
    const imageUrl = result.output_image || result.image_url;
    if (!imageUrl) {
      this.showError("No try-on result received");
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
      this.showSuccess("Download started");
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
          title: "My Virtual Try-On Result",
          files: [file],
        });
      } else {
        await navigator.clipboard.writeText(imageUrl);
        this.showSuccess("Image link copied to clipboard");
      }
    } catch (error) {
      console.error("Share failed:", error);
      this.showError("Share feature temporarily unavailable");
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
      btnText.textContent = isLoading
        ? "Processing..."
        : "Generate Virtual Try-On";
    }

    if (spinner) {
      spinner.style.display = isLoading ? "block" : "none";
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
          customPrompt: customPrompt,
          tryOnMode: await ChromeStorage.getTryOnMode(),
        },
        (response) => {
          this.setLoadingState(false);

          if (response?.success && response.result) {
            this.showResult(response.result);
          } else {
            this.showError(
              `Custom try-on failed: ${response?.error || "Unknown error"}`
            );
          }
        }
      );
    } catch (error) {
      this.setLoadingState(false);
      console.error("Custom prompt try-on error:", error);
      this.showError("Error processing custom try-on");
    }
  }

  private async showSettingsModal(): Promise<void> {
    if (this.elements.settingsModal) {
      this.elements.settingsModal.style.display = "block";

      // Load current API key (masked)
      const apiKey = await ChromeStorage.getApiKey();
      const apiKeyInput = this.elements.apiKeySettingsInput as HTMLInputElement;
      if (apiKeyInput && apiKey) {
        apiKeyInput.value = "•".repeat(20); // Show masked API key
      }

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
    this.showSuccess("Settings saved successfully");
  }

  private async resetApiKey(): Promise<void> {
    if (
      confirm(
        "Are you sure you want to clear the API key? You will need to enter it again to use the extension."
      )
    ) {
      try {
        await ChromeStorage.remove(["apiKey"]);
        this.showSuccess("API key cleared successfully");

        // Update both input fields
        const apiKeyInput = this.elements.apiKey as HTMLInputElement;
        const settingsInput = this.elements
          .apiKeySettingsInput as HTMLInputElement;

        if (apiKeyInput) {
          apiKeyInput.value = "";
          apiKeyInput.type = "text";
        }

        if (settingsInput) {
          settingsInput.value = "";
          settingsInput.placeholder = "API key cleared";
        }

        // Show API key input form and hide status
        this.showApiKeyInput();

        // Hide settings modal and show setup card
        this.hideSettingsModal();
        if (this.elements.setupCard) {
          this.elements.setupCard.style.display = "block";
        }
        this.updateUI();
      } catch (error) {
        console.error("Error clearing API key:", error);
        this.showError("Failed to clear API key");
      }
    }
  }

  private handleChangeApiKey(): void {
    this.enableApiKeyEdit();
  }

  private enableApiKeyEdit(): void {
    const settingsInput = this.elements.apiKeySettingsInput as HTMLInputElement;
    const changeBtn = this.elements.changeApiKeySettings as HTMLButtonElement;

    if (settingsInput && changeBtn) {
      // Enable editing
      settingsInput.readOnly = false;
      settingsInput.type = "text";
      settingsInput.value = "";
      settingsInput.placeholder = "Enter your new Gemini API key";
      settingsInput.focus();

      // Change button text to Save
      changeBtn.textContent = "Save";
      changeBtn.className = "btn-primary";

      // Create save handler
      const saveHandler = async () => {
        console.log("Save handler called, settingsInput:", settingsInput);
        console.log("Input value:", settingsInput?.value);
        
        // Get the value BEFORE any UI changes
        const newApiKey = settingsInput.value.trim();
        console.log("Trimmed API key:", newApiKey);
        
        if (!newApiKey) {
          this.showError("Please enter API key");
          return;
        }

        try {
          const isValid = await this.validateApiKey(newApiKey);
          if (!isValid) {
            this.showError("Invalid API key, please check and try again");
            return;
          }

          await ChromeStorage.setApiKey(newApiKey);
          this.showSuccess("API key updated successfully");

          // Only reset UI state AFTER successful save
          this.resetApiKeyEditState(settingsInput, changeBtn, saveHandler, keyHandler);
        } catch (error) {
          console.error("Error updating API key:", error);
          this.showError("Failed to update API key");
        }
      };

      const keyHandler = (e: KeyboardEvent) => {
        if (e.key === "Enter") {
          e.preventDefault();
          saveHandler();
        } else if (e.key === "Escape") {
          e.preventDefault();
          // Cancel editing
          this.resetApiKeyEditState(settingsInput, changeBtn, saveHandler, keyHandler);
        }
      };

      // Replace click handler temporarily
      changeBtn.removeEventListener("click", this.boundHandleChangeApiKey);
      changeBtn.addEventListener("click", saveHandler);
      settingsInput.addEventListener("keydown", keyHandler);
    }
  }

  private resetApiKeyEditState(
    settingsInput: HTMLInputElement,
    changeBtn: HTMLButtonElement,
    saveHandler?: () => void,
    keyHandler?: (e: KeyboardEvent) => void
  ): void {
    // Reset UI state
    settingsInput.type = "password";
    settingsInput.readOnly = true;
    settingsInput.value = "•".repeat(20);
    settingsInput.placeholder = "Your Gemini API key";

    changeBtn.textContent = "Change";
    changeBtn.className = "btn-secondary";

    // Update main API input as well
    const apiKeyInput = this.elements.apiKey as HTMLInputElement;
    if (apiKeyInput) {
      // Get the current API key from storage to update the main input
      ChromeStorage.getApiKey().then(apiKey => {
        if (apiKey && apiKeyInput) {
          apiKeyInput.value = apiKey;
        }
      });
    }

    // Update UI to show status
    this.showApiKeyStatus(true);

    // Remove specific event listeners if provided
    if (saveHandler) {
      changeBtn.removeEventListener("click", saveHandler);
    }
    if (keyHandler) {
      settingsInput.removeEventListener("keydown", keyHandler);
    }

    // Restore original handler
    changeBtn.addEventListener("click", this.boundHandleChangeApiKey);
  }

  private toggleApiKeyVisibility(): void {
    const input = this.elements.apiKey as HTMLInputElement;
    const toggleBtn = this.elements.toggleApiKey as HTMLButtonElement;

    if (input && toggleBtn) {
      if (input.type === "password") {
        input.type = "text";
        toggleBtn.innerHTML = "🙈";
        toggleBtn.title = "Hide API key";
      } else {
        input.type = "password";
        toggleBtn.innerHTML = "👁️";
        toggleBtn.title = "Show API key";
      }
    }
  }

  private showApiKeyInput(): void {
    // Hide API status and show input
    if (this.elements.apiStatus) {
      this.elements.apiStatus.style.display = "none";
    }

    const input = this.elements.apiKey as HTMLInputElement;
    const inputGroup = input?.closest(".input-group") as HTMLElement;

    if (inputGroup) {
      inputGroup.style.display = "flex";
    }

    if (input) {
      input.value = "";
      input.focus();
    }
  }

  private showApiKeyStatus(hasApiKey: boolean): void {
    const input = this.elements.apiKey as HTMLInputElement;
    const inputGroup = input?.closest(".input-group") as HTMLElement;
    const apiStatus = this.elements.apiStatus as HTMLElement;

    if (hasApiKey && apiStatus) {
      // Show status, hide input
      apiStatus.style.display = "flex";
      if (inputGroup) {
        inputGroup.style.display = "none";
      }
    } else {
      // Show input, hide status
      if (apiStatus) {
        apiStatus.style.display = "none";
      }
      if (inputGroup) {
        inputGroup.style.display = "flex";
      }
    }
  }

  private async switchMode(mode: "overall" | "direct"): Promise<void> {
    await ChromeStorage.setTryOnMode(mode);
    this.updateModeUI(mode);
  }

  private updateModeUI(mode: "overall" | "direct"): void {
    const overallBtn = this.elements.overallModeBtn;
    const directBtn = this.elements.directModeBtn;
    const modeDescription = this.elements.modeDescriptionInline;

    if (overallBtn && directBtn) {
      overallBtn.classList.toggle("active", mode === "overall");
      directBtn.classList.toggle("active", mode === "direct");
    }

    if (modeDescription) {
      modeDescription.textContent =
        mode === "direct"
          ? "Precise replacement: Swap specific clothing items while keeping everything else identical"
          : "Style transformation: Complete outfit makeover with scene and lighting adaptation";
    }
  }

  private async validateApiKey(apiKey: string): Promise<boolean> {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
      );
      return response.ok;
    } catch {
      return false;
    }
  }
}

// Initialize popup
document.addEventListener("DOMContentLoaded", () => {
  try {
    new SimplePopupController();
  } catch (error) {
    console.error("Error creating SimplePopupController:", error);
  }
});
