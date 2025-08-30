import { ChromeMessage, NotificationOptions } from "./types";
import "./content.css";

/**
 * Constants for DOM elements and styling
 */
const DOM_CONFIG = {
  CLASS_PREFIX: "afto",
  MODAL_ID: "afto-virtual-tryon-modal",
  NOTIFICATION_ID: "afto-virtual-tryon-notification",
  ICON_PATH: "icons/icon128.png",
} as const;

/**
 * Constants for notification configuration
 */
const NOTIFICATION_CONFIG = {
  DEFAULT_DURATION: 5000,
  SUCCESS_DURATION: 3000,
  ICONS: {
    success: "✅",
    error: "⚠️",
    warning: "⚡",
    info: "ℹ️",
  },
} as const;

/**
 * Utility class for DOM operations
 */
class DOMUtils {
  /**
   * Creates an HTML element with specified properties
   */
  static createElement(
    tag: string,
    className: string,
    innerHTML: string
  ): HTMLElement {
    const element = document.createElement(tag);
    element.className = className;
    element.innerHTML = innerHTML;
    return element;
  }

  /**
   * Removes all elements matching the selector
   */
  static removeElements(selector: string): void {
    document.querySelectorAll(selector).forEach((element) => element.remove());
  }

  /**
   * Safely sets background image for an element
   */
  static setBackgroundImage(
    element: HTMLElement | null,
    imageUrl: string
  ): void {
    if (element) {
      element.style.backgroundImage = `url(${imageUrl})`;
    }
  }
}

/**
 * Factory class for creating modal content
 */
