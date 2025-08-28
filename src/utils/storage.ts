import { StorageData, UserSettings } from '../types';

export class ChromeStorage {
  static async get<K extends keyof StorageData>(keys: K[]): Promise<Pick<StorageData, K>> {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (result) => {
        resolve(result as Pick<StorageData, K>);
      });
    });
  }

  static async set(data: Partial<StorageData>): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, resolve);
    });
  }

  static async remove(keys: (keyof StorageData)[]): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.local.remove(keys, resolve);
    });
  }

  static async clear(): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.local.clear(resolve);
    });
  }

  // 專用方法
  static async getUserPhoto(): Promise<string | undefined> {
    const result = await this.get(['userPhoto']);
    return result.userPhoto;
  }

  static async setUserPhoto(photoData: string): Promise<void> {
    await this.set({ userPhoto: photoData });
  }

  static async clearUserPhoto(): Promise<void> {
    await this.remove(['userPhoto']);
  }

  static async getApiKey(): Promise<string | undefined> {
    const result = await this.get(['apiKey']);
    return result.apiKey;
  }

  static async setApiKey(apiKey: string): Promise<void> {
    await this.set({ apiKey });
  }

  static async getSettings(): Promise<UserSettings> {
    const result = await this.get(['settings']);
    return result.settings || {};
  }

  static async setSettings(settings: Partial<UserSettings>): Promise<void> {
    const currentSettings = await this.getSettings();
    await this.set({ 
      settings: { 
        ...currentSettings, 
        ...settings,
        lastUsed: Date.now()
      } 
    });
  }

  static async getDefaultPrompt(): Promise<string | undefined> {
    const result = await this.get(['defaultPrompt']);
    return result.defaultPrompt;
  }

  static async setDefaultPrompt(prompt: string): Promise<void> {
    await this.set({ defaultPrompt: prompt });
  }

  static async clearDefaultPrompt(): Promise<void> {
    await this.remove(['defaultPrompt']);
  }

  static async isConfigured(): Promise<boolean> {
    const [userPhoto, apiKey] = await Promise.all([
      this.getUserPhoto(),
      this.getApiKey()
    ]);
    return Boolean(userPhoto && apiKey);
  }
}

// 監聽存儲變化
export function onStorageChanged(
  callback: (changes: { [key: string]: chrome.storage.StorageChange }) => void
): void {
  chrome.storage.onChanged.addListener(callback);
}

// 存儲配額管理
export class StorageQuotaManager {
  static async getUsage(): Promise<number> {
    return new Promise((resolve) => {
      chrome.storage.local.getBytesInUse((bytes) => {
        resolve(bytes);
      });
    });
  }

  static async getQuota(): Promise<number> {
    // Chrome local storage 配額通常是 5MB
    return chrome.storage.local.QUOTA_BYTES || 5 * 1024 * 1024;
  }

  static async getUsagePercentage(): Promise<number> {
    const [usage, quota] = await Promise.all([
      this.getUsage(),
      this.getQuota()
    ]);
    return (usage / quota) * 100;
  }

  static async isNearLimit(threshold: number = 80): Promise<boolean> {
    const usage = await this.getUsagePercentage();
    return usage > threshold;
  }

  static async cleanup(): Promise<void> {
    // 清理舊的設置和數據
    const settings = await ChromeStorage.getSettings();
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    if (settings.lastUsed && settings.lastUsed < oneWeekAgo) {
      await ChromeStorage.remove(['userPhoto']);
      console.log('清理了過期的用戶照片');
    }
  }
}
