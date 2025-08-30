import { StorageData, UserSettings, TryOnMode } from "../types";

/**
 * Chrome Extension Storage abstraction layer
 * Provides type-safe operations over Chrome storage API
 */
export class ChromeStorage {
  private static readonly DEFAULT_TRY_ON_MODE: TryOnMode = "overall";

  /**
   * Generic storage getter with type safety
   */
  private static promisify<T>(
    operation: (callback: (result: T) => void) => void
  ): Promise<T> {
    return new Promise((resolve) => {
      operation(resolve);
    });
  }

  static get<K extends keyof StorageData>(
    keys: K[]
  ): Promise<Pick<StorageData, K>> {
    return this.promisify<Pick<StorageData, K>>((callback) => {
      chrome.storage.local.get(keys, (result) => {
        callback(result as Pick<StorageData, K>);
      });
    });
  }

  static set(data: Partial<StorageData>): Promise<void> {
    return this.promisify<void>((callback) => {
      chrome.storage.local.set(data, callback);
    });
  }

  static remove(keys: (keyof StorageData)[]): Promise<void> {
    return this.promisify<void>((callback) => {
      chrome.storage.local.remove(keys, callback);
    });
  }

  static clear(): Promise<void> {
    return this.promisify<void>((callback) => {
      chrome.storage.local.clear(callback);
    });
  }

  // User Photo Management
  static async getUserPhoto(): Promise<string | undefined> {
    const result = await this.get(["userPhoto"]);
    return result.userPhoto;
  }

  static async setUserPhoto(photoData: string): Promise<void> {
    if (!photoData?.trim()) {
      throw new Error("Photo data cannot be empty");
    }

    if (!this.isValidDataUrl(photoData)) {
      throw new Error("Invalid photo data format");
    }

    await this.set({ userPhoto: photoData });
  }

  static async clearUserPhoto(): Promise<void> {
    await this.remove(["userPhoto"]);
  }

  // API Key Management
  static async getApiKey(): Promise<string | undefined> {
    const result = await this.get(["apiKey"]);
    return result.apiKey;
  }

  static async setApiKey(apiKey: string): Promise<void> {
    if (!apiKey?.trim()) {
      throw new Error("API key cannot be empty");
    }

    await this.set({ apiKey: apiKey.trim() });
  }

  // Settings Management
  static async getSettings(): Promise<UserSettings> {
    const result = await this.get(["settings"]);
    return result.settings || {};
  }

  static async updateSettings(settings: Partial<UserSettings>): Promise<void> {
    const currentSettings = await this.getSettings();
    const updatedSettings: UserSettings = {
      ...currentSettings,
      ...settings,
      lastUsed: Date.now(),
    };

    await this.set({ settings: updatedSettings });
  }

  // Alias for backward compatibility
  static setSettings(settings: Partial<UserSettings>): Promise<void> {
    return this.updateSettings(settings);
  }

  // Default Prompt Management
  static async getDefaultPrompt(): Promise<string | undefined> {
    const result = await this.get(["defaultPrompt"]);
    return result.defaultPrompt;
  }

  static async setDefaultPrompt(prompt: string): Promise<void> {
    const cleanPrompt = prompt.trim();

    if (cleanPrompt.length > 1000) {
      throw new Error("Default prompt too long (max 1000 characters)");
    }

    if (cleanPrompt) {
      await this.set({ defaultPrompt: cleanPrompt });
    } else {
      await this.remove(["defaultPrompt"]);
    }
  }

  static async clearDefaultPrompt(): Promise<void> {
    await this.remove(["defaultPrompt"]);
  }

  // Try-On Mode Management
  static async getTryOnMode(): Promise<TryOnMode> {
    const settings = await this.getSettings();
    return settings.tryOnMode || this.DEFAULT_TRY_ON_MODE;
  }

  static async setTryOnMode(mode: TryOnMode): Promise<void> {
    await this.updateSettings({ tryOnMode: mode });
  }

  // Configuration Status
  static async isConfigured(): Promise<boolean> {
    const [userPhoto, apiKey] = await Promise.all([
      this.getUserPhoto(),
      this.getApiKey(),
    ]);
    return Boolean(userPhoto && apiKey);
  }

  // Helper methods
  private static isValidDataUrl(dataUrl: string): boolean {
    return /^data:image\/(jpeg|jpg|png|webp);base64,/.test(dataUrl);
  }
}

/**
 * Storage event listener utility
 */
export class StorageEventManager {
  static addChangeListener(
    callback: (changes: { [key: string]: chrome.storage.StorageChange }) => void
  ): void {
    chrome.storage.onChanged.addListener(callback);
  }

  static removeChangeListener(
    callback: (changes: { [key: string]: chrome.storage.StorageChange }) => void
  ): void {
    chrome.storage.onChanged.removeListener(callback);
  }
}

/**
 * Storage quota and cleanup management
 */
export class StorageQuotaManager {
  private static readonly QUOTA_BYTES = 5 * 1024 * 1024; // 5MB
  private static readonly DEFAULT_THRESHOLD = 80; // 80%
  private static readonly CLEANUP_EXPIRY_DAYS = 7;

  static getUsage(): Promise<number> {
    return new Promise((resolve) => {
      chrome.storage.local.getBytesInUse(resolve);
    });
  }

  static getQuota(): Promise<number> {
    return Promise.resolve(
      chrome.storage.local.QUOTA_BYTES || this.QUOTA_BYTES
    );
  }

  static async getUsagePercentage(): Promise<number> {
    const [usage, quota] = await Promise.all([
      this.getUsage(),
      this.getQuota(),
    ]);
    return Math.round((usage / quota) * 100);
  }

  static async isNearLimit(
    threshold = this.DEFAULT_THRESHOLD
  ): Promise<boolean> {
    const usage = await this.getUsagePercentage();
    return usage > threshold;
  }

  static async performCleanup(): Promise<{
    cleaned: boolean;
    itemsRemoved: string[];
  }> {
    const settings = await ChromeStorage.getSettings();
    const expiryTime =
      Date.now() - this.CLEANUP_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
    const itemsRemoved: string[] = [];

    if (settings.lastUsed && settings.lastUsed < expiryTime) {
      await ChromeStorage.clearUserPhoto();
      itemsRemoved.push("userPhoto");
    }

    return {
      cleaned: itemsRemoved.length > 0,
      itemsRemoved,
    };
  }

  // Alias for backward compatibility
  static cleanup(): Promise<{
    cleaned: boolean;
    itemsRemoved: string[];
  }> {
    return this.performCleanup();
  }
}

// Legacy compatibility
export const onStorageChanged = StorageEventManager.addChangeListener;
