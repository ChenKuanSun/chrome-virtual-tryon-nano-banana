import { ChromeStorage, StorageQuotaManager } from "../src/utils/storage";
import { generateVirtualTryOn } from "../src/utils/gemini-service";

// Mock Chrome APIs
const mockChromeStorage = {
  local: {
    get: jest.fn(),
    set: jest.fn(),
    remove: jest.fn(),
    clear: jest.fn(),
    getBytesInUse: jest.fn(),
    QUOTA_BYTES: 5 * 1024 * 1024,
  },
  onChanged: {
    addListener: jest.fn(),
    removeListener: jest.fn(),
  },
};

// Mock Google GenAI
jest.mock("@google/genai", () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: jest.fn(),
    },
  })),
}));

describe("Integration Tests", () => {
  beforeAll(() => {
    global.chrome = {
      storage: mockChromeStorage,
      ...mockChromeStorage,
    } as any;
    global.FileReader = class {
      readAsDataURL = jest.fn();
      onload: ((event: any) => void) | null = null;
      onerror: ((event: any) => void) | null = null;
      result: string | null = null;
    } as any;

    global.File = class {
      constructor(
        public parts: any[],
        public name: string,
        public options?: any
      ) {}
      type = "image/jpeg";
      size = 1024;
    } as any;

    global.atob = jest.fn((_str: string) => "decoded-data");
    global.Uint8Array = Array as any;
  });

  beforeEach(() => {
    jest.clearAllMocks();

    // Default successful storage responses
    mockChromeStorage.local.get.mockImplementation((_keys, callback) => {
      callback({});
    });
    mockChromeStorage.local.set.mockImplementation((_data, callback) => {
      callback();
    });
    mockChromeStorage.local.remove.mockImplementation((_keys, callback) => {
      callback();
    });
    mockChromeStorage.local.getBytesInUse.mockImplementation((callback) => {
      callback(1024);
    });
  });

  describe("Complete User Setup Flow", () => {
    it("should handle complete user onboarding process", async () => {
      const apiKey = "test-api-key-123";
      const userPhoto = "data:image/jpeg;base64,testphoto123";

      // Step 1: Save API key
      await ChromeStorage.setApiKey(apiKey);
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        { apiKey: apiKey },
        expect.any(Function)
      );

      // Step 2: Save user photo
      await ChromeStorage.setUserPhoto(userPhoto);
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        { userPhoto: userPhoto },
        expect.any(Function)
      );

      // Step 3: Update settings with preferences
      const settings = { tryOnMode: "direct" as const };
      await ChromeStorage.updateSettings(settings);
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        {
          settings: expect.objectContaining({
            tryOnMode: "direct",
            lastUsed: expect.any(Number),
          }),
        },
        expect.any(Function)
      );

      // Step 4: Verify configuration is complete
      mockChromeStorage.local.get
        .mockImplementationOnce((_keys, callback) => {
          callback({ userPhoto });
        })
        .mockImplementationOnce((_keys, callback) => {
          callback({ apiKey });
        });

      const isConfigured = await ChromeStorage.isConfigured();
      expect(isConfigured).toBe(true);
    });

    it("should handle incomplete configuration gracefully", async () => {
      // Only API key is set, no user photo
      mockChromeStorage.local.get
        .mockImplementationOnce((_keys, callback) => {
          callback({}); // No user photo
        })
        .mockImplementationOnce((_keys, callback) => {
          callback({ apiKey: "test-key" });
        });

      const isConfigured = await ChromeStorage.isConfigured();
      expect(isConfigured).toBe(false);
    });
  });

  describe("Storage Quota Management Integration", () => {
    it("should perform cleanup when storage quota is near limit", async () => {
      // Mock high storage usage (90% of 5MB)
      const highUsage = 4.5 * 1024 * 1024;
      mockChromeStorage.local.getBytesInUse.mockImplementation((callback) => {
        callback(highUsage);
      });

      // Mock old settings that should trigger cleanup
      const oldTimestamp = Date.now() - 8 * 24 * 60 * 60 * 1000; // 8 days ago
      mockChromeStorage.local.get.mockImplementation((_keys, callback) => {
        callback({ settings: { lastUsed: oldTimestamp } });
      });

      // Check if near limit
      const isNearLimit = await StorageQuotaManager.isNearLimit(80);
      expect(isNearLimit).toBe(true);

      // Perform cleanup
      const cleanupResult = await StorageQuotaManager.performCleanup();

      expect(cleanupResult.cleaned).toBe(true);
      expect(cleanupResult.itemsRemoved).toContain("userPhoto");
      expect(mockChromeStorage.local.remove).toHaveBeenCalledWith(
        ["userPhoto"],
        expect.any(Function)
      );
    });

    it("should not cleanup recent data even when quota is high", async () => {
      // Mock high storage usage
      const highUsage = 4.5 * 1024 * 1024;
      mockChromeStorage.local.getBytesInUse.mockImplementation((callback) => {
        callback(highUsage);
      });

      // Mock recent settings
      const recentTimestamp = Date.now() - 1 * 24 * 60 * 60 * 1000; // 1 day ago
      mockChromeStorage.local.get.mockImplementation((_keys, callback) => {
        callback({ settings: { lastUsed: recentTimestamp } });
      });

      const cleanupResult = await StorageQuotaManager.performCleanup();

      expect(cleanupResult.cleaned).toBe(false);
      expect(cleanupResult.itemsRemoved).toHaveLength(0);
      expect(mockChromeStorage.local.remove).not.toHaveBeenCalled();
    });
  });

  describe("Virtual Try-On End-to-End Flow", () => {
    it("should handle complete virtual try-on process", async () => {
      // Setup: User has API key configured
      const apiKey = "test-api-key";
      mockChromeStorage.local.get.mockImplementation((keys, callback) => {
        if (keys.includes("apiKey")) {
          callback({ apiKey });
        } else if (keys.includes("settings")) {
          callback({ settings: { tryOnMode: "overall" } });
        } else if (keys.includes("defaultPrompt")) {
          callback({ defaultPrompt: "" });
        } else {
          callback({});
        }
      });

      // Mock successful AI response
      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "generated-result-data",
                  },
                },
              ],
            },
          },
        ],
      });
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      // Mock FileReader for data URL conversion
      const mockFileReader = {
        readAsDataURL: jest.fn(),
        onload: null as any,
        onerror: null as any,
        result: "data:image/jpeg;base64,test-data",
      };
      (global as any).FileReader = jest.fn(() => mockFileReader);

      // Execute virtual try-on
      const userImage = "data:image/jpeg;base64,user123";
      const clothingImage = "data:image/jpeg;base64,clothing456";

      // Simulate FileReader success
      setTimeout(() => {
        mockFileReader.onload?.();
      }, 0);

      const result = await generateVirtualTryOn(userImage, clothingImage);

      // Verify the complete flow
      expect(mockChromeStorage.local.get).toHaveBeenCalledWith(
        ["apiKey"],
        expect.any(Function)
      );
      expect(GoogleGenAI).toHaveBeenCalledWith({ apiKey });
      expect(mockGenerateContent).toHaveBeenCalled();
      expect(result).toBe("data:image/jpeg;base64,generated-result-data");
    });

    it("should handle API key missing scenario", async () => {
      // Setup: No API key configured
      mockChromeStorage.local.get.mockImplementation((_keys, callback) => {
        callback({});
      });

      const userImage = "data:image/jpeg;base64,user123";
      const clothingImage = "data:image/jpeg;base64,clothing456";

      await expect(
        generateVirtualTryOn(userImage, clothingImage)
      ).rejects.toThrow(
        "API Key not configured. Please set your Gemini API key first."
      );
    });
  });

  describe("Error Recovery and Resilience", () => {
    it("should handle Chrome storage errors gracefully", async () => {
      // Mock Chrome storage failure
      mockChromeStorage.local.set.mockImplementation(
        (_data, _callback: () => void) => {
          // Simulate storage error by not calling callback
          throw new Error("Storage quota exceeded");
        }
      );

      await expect(ChromeStorage.setApiKey("test-key")).rejects.toThrow();
    });

    it("should handle network failures during AI generation", async () => {
      // Setup valid configuration
      mockChromeStorage.local.get.mockImplementation((keys, callback) => {
        if (keys.includes("apiKey")) {
          callback({ apiKey: "test-key" });
        } else {
          callback({});
        }
      });

      // Mock network failure
      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest
        .fn()
        .mockRejectedValue(new Error("Network timeout"));
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      const userImage = "data:image/jpeg;base64,user123";
      const clothingImage = "data:image/jpeg;base64,clothing456";

      await expect(
        generateVirtualTryOn(userImage, clothingImage)
      ).rejects.toThrow("Network timeout");
    });
  });

  describe("Settings Persistence and Synchronization", () => {
    it("should maintain settings consistency across operations", async () => {
      const initialSettings = { tryOnMode: "overall" as const };

      // Initial settings save
      await ChromeStorage.updateSettings(initialSettings);

      // Verify settings were saved with timestamp
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        {
          settings: expect.objectContaining({
            ...initialSettings,
            lastUsed: expect.any(Number),
          }),
        },
        expect.any(Function)
      );

      // Mock retrieval of saved settings
      const savedTimestamp = Date.now();
      mockChromeStorage.local.get.mockImplementation((_keys, callback) => {
        callback({
          settings: { ...initialSettings, lastUsed: savedTimestamp },
        });
      });

      // Update with new settings
      const updatedSettings = { tryOnMode: "direct" as const };
      await ChromeStorage.updateSettings(updatedSettings);

      // Verify merge behavior
      expect(mockChromeStorage.local.set).toHaveBeenLastCalledWith(
        {
          settings: expect.objectContaining({
            tryOnMode: "direct",
            lastUsed: expect.any(Number),
          }),
        },
        expect.any(Function)
      );
    });

    it("should handle concurrent settings updates", async () => {
      // Simulate concurrent updates
      const update1 = ChromeStorage.updateSettings({
        tryOnMode: "direct" as const,
      });
      const update2 = ChromeStorage.updateSettings({
        tryOnMode: "overall" as const,
      });

      await Promise.all([update1, update2]);

      // Both operations should have completed
      expect(mockChromeStorage.local.set).toHaveBeenCalledTimes(2);
    });
  });

  describe("Data Validation and Sanitization", () => {
    it("should validate and sanitize user inputs throughout the flow", async () => {
      // Test API key validation
      await expect(ChromeStorage.setApiKey("")).rejects.toThrow(
        "API key cannot be empty"
      );
      await expect(ChromeStorage.setApiKey("   ")).rejects.toThrow(
        "API key cannot be empty"
      );

      // Test photo data validation
      await expect(ChromeStorage.setUserPhoto("")).rejects.toThrow(
        "Photo data cannot be empty"
      );
      await expect(ChromeStorage.setUserPhoto("invalid-data")).rejects.toThrow(
        "Invalid photo data format"
      );

      // Test valid inputs
      await ChromeStorage.setApiKey("  valid-key  ");
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        { apiKey: "valid-key" },
        expect.any(Function)
      );

      await ChromeStorage.setUserPhoto("data:image/jpeg;base64,validdata");
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        { userPhoto: "data:image/jpeg;base64,validdata" },
        expect.any(Function)
      );
    });

    it("should handle prompt length validation", async () => {
      const longPrompt = "x".repeat(1001);

      await expect(ChromeStorage.setDefaultPrompt(longPrompt)).rejects.toThrow(
        "Default prompt too long (max 1000 characters)"
      );

      // Valid prompt should work
      const validPrompt = "x".repeat(500);
      await ChromeStorage.setDefaultPrompt(validPrompt);
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        { defaultPrompt: validPrompt },
        expect.any(Function)
      );
    });
  });

  describe("Performance and Resource Management", () => {
    it("should handle large data efficiently", async () => {
      // Simulate large photo data (1MB base64)
      const largePhotoData =
        "data:image/jpeg;base64," + "x".repeat(1024 * 1024);

      // Should still handle large data within reasonable time
      const startTime = Date.now();
      await ChromeStorage.setUserPhoto(largePhotoData);
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        { userPhoto: largePhotoData },
        expect.any(Function)
      );
    });

    it("should manage memory efficiently during multiple operations", async () => {
      // Perform multiple operations in sequence
      const operations = [];
      for (let i = 0; i < 10; i++) {
        operations.push(
          ChromeStorage.updateSettings({
            tryOnMode: i % 2 === 0 ? "direct" : ("overall" as const),
          })
        );
      }

      await Promise.all(operations);

      // All operations should complete successfully
      expect(mockChromeStorage.local.set).toHaveBeenCalledTimes(10);
    });
  });
});
