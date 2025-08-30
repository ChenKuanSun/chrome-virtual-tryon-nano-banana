import { generateVirtualTryOn } from "../src/utils/gemini-service";
import { ChromeStorage } from "../src/utils/storage";

// Mock the entire @google/genai module
jest.mock("@google/genai", () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: jest.fn(),
    },
  })),
}));

// Mock ChromeStorage
jest.mock("../src/utils/storage", () => ({
  ChromeStorage: {
    getApiKey: jest.fn(),
    getDefaultPrompt: jest.fn(),
    getTryOnMode: jest.fn(),
  },
}));

describe("Gemini Service", () => {
  const mockApiKey = "test-api-key-123";
  const mockUserImageData = "data:image/jpeg;base64,user123";
  const mockClothingImageData = "data:image/jpeg;base64,clothing456";

  beforeEach(() => {
    jest.clearAllMocks();
    (ChromeStorage.getApiKey as jest.Mock).mockResolvedValue(mockApiKey);
    (ChromeStorage.getDefaultPrompt as jest.Mock).mockResolvedValue("");
    (ChromeStorage.getTryOnMode as jest.Mock).mockResolvedValue("overall");
  });

  describe("generateVirtualTryOn", () => {
    it("should throw error when API key is not configured", async () => {
      (ChromeStorage.getApiKey as jest.Mock).mockResolvedValue(null);

      await expect(
        generateVirtualTryOn(mockUserImageData, mockClothingImageData)
      ).rejects.toThrow(
        "API Key not configured. Please set your Gemini API key first."
      );
    });

    it("should generate virtual try-on with string inputs", async () => {
      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "generated-image-data",
                  },
                },
              ],
            },
          },
        ],
      };

      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue(mockResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      const result = await generateVirtualTryOn(
        mockUserImageData,
        mockClothingImageData
      );

      expect(result).toBe("data:image/jpeg;base64,generated-image-data");
      expect(mockGenerateContent).toHaveBeenCalledWith({
        model: "gemini-2.5-flash-image-preview",
        contents: {
          parts: expect.arrayContaining([
            expect.objectContaining({ inlineData: expect.any(Object) }),
            expect.objectContaining({ inlineData: expect.any(Object) }),
            expect.objectContaining({
              text: expect.stringContaining("Transform the person"),
            }),
          ]),
        },
      });
    });

    it("should use direct mode prompt when specified", async () => {
      (ChromeStorage.getTryOnMode as jest.Mock).mockResolvedValue("direct");

      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "generated-image-data",
                  },
                },
              ],
            },
          },
        ],
      };

      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue(mockResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      await generateVirtualTryOn(mockUserImageData, mockClothingImageData);

      expect(mockGenerateContent).toHaveBeenCalledWith({
        model: "gemini-2.5-flash-image-preview",
        contents: {
          parts: expect.arrayContaining([
            expect.objectContaining({
              text: expect.stringContaining("Replace specific clothing items"),
            }),
          ]),
        },
      });
    });

    it("should include custom prompt when provided", async () => {
      const customPrompt = "Make it more casual";

      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "generated-image-data",
                  },
                },
              ],
            },
          },
        ],
      };

      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue(mockResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      await generateVirtualTryOn(
        mockUserImageData,
        mockClothingImageData,
        customPrompt
      );

      expect(mockGenerateContent).toHaveBeenCalledWith({
        model: "gemini-2.5-flash-image-preview",
        contents: {
          parts: expect.arrayContaining([
            expect.objectContaining({
              text: expect.stringContaining(customPrompt),
            }),
          ]),
        },
      });
    });

    it("should include default prompt when configured", async () => {
      const defaultPrompt = "Keep it professional";
      (ChromeStorage.getDefaultPrompt as jest.Mock).mockResolvedValue(
        defaultPrompt
      );

      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "generated-image-data",
                  },
                },
              ],
            },
          },
        ],
      };

      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue(mockResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      await generateVirtualTryOn(mockUserImageData, mockClothingImageData);

      expect(mockGenerateContent).toHaveBeenCalledWith({
        model: "gemini-2.5-flash-image-preview",
        contents: {
          parts: expect.arrayContaining([
            expect.objectContaining({
              text: expect.stringContaining(defaultPrompt),
            }),
          ]),
        },
      });
    });

    it("should handle prompt blocking response", async () => {
      const mockResponse = {
        promptFeedback: {
          blockReason: "SAFETY",
          blockReasonMessage: "Content blocked for safety reasons",
        },
      };

      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue(mockResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      await expect(
        generateVirtualTryOn(mockUserImageData, mockClothingImageData)
      ).rejects.toThrow("Request was blocked. Reason: SAFETY");
    });

    it("should handle response without image data", async () => {
      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [
                {
                  text: "No image generated",
                },
              ],
            },
            finishReason: "SAFETY",
          },
        ],
      };

      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue(mockResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      await expect(
        generateVirtualTryOn(mockUserImageData, mockClothingImageData)
      ).rejects.toThrow(
        "Image generation stopped unexpectedly for virtual try-on. Reason: SAFETY"
      );
    });

    it("should handle File objects as inputs", async () => {
      const mockUserFile = new File(["user-data"], "user.jpg", {
        type: "image/jpeg",
      });
      const mockClothingFile = new File(["clothing-data"], "clothing.jpg", {
        type: "image/jpeg",
      });

      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "generated-image-data",
                  },
                },
              ],
            },
          },
        ],
      };

      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue(mockResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      const result = await generateVirtualTryOn(mockUserFile, mockClothingFile);

      expect(result).toBe("data:image/jpeg;base64,generated-image-data");
      expect(mockGenerateContent).toHaveBeenCalled();
    });

    it("should override try-on mode when provided as parameter", async () => {
      (ChromeStorage.getTryOnMode as jest.Mock).mockResolvedValue("overall");

      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/jpeg",
                    data: "generated-image-data",
                  },
                },
              ],
            },
          },
        ],
      };

      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest.fn().mockResolvedValue(mockResponse);
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      await generateVirtualTryOn(
        mockUserImageData,
        mockClothingImageData,
        undefined,
        "direct"
      );

      expect(mockGenerateContent).toHaveBeenCalledWith({
        model: "gemini-2.5-flash-image-preview",
        contents: {
          parts: expect.arrayContaining([
            expect.objectContaining({
              text: expect.stringContaining("Replace specific clothing items"),
            }),
          ]),
        },
      });
    });
  });

  describe("Error Handling", () => {
    it("should handle network errors gracefully", async () => {
      const { GoogleGenAI } = require("@google/genai");
      const mockGenerateContent = jest
        .fn()
        .mockRejectedValue(new Error("Network error"));
      GoogleGenAI.mockImplementation(() => ({
        models: {
          generateContent: mockGenerateContent,
        },
      }));

      await expect(
        generateVirtualTryOn(mockUserImageData, mockClothingImageData)
      ).rejects.toThrow("Network error");
    });

    it("should handle invalid data URL format", async () => {
      const invalidDataUrl = "invalid-data-url";

      await expect(
        generateVirtualTryOn(invalidDataUrl, mockClothingImageData)
      ).rejects.toThrow("Invalid data URL format");
    });
  });
});
