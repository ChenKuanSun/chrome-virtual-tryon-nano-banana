import { ChromeStorage, StorageQuotaManager } from "../src/utils/storage";
import {
  generateVirtualTryOn,
  FileConverter,
  ResponseHandler,
} from "../src/utils/gemini-service";

// Mock implementations
const mockChromeStorage = {
  local: {
    get: jest.fn(),
    set: jest.fn(),
    remove: jest.fn(),
    clear: jest.fn(),
    getBytesInUse: jest.fn(),
    QUOTA_BYTES: 5 * 1024 * 1024,
  },
};

jest.mock("@google/genai", () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: jest.fn(),
    },
  })),
}));

describe("Edge Cases and Error Scenarios", () => {
  beforeAll(() => {
    global.chrome = {
      storage: mockChromeStorage,
      ...mockChromeStorage,
    } as any;

    // Mock browser APIs with realistic behaviors
    global.atob = jest.fn((str: string) => {
      if (str === "invalid") {
        throw new Error("The string to be decoded contains invalid characters");
      }
      return "decoded-binary-data";
    });

    global.btoa = jest.fn((_str: string) => "encoded-data");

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

    global.Uint8Array = Array as any;
  });

  beforeEach(() => {
    jest.clearAllMocks();

    // Default successful responses
    mockChromeStorage.local.get.mockImplementation((_keys, callback) => {
      callback({});
    });
    mockChromeStorage.local.set.mockImplementation((_data, callback) => {
      callback();
    });
  });

  describe("Storage Edge Cases", () => {
    it("should handle corrupted storage data", async () => {
      // Mock corrupted settings data
      mockChromeStorage.local.get.mockImplementation((_keys, callback) => {
        callback({ settings: null }); // Corrupted data
      });

      const settings = await ChromeStorage.getSettings();
      expect(settings).toEqual({}); // Should return default empty object
    });

    it("should handle Chrome storage API failures", async () => {
      // Mock Chrome API throwing errors
      mockChromeStorage.local.set.mockImplementation((_data, _callback) => {
        throw new Error("QUOTA_EXCEEDED_ERR");
      });

      await expect(ChromeStorage.setApiKey("test-key")).rejects.toThrow(
        "QUOTA_EXCEEDED_ERR"
      );
    });

    it("should handle extremely large storage operations", async () => {
      // Test with 4MB of data (near Chrome's sync storage limit)
      const largeData = "data:image/jpeg;base64," + "A".repeat(4 * 1024 * 1024);

      await ChromeStorage.setUserPhoto(largeData);
      expect(mockChromeStorage.local.set).toHaveBeenCalledWith(
        { userPhoto: largeData },
        expect.any(Function)
      );
    });

    it("should handle concurrent storage operations safely", async () => {
      let callbackCount = 0;
      mockChromeStorage.local.set.mockImplementation((_data, callback) => {
        // Simulate async behavior with random delays
        setTimeout(() => {
          callbackCount++;
          callback();
        }, Math.random() * 10);
      });

      // Start multiple concurrent operations
      const promises = [
        ChromeStorage.setApiKey("key1"),
        ChromeStorage.setUserPhoto("data:image/jpeg;base64,photo1"),
        ChromeStorage.updateSettings({ tryOnMode: "direct" as const }),
        ChromeStorage.setDefaultPrompt("prompt1"),
      ];

      await Promise.all(promises);
      expect(callbackCount).toBe(4);
    });

    it("should handle invalid data URLs correctly", async () => {
      const testCases = [
        { input: "not-a-data-url", expectError: "Invalid photo data format" },
        {
          input: "data:text/plain;base64,text",
          expectError: "Invalid photo data format",
        },
        {
          input: "data:image/jpeg;base64",
          expectError: "Invalid photo data format",
        },
        {
          input: "data:image/jpeg;base64,",
          expectError: "Invalid photo data format",
        },
      ];

      for (const testCase of testCases) {
        await expect(
          ChromeStorage.setUserPhoto(testCase.input)
        ).rejects.toThrow(testCase.expectError);
      }
    });
  });

  describe("AI Service Edge Cases", () => {
    it("should handle malformed AI responses", async () => {
      const { GoogleGenAI } = require("@google/genai");

      // Test various malformed responses
      const malformedResponses = [
        null,
        undefined,
        {},
        { candidates: null },
        { candidates: [] },
        { candidates: [null] },
        { candidates: [{}] },
        { candidates: [{ content: null }] },
        { candidates: [{ content: { parts: null } }] },
        { candidates: [{ content: { parts: [] } }] },
        { candidates: [{ content: { parts: [{}] } }] },
      ];

      mockChromeStorage.local.get.mockImplementation((keys, callback) => {
        if (keys.includes("apiKey")) {
          callback({ apiKey: "test-key" });
        } else {
          callback({});
        }
      });

      for (const response of malformedResponses) {
        const mockGenerateContent = jest.fn().mockResolvedValue(response);
        GoogleGenAI.mockImplementation(() => ({
          models: { generateContent: mockGenerateContent },
        }));

        await expect(
          generateVirtualTryOn(
            "data:image/jpeg;base64,user",
            "data:image/jpeg;base64,clothing"
          )
        ).rejects.toThrow();
      }
    });

    it("should handle AI safety blocking responses", async () => {
      const { GoogleGenAI } = require("@google/genai");

      const blockedResponse = {
        promptFeedback: {
          blockReason: "SAFETY",
          blockReasonMessage: "Content blocked for safety reasons",
        },
      };

      mockChromeStorage.local.get.mockImplementation((keys, callback) => {
        if (keys.includes("apiKey")) {
          callback({ apiKey: "test-key" });
        } else {
          callback({});
        }
      });

      const mockGenerateContent = jest.fn().mockResolvedValue(blockedResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: { generateContent: mockGenerateContent },
      }));

      await expect(
        generateVirtualTryOn(
          "data:image/jpeg;base64,user",
          "data:image/jpeg;base64,clothing"
        )
      ).rejects.toThrow("Request was blocked. Reason: SAFETY");
    });

    it("should handle different finish reasons correctly", async () => {
      const { GoogleGenAI } = require("@google/genai");

      const finishReasons = ["SAFETY", "RECITATION", "LENGTH", "OTHER"];

      mockChromeStorage.local.get.mockImplementation((keys, callback) => {
        if (keys.includes("apiKey")) {
          callback({ apiKey: "test-key" });
        } else {
          callback({});
        }
      });

      for (const finishReason of finishReasons) {
        const response = {
          candidates: [
            {
              content: { parts: [{ text: "No image generated" }] },
              finishReason,
            },
          ],
        };

        const mockGenerateContent = jest.fn().mockResolvedValue(response);
        GoogleGenAI.mockImplementation(() => ({
          models: { generateContent: mockGenerateContent },
        }));

        await expect(
          generateVirtualTryOn(
            "data:image/jpeg;base64,user",
            "data:image/jpeg;base64,clothing"
          )
        ).rejects.toThrow(
          `Image generation for virtual try-on stopped unexpectedly. Reason: ${finishReason}`
        );
      }
    });

    it("should handle network timeout and retry scenarios", async () => {
      const { GoogleGenAI } = require("@google/genai");

      // Mock network timeout
      const timeoutError = new Error("Network timeout after 30000ms");
      timeoutError.name = "TimeoutError";

      mockChromeStorage.local.get.mockImplementation((keys, callback) => {
        if (keys.includes("apiKey")) {
          callback({ apiKey: "test-key" });
        } else {
          callback({});
        }
      });

      const mockGenerateContent = jest.fn().mockRejectedValue(timeoutError);
      GoogleGenAI.mockImplementation(() => ({
        models: { generateContent: mockGenerateContent },
      }));

      await expect(
        generateVirtualTryOn(
          "data:image/jpeg;base64,user",
          "data:image/jpeg;base64,clothing"
        )
      ).rejects.toThrow("Network timeout after 30000ms");
    });

    it("should handle invalid image data gracefully", async () => {
      const { GoogleGenAI } = require("@google/genai");

      mockChromeStorage.local.get.mockImplementation((keys, callback) => {
        if (keys.includes("apiKey")) {
          callback({ apiKey: "test-key" });
        } else {
          callback({});
        }
      });

      // Mock successful response
      const mockGenerateContent = jest.fn().mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "valid-result",
                  },
                },
              ],
            },
          },
        ],
      });
      GoogleGenAI.mockImplementation(() => ({
        models: { generateContent: mockGenerateContent },
      }));

      // Test with invalid base64 data
      (global.atob as jest.Mock).mockImplementationOnce(() => {
        throw new Error("The string to be decoded contains invalid characters");
      });

      await expect(
        generateVirtualTryOn(
          "data:image/jpeg;base64,invalid",
          "data:image/jpeg;base64,valid"
        )
      ).rejects.toThrow("The string to be decoded contains invalid characters");
    });
  });

  describe("File Conversion Edge Cases", () => {
    it("should handle various MIME types correctly", async () => {
      const testCases = [
        "data:image/jpeg;base64,validdata",
        "data:image/png;base64,validdata",
        "data:image/webp;base64,validdata",
        "data:image/gif;base64,validdata",
      ];

      for (const dataUrl of testCases) {
        const result = FileConverter.dataUrlToImagePart(dataUrl);
        expect(result.inlineData.mimeType).toBe(
          dataUrl.split(";")[0].split(":")[1]
        );
        expect(result.inlineData.data).toBe("validdata");
      }
    });

    it("should handle malformed data URLs", async () => {
      const invalidDataUrls = [
        "not-a-data-url",
        "data:",
        "data:image",
        "data:image/",
        "data:image/jpeg",
        "data:image/jpeg;",
        "data:image/jpeg;base64",
        "data:;base64,data",
        "image/jpeg;base64,data",
      ];

      for (const invalidUrl of invalidDataUrls) {
        expect(() => FileConverter.dataUrlToImagePart(invalidUrl)).toThrow();
      }
    });

    it("should handle File objects with various properties", async () => {
      const mockFileReader = {
        readAsDataURL: jest.fn(),
        onload: null as any,
        onerror: null as any,
        result: "data:image/jpeg;base64,filedata",
      };
      (global as any).FileReader = jest.fn(() => mockFileReader);

      const testFile = new File(["test content"], "test.jpg", {
        type: "image/jpeg",
      });

      // Mock successful file read
      const promise = FileConverter.fileToImagePart(testFile);
      setTimeout(() => mockFileReader.onload?.(), 0);

      const result = await promise;
      expect(result.inlineData.data).toBe("filedata");
      expect(result.inlineData.mimeType).toBe("image/jpeg");
    });

    it("should handle FileReader errors", async () => {
      const mockFileReader = {
        readAsDataURL: jest.fn(),
        onload: null as any,
        onerror: null as any,
        result: null,
      };
      (global as any).FileReader = jest.fn(() => mockFileReader);

      const testFile = new File(["test content"], "test.jpg", {
        type: "image/jpeg",
      });

      const promise = FileConverter.fileToImagePart(testFile);

      // Mock file read error
      setTimeout(() => {
        const error = new Error("File read failed");
        mockFileReader.onerror?.(error);
      }, 0);

      await expect(promise).rejects.toThrow("File read failed");
    });
  });

  describe("Response Handler Edge Cases", () => {
    it("should handle responses with text feedback", async () => {
      const responseWithText = {
        candidates: [
          {
            content: {
              parts: [
                { text: "Cannot generate image due to policy violation" },
              ],
            },
            finishReason: "STOP",
          },
        ],
        text: "Policy violation detected",
        data: null,
        functionCalls: [],
        executableCode: null,
        codeExecutionResult: null,
      };

      expect(() =>
        ResponseHandler.processResponse(responseWithText as any, "test")
      ).toThrow(
        'The AI model did not return an image for test. The model responded with text: "Policy violation detected"'
      );
    });

    it("should handle empty responses", async () => {
      const emptyResponse = {
        candidates: [],
        text: null,
        data: null,
        functionCalls: [],
        executableCode: null,
        codeExecutionResult: null,
      };

      expect(() =>
        ResponseHandler.processResponse(emptyResponse as any, "test")
      ).toThrow("The AI model did not return an image for test");
    });

    it("should handle responses with multiple candidates", async () => {
      const multiCandidateResponse = {
        candidates: [
          { content: { parts: [{ text: "First candidate" }] } },
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "second-candidate-image",
                  },
                },
              ],
            },
          },
        ],
        text: null,
        data: null,
        functionCalls: [],
        executableCode: null,
        codeExecutionResult: null,
      };

      // Should use the first candidate that has image data
      const result = ResponseHandler.processResponse(
        multiCandidateResponse as any,
        "test"
      );
      expect(result).toBe("data:image/jpeg;base64,second-candidate-image");
    });
  });

  describe("Memory and Performance Edge Cases", () => {
    it("should handle memory pressure during large operations", async () => {
      // Simulate low memory by creating large data structures
      const largeArray = new Array(1000000).fill("test-data");

      // Operations should still complete despite memory pressure
      await ChromeStorage.setApiKey("test-key-under-pressure");
      expect(mockChromeStorage.local.set).toHaveBeenCalled();

      // Cleanup
      largeArray.length = 0;
    });

    it("should handle rapid sequential operations", async () => {
      const operations = [];

      // Queue up 50 rapid operations
      for (let i = 0; i < 50; i++) {
        operations.push(
          ChromeStorage.updateSettings({
            tryOnMode: i % 2 === 0 ? "direct" : ("overall" as const),
          })
        );
      }

      // All should complete successfully
      await Promise.all(operations);
      expect(mockChromeStorage.local.set).toHaveBeenCalledTimes(50);
    });

    it("should handle quota exceeded scenarios gracefully", async () => {
      mockChromeStorage.local.getBytesInUse.mockImplementation((callback) => {
        callback(6 * 1024 * 1024); // Over 5MB quota
      });

      const usagePercentage = await StorageQuotaManager.getUsagePercentage();
      expect(usagePercentage).toBeGreaterThan(100);

      const isNearLimit = await StorageQuotaManager.isNearLimit(80);
      expect(isNearLimit).toBe(true);
    });
  });

  describe("Browser Compatibility Edge Cases", () => {
    it("should handle missing Chrome APIs gracefully", async () => {
      const originalChrome = global.chrome;

      // Test with undefined chrome object
      (global as any).chrome = undefined;

      expect(() => ChromeStorage.getApiKey()).toThrow();

      // Restore
      global.chrome = originalChrome;
    });

    it("should handle missing FileReader API", async () => {
      const originalFileReader = global.FileReader;

      (global as any).FileReader = undefined;

      expect(() => new (FileReader as any)()).toThrow();

      // Restore
      global.FileReader = originalFileReader;
    });

    it("should handle missing atob/btoa functions", async () => {
      const originalAtob = global.atob;

      (global as any).atob = undefined;

      expect(() =>
        FileConverter.dataUrlToFile("data:image/jpeg;base64,test", "test.jpg")
      ).toThrow();

      // Restore
      global.atob = originalAtob;
    });
  });

  describe("Race Condition Prevention", () => {
    it("should handle concurrent reads and writes safely", async () => {
      let getCallCount = 0;
      let setCallCount = 0;

      mockChromeStorage.local.get.mockImplementation((_keys, callback) => {
        getCallCount++;
        setTimeout(
          () => callback({ settings: { tryOnMode: "overall" } }),
          Math.random() * 10
        );
      });

      mockChromeStorage.local.set.mockImplementation((_data, callback) => {
        setCallCount++;
        setTimeout(() => callback(), Math.random() * 10);
      });

      // Start concurrent read/write operations
      const operations = [
        ChromeStorage.getSettings(),
        ChromeStorage.updateSettings({ tryOnMode: "direct" as const }),
        ChromeStorage.getSettings(),
        ChromeStorage.updateSettings({ tryOnMode: "overall" as const }),
      ];

      await Promise.all(operations);

      expect(getCallCount).toBeGreaterThanOrEqual(2);
      expect(setCallCount).toBeGreaterThanOrEqual(2);
    });
  });
});