class ModalFactory {
  /**
   * Creates loading modal HTML
   */
  static createLoadingModal(): string {
    return `
      <div class="afto-modal-overlay">
        <div class="afto-modal-content afto-loading">
          <div class="afto-loading-animation">
            <div class="afto-loading-icon"></div>
            <div class="afto-loading-text">AI is generating your try-on...</div>
            <div class="afto-loading-bar">
              <div class="afto-loading-progress"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Creates result modal HTML with image
   */
  static createResultModal(imageUrl: string): string {
    return `
      <div class="afto-modal-overlay">
        <div class="afto-modal-content afto-result">
          <div class="afto-modal-header">
            <h3>✨ Virtual Try-On Result</h3>
            <button class="afto-close-btn" data-action="close">✕</button>
          </div>
          <div class="afto-result-image-container">
            <img src="${imageUrl}" alt="Try-on result" class="afto-result-image">
          </div>
          <div class="afto-result-actions">
            <button class="afto-action-btn afto-download-btn" data-action="download" data-url="${imageUrl}">
              📥 Download
            </button>
            <button class="afto-action-btn afto-share-btn" data-action="share" data-url="${imageUrl}">
              📤 Share
            </button>
            <button class="afto-action-btn custom-btn" data-action="custom">
              ✏️ Custom Prompt
            </button>
            <button class="afto-action-btn afto-retry-btn" data-action="retry">
              🔄 Try Again
            </button>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Creates error modal HTML
   */
  static createErrorModal(errorMessage: string): string {
    const formattedMessage = errorMessage.replace(/\n/g, "<br>");

    return `
      <div class="afto-modal-overlay">
        <div class="afto-modal-content afto-error-modal">
          <div class="afto-modal-header">
            <h3>❌ Try-On Failed</h3>
            <button class="afto-close-btn" data-action="close">✕</button>
          </div>
          <div class="afto-error-content">
            <div class="afto-error-message">${formattedMessage}</div>
          </div>
          <div class="afto-error-actions">
            <button class="afto-action-btn afto-retry-btn" data-action="retry">
              🔄 Try Again
            </button>
            <button class="afto-action-btn afto-settings-btn" data-action="settings">
              ⚙️ Extension Settings
            </button>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Creates custom prompt modal HTML
   */
  static createCustomPromptModal(): string {
    return `
      <div class="afto-modal-overlay">
        <div class="afto-modal-content afto-result">
          <div class="afto-modal-header">
            <h3>Custom Prompt</h3>
            <button class="afto-close-btn" data-action="close-custom">×</button>
          </div>
          <div class="afto-result-text-container">
            <div class="afto-result-note">
              <label for="customPromptTextarea">Describe your desired try-on effect:</label>
              <textarea id="customPromptTextarea" placeholder="e.g., more casual style, outdoor scene, warm lighting..." rows="4" style="width: 100%; margin-top: 8px; padding: 10px; border: 1px solid #ddd; border-radius: 6px; font-family: inherit; resize: vertical;"></textarea>
            </div>
          </div>
          <div class="afto-result-actions">
            <button class="afto-action-btn" data-action="cancel-custom">Cancel</button>
            <button class="afto-action-btn" data-action="generate-custom" style="background: #635BFF; color: white;">Regenerate</button>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Creates text-only result modal HTML
   */
  static createTextResultModal(message: string): string {
    return `
      <div class="afto-modal-overlay">
        <div class="afto-modal-content afto-result">
          <div class="afto-modal-header">
            <h3>✨ Processing Result</h3>
            <button class="afto-close-btn" data-action="close">✕</button>
          </div>
          <div class="afto-result-text-container">
            <div class="afto-result-message">${message}</div>
            <div class="afto-result-note">
              <strong>Tip:</strong> Try using clearer photos or adjust the pose and angle in the image.
            </div>
          </div>
          <div class="afto-result-actions">
            <button class="afto-action-btn afto-retry-btn" data-action="retry">
              🔄 Try Again
            </button>
          </div>
        </div>
      </div>
    `;
  }
}

/**
 * Main content script class following Clean Code principles
 */
class ContentScript {
  private static instance: ContentScript;
  private tryOnModal: HTMLElement | null = null;
  private currentUserPhoto: string | null = null;
  private currentClothingImage: string | null = null;

  /**
   * Singleton pattern implementation
   */
  public static getInstance(): ContentScript {
    if (!ContentScript.instance) {
      ContentScript.instance = new ContentScript();
    }
    return ContentScript.instance;
  }

  /**
   * Initializes the content script
   */
  public initialize(): void {
    this.setupMessageListener();
    this.setupGlobalFunctions();
  }

  /**
   * Sets up Chrome message listener
   */
  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener(
      (message: ChromeMessage, _sender, _sendResponse) => {
        this.handleMessage(message);
      }
    );
  }

  /**
   * Handles incoming Chrome messages
   */
  private async handleMessage(message: ChromeMessage): Promise<void> {
    try {
      switch (message.action) {
        case "startTryOn":
          await this.handleVirtualTryOn(message);
          break;
        case "showError":
          this.showNotification({ message: message.message, type: "error" });
          break;
        default:
          console.warn("Unknown message action:", message.action);
      }
    } catch (error) {
      console.error("Error handling message:", error);
      this.showNotification({
        message: "An unexpected error occurred",
        type: "error",
      });
    }
  }

  /**
   * Handles virtual try-on request
   */
  private async handleVirtualTryOn(
    data: Extract<ChromeMessage, { action: "startTryOn" }>
  ): Promise<void> {
    try {
      this.storeCurrentImages(data);
      this.showLoadingModal();
      await this.processVirtualTryOn(data);
    } catch (error) {
      this.handleVirtualTryOnError(error);
    }
  }

  /**
   * Stores current images for retry functionality
   */
  private storeCurrentImages(
    data: Extract<ChromeMessage, { action: "startTryOn" }>
  ): void {
    this.currentUserPhoto = data.userPhoto;
    this.currentClothingImage = data.clothingImageUrl;
  }

  /**
   * Processes the virtual try-on request via background script
   */
  private async processVirtualTryOn(
    data: Extract<ChromeMessage, { action: "startTryOn" }>
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          action: "processVirtualTryOn",
          userPhoto: data.userPhoto,
          clothingImageUrl: data.clothingImageUrl,
        },
        (response) => {
          this.hideLoadingModal();

          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }

          if (response?.success && response.result) {
            this.showTryOnResult(response.result);
            resolve();
          } else {
            this.showErrorModal(response?.error || "Unknown error");
            reject(new Error(response?.error || "Unknown error"));
          }
        }
      );
    });
  }

  /**
   * Handles errors during virtual try-on processing
   */
  private handleVirtualTryOnError(error: unknown): void {
    this.hideLoadingModal();
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    this.showNotification({
      message: `Processing error: ${errorMessage}`,
      type: "error",
    });
  }

  /**
   * Shows the loading modal
   */
  private showLoadingModal(): void {
    this.removeExistingModal();

    const modalContent = ModalFactory.createLoadingModal();
    this.tryOnModal = DOMUtils.createElement(
      "div",
      DOM_CONFIG.MODAL_ID,
      modalContent
    );

    this.configureLoadingIcon();
    document.body.appendChild(this.tryOnModal);
  }

  /**
   * Configures the loading icon with extension logo
   */
  private configureLoadingIcon(): void {
    const loadingIcon = this.tryOnModal?.querySelector(
      ".afto-loading-icon"
    ) as HTMLElement;
    const iconUrl = chrome.runtime.getURL(DOM_CONFIG.ICON_PATH);
    DOMUtils.setBackgroundImage(loadingIcon, iconUrl);
  }

  /**
   * Hides the loading modal
   */
  private hideLoadingModal(): void {
    this.removeExistingModal();
  }

  /**
   * Shows the try-on result modal
   */
  private showTryOnResult(result: any): void {
    this.removeExistingModal();

    const imageUrl = result.output_image || result.image_url;
    const modalContent = imageUrl
      ? ModalFactory.createResultModal(imageUrl)
      : ModalFactory.createTextResultModal(
          result.message || "Failed to generate try-on image"
        );

    this.tryOnModal = DOMUtils.createElement(
      "div",
      DOM_CONFIG.MODAL_ID,
      modalContent
    );
    this.attachResultEventListeners();
    this.attachBackdropCloseListener();

    document.body.appendChild(this.tryOnModal);
  }

  /**
   * Attaches event listeners to result modal buttons
   */
  private attachResultEventListeners(): void {
    this.tryOnModal?.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const action = target.getAttribute("data-action");
      const url = target.getAttribute("data-url");

      this.handleResultAction(action, url);
    });
  }

  /**
   * Handles result modal actions
   */
  private handleResultAction(action: string | null, url: string | null): void {
    switch (action) {
      case "close":
        this.removeExistingModal();
        break;
      case "retry":
        this.handleRetryAction();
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
  }

  /**
   * Handles retry action
   */
  private handleRetryAction(): void {
    this.removeExistingModal();

    if (this.currentUserPhoto && this.currentClothingImage) {
      this.handleVirtualTryOn({
        action: "startTryOn",
        userPhoto: this.currentUserPhoto,
        clothingImageUrl: this.currentClothingImage,
      });
    }
  }

  /**
   * Shows the error modal
   */
  private showErrorModal(errorMessage: string): void {
    this.removeExistingModal();

    const modalContent = ModalFactory.createErrorModal(errorMessage);
    this.tryOnModal = DOMUtils.createElement(
      "div",
      DOM_CONFIG.MODAL_ID,
      modalContent
    );

    this.attachErrorEventListeners();
    this.attachBackdropCloseListener();

    document.body.appendChild(this.tryOnModal);
  }

  /**
   * Attaches event listeners to error modal buttons
   */
  private attachErrorEventListeners(): void {
    this.tryOnModal?.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const action = target.getAttribute("data-action");

      this.handleErrorAction(action);
    });
  }

  /**
   * Handles error modal actions
   */
  private handleErrorAction(action: string | null): void {
    switch (action) {
      case "close":
        this.removeExistingModal();
        break;
      case "retry":
        this.handleRetryAction();
        break;
      case "settings":
        this.openExtensionSettings();
        this.removeExistingModal();
        break;
    }
  }

  /**
   * Opens extension settings
   */
  private openExtensionSettings(): void {
    if (chrome.runtime) {
      chrome.runtime.sendMessage({ action: "openSettings" });
    }
  }

  /**
   * Attaches backdrop click listener to close modal
   */
  private attachBackdropCloseListener(): void {
    this.tryOnModal
      ?.querySelector(".afto-modal-overlay")
      ?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) {
          this.removeExistingModal();
        }
      });
  }

  /**
   * Shows a notification toast
   */
  private showNotification(options: NotificationOptions): void {
    const {
      message,
      type = "info",
      duration = NOTIFICATION_CONFIG.DEFAULT_DURATION,
    } = options;

    const icon = this.getNotificationIcon(type);
    const notification = DOMUtils.createElement(
      "div",
      DOM_CONFIG.NOTIFICATION_ID,
      `
      <div class="afto-notification-content ${type}">
        <span class="afto-notification-icon">${icon}</span>
        <span class="afto-notification-text">${message}</span>
        <button class="afto-notification-close" data-action="close-notification">✕</button>
      </div>
    `
    );

    this.attachNotificationListeners(notification);
    document.body.appendChild(notification);
    this.scheduleNotificationRemoval(notification, duration);
  }

  /**
   * Gets the appropriate icon for notification type
   */
  private getNotificationIcon(type: string): string {
    return (
      NOTIFICATION_CONFIG.ICONS[
        type as keyof typeof NOTIFICATION_CONFIG.ICONS
      ] || NOTIFICATION_CONFIG.ICONS.info
    );
  }

  /**
   * Attaches click listeners to notification
   */
  private attachNotificationListeners(notification: HTMLElement): void {
    notification.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      if (target.getAttribute("data-action") === "close-notification") {
        notification.remove();
      }
    });
  }

  /**
   * Schedules automatic removal of notification
   */
  private scheduleNotificationRemoval(
    notification: HTMLElement,
    duration: number
  ): void {
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, duration);
  }

  /**
   * Downloads the try-on result image
   */
  private downloadImage(imageUrl: string): void {
    try {
      const link = this.createDownloadLink(imageUrl);
      this.triggerDownload(link);

      this.showNotification({
        message: "Image download started",
        type: "success",
        duration: NOTIFICATION_CONFIG.SUCCESS_DURATION,
      });
    } catch (error) {
      this.showNotification({
        message: "Download failed. Please try again.",
        type: "error",
      });
    }
  }

  /**
   * Creates a download link element
   */
  private createDownloadLink(imageUrl: string): HTMLAnchorElement {
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `virtual-tryon-${Date.now()}.png`;
    return link;
  }

  /**
   * Triggers the download by simulating click
   */
  private triggerDownload(link: HTMLAnchorElement): void {
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Shares the try-on result image
   */
  private async shareImage(imageUrl: string): Promise<void> {
    try {
      const shared = await this.tryNativeShare(imageUrl);
      if (!shared) {
        await this.fallbackToClipboard(imageUrl);
      }
    } catch (error) {
      console.error("Share failed:", error);
      this.showNotification({
        message: "Share feature temporarily unavailable",
        type: "error",
      });
    }
  }

  /**
   * Attempts native sharing if supported
   */
  private async tryNativeShare(imageUrl: string): Promise<boolean> {
    if (!navigator.share || !navigator.canShare) {
      return false;
    }

    const blob = await fetch(imageUrl).then((r) => r.blob());
    const file = new File([blob], "virtual-tryon.png", { type: "image/png" });

    if (navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: "My Virtual Try-On Result",
        text: "Check out my AI try-on result!",
        files: [file],
      });
      return true;
    }

    return false;
  }

  /**
   * Fallback to clipboard copy
   */
  private async fallbackToClipboard(imageUrl: string): Promise<void> {
    await navigator.clipboard.writeText(imageUrl);
    this.showNotification({
      message: "Image link copied to clipboard!",
      type: "success",
      duration: NOTIFICATION_CONFIG.SUCCESS_DURATION,
    });
  }

  /**
   * Shows the custom prompt input modal
   */
  private showCustomPromptInput(): void {
    const modalContent = ModalFactory.createCustomPromptModal();
    const customPromptModal = DOMUtils.createElement(
      "div",
      DOM_CONFIG.MODAL_ID,
      modalContent
    );

    this.attachCustomPromptListeners(customPromptModal);
    this.attachCustomPromptBackdropListener(customPromptModal);

    document.body.appendChild(customPromptModal);
  }

  /**
   * Attaches event listeners to custom prompt modal
   */
  private attachCustomPromptListeners(modal: HTMLElement): void {
    modal.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const action = target.getAttribute("data-action");

      this.handleCustomPromptAction(action, modal);
    });
  }

  /**
   * Handles custom prompt modal actions
   */
  private handleCustomPromptAction(
    action: string | null,
    modal: HTMLElement
  ): void {
    switch (action) {
      case "close-custom":
      case "cancel-custom":
        modal.remove();
        break;
      case "generate-custom":
        this.handleCustomGeneration();
        break;
    }
  }

  /**
   * Attaches backdrop listener for custom prompt modal
   */
  private attachCustomPromptBackdropListener(modal: HTMLElement): void {
    modal
      .querySelector(".afto-modal-overlay")
      ?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) {
          modal.remove();
        }
      });
  }

  /**
   * Handles custom generation request
   */
  private async handleCustomGeneration(): Promise<void> {
    const customPrompt = this.getCustomPromptValue();

    if (!this.validateCustomPrompt(customPrompt)) {
      return;
    }

    this.closeCustomPromptModal();

    try {
      await this.processCustomTryOn(customPrompt);
    } catch (error) {
      console.error("Custom prompt error:", error);
      this.showErrorModal("Error processing custom requirements");
    }
  }

  /**
   * Gets the custom prompt value from textarea
   */
  private getCustomPromptValue(): string {
    const textarea = document.getElementById(
      "customPromptTextarea"
    ) as HTMLTextAreaElement;
    return textarea?.value.trim() || "";
  }

  /**
   * Validates the custom prompt input
   */
  private validateCustomPrompt(customPrompt: string): boolean {
    if (!customPrompt) {
      this.showNotification({
        message: "Please enter custom requirements",
        type: "error",
      });
      return false;
    }
    return true;
  }

  /**
   * Closes the custom prompt modal
   */
  private closeCustomPromptModal(): void {
    const customModal = document.querySelector(`.${DOM_CONFIG.MODAL_ID}`);
    customModal?.remove();
  }

  /**
   * Processes custom try-on with provided prompt
   */
  private async processCustomTryOn(customPrompt: string): Promise<void> {
    this.showLoadingModal();

    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          action: "processVirtualTryOn",
          userPhoto: this.currentUserPhoto,
          clothingImageUrl: this.currentClothingImage,
          customPrompt: customPrompt,
        },
        (response) => {
          this.hideLoadingModal();

          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }

          if (response?.success && response.result) {
            this.showTryOnResult(response.result);
            resolve();
          } else {
            this.showErrorModal(
              `Custom try-on failed: ${response?.error || "Unknown error"}`
            );
            reject(new Error(response?.error || "Unknown error"));
          }
        }
      );
    });
  }

  /**
   * Removes existing modal from DOM
   */
  private removeExistingModal(): void {
    if (this.tryOnModal?.parentElement) {
      this.tryOnModal.remove();
      this.tryOnModal = null;
    }

    // Also remove any orphaned modals
    DOMUtils.removeElements(`.${DOM_CONFIG.MODAL_ID}`);
  }

  /**
   * Sets up global functions for backward compatibility
   */
  private setupGlobalFunctions(): void {
    const globalWindow = window as any;
    globalWindow.downloadTryOnResult = this.downloadImage.bind(this);
    globalWindow.shareTryOnResult = this.shareImage.bind(this);
  }
}

/**
 * Initialize content script when DOM is ready
 */
async function initializeContentScript(): Promise<void> {
  try {
    const contentScript = ContentScript.getInstance();
    contentScript.initialize();
  } catch (error) {
    console.error("Failed to initialize content script:", error);
  }
}

// Initialize immediately or when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeContentScript);
} else {
  initializeContentScript();
}
