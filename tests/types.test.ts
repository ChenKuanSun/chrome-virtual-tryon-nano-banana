import {
  TryOnMode,
  ChromeMessage,
  APIResponse,
  NanoBananaAPIResponse,
  UserSettings,
} from "../src/types";

describe("Type Definitions", () => {
  describe("TryOnMode", () => {
    it("should accept valid try-on modes", () => {
      const overallMode: TryOnMode = "overall";
      const directMode: TryOnMode = "direct";

      expect(overallMode).toBe("overall");
      expect(directMode).toBe("direct");
    });
  });

  describe("UserSettings", () => {
    it("should create valid user settings object", () => {
      const settings: UserSettings = {
        apiKey: "test-key",
        userPhoto: "data:image/jpeg;base64,test",
        lastUsed: Date.now(),
        tryOnMode: "overall",
      };

      expect(settings.apiKey).toBe("test-key");
      expect(settings.tryOnMode).toBe("overall");
      expect(typeof settings.lastUsed).toBe("number");
    });

    it("should allow partial settings objects", () => {
      const partialSettings: Partial<UserSettings> = {
        tryOnMode: "direct",
      };

      expect(partialSettings.tryOnMode).toBe("direct");
      expect(partialSettings.apiKey).toBeUndefined();
    });
  });

  describe("API Response Types", () => {
    it("should create valid NanoBananaAPIResponse", () => {
      const successResponse: NanoBananaAPIResponse = {
        success: true,
        output_image: "data:image/jpeg;base64,result",
        image_url: "https://example.com/result.jpg",
      };

      const errorResponse: NanoBananaAPIResponse = {
        success: false,
        error: "API error occurred",
        message: "Detailed error message",
      };

      expect(successResponse.success).toBe(true);
      expect(successResponse.output_image).toBeTruthy();

      expect(errorResponse.success).toBe(false);
      expect(errorResponse.error).toBeTruthy();
    });

    it("should create valid APIResponse", () => {
      const successResponse: APIResponse<string> = {
        success: true,
        result: "operation completed",
      };

      const errorResponse: APIResponse = {
        success: false,
        error: "Operation failed",
      };

      expect(successResponse.success).toBe(true);
      expect(successResponse.result).toBe("operation completed");

      expect(errorResponse.success).toBe(false);
      expect(errorResponse.error).toBe("Operation failed");
    });
  });

  describe("Chrome Message Types", () => {
    it("should create valid ProcessTryOnMessage", () => {
      const message: ChromeMessage = {
        action: "processVirtualTryOn",
        userPhoto: "data:image/jpeg;base64,user",
        clothingImageUrl: "https://example.com/clothing.jpg",
        customPrompt: "Make it casual",
        tryOnMode: "direct",
      };

      expect(message.action).toBe("processVirtualTryOn");
      expect(message.userPhoto).toBeTruthy();
      expect(message.clothingImageUrl).toBeTruthy();
    });

    it("should create valid SaveApiKeyMessage", () => {
      const message: ChromeMessage = {
        action: "saveApiKey",
        apiKey: "new-api-key-123",
      };

      expect(message.action).toBe("saveApiKey");
      expect(message.apiKey).toBe("new-api-key-123");
    });

    it("should create valid ErrorMessage", () => {
      const message: ChromeMessage = {
        action: "showError",
        message: "Something went wrong",
      };

      expect(message.action).toBe("showError");
      expect(message.message).toBe("Something went wrong");
    });
  });

  describe("Type Guards", () => {
    it("should validate message types at runtime", () => {
      const isProcessTryOnMessage = (
        message: any
      ): message is Extract<
        ChromeMessage,
        { action: "processVirtualTryOn" }
      > => {
        return (
          message.action === "processVirtualTryOn" &&
          typeof message.userPhoto === "string" &&
          (typeof message.clothingImageUrl === "string" ||
            typeof message.clothingImage === "string")
        );
      };

      const validMessage = {
        action: "processVirtualTryOn",
        userPhoto: "data:image/jpeg;base64,user",
        clothingImageUrl: "https://example.com/clothing.jpg",
      };

      const invalidMessage = {
        action: "processVirtualTryOn",
        // Missing required fields
      };

      expect(isProcessTryOnMessage(validMessage)).toBe(true);
      expect(isProcessTryOnMessage(invalidMessage)).toBe(false);
    });
  });
});
