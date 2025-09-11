/**
 * @jest-environment jsdom
 */
import { ChromeStorage } from "../src/utils/storage";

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

const mockChromeRuntime = {
  sendMessage: jest.fn(),
};

// Mock ChromeStorage
jest.mock("../src/utils/storage", () => ({
  ChromeStorage: {
    getApiKey: jest.fn(),
    setApiKey: jest.fn(),
    remove: jest.fn(),
    getUserPhoto: jest.fn(),
    setUserPhoto: jest.fn(),
    clearUserPhoto: jest.fn(),
    getTryOnMode: jest.fn(),
    setTryOnMode: jest.fn(),
    getDefaultPrompt: jest.fn(),
    setDefaultPrompt: jest.fn(),
    clearDefaultPrompt: jest.fn(),
  },
}));

// Mock console methods
const mockConsole = {
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
};

describe("Popup Controller", () => {
  let mockDocument: Document;
  let SimplePopupController: any;

  beforeAll(() => {
    // Setup global mocks
    global.chrome = {
      storage: mockChromeStorage,
      runtime: mockChromeRuntime,
    } as any;

    global.console = mockConsole as any;

    // Setup DOM environment
    document.body.innerHTML = `
      <div id="setupCard" style="display: block;">
        <input id="apiKey" type="text" />
        <button id="saveApiKey">Save</button>
        <button id="toggleApiKey">Toggle</button>
      </div>
      <div id="settingsModal" style="display: none;">
        <input id="apiKeySettingsInput" type="password" readonly />
        <button id="changeApiKeySettings">Change</button>
        <button id="resetApiKey">Clear</button>
        <textarea id="defaultPromptInput"></textarea>
        <button id="resetPrompt">Reset</button>
        <button id="savePromptSettings">Save</button>
      </div>
      <div id="apiStatus" style="display: none;">
        <button id="changeApiKey">Change</button>
      </div>
      <div id="toast" style="display: none;"></div>
      <div id="uploadSection"></div>
      <button id="settingsBtn">Settings</button>
      <button id="closeSettings">Close</button>
    `;

    // Import the popup controller after DOM is setup
    jest.isolateModules(() => {
      SimplePopupController = require("../src/popup").default;
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset DOM state
    document.body.innerHTML = `
      <div id="setupCard" style="display: block;">
        <input id="apiKey" type="text" />
        <button id="saveApiKey">Save</button>
        <button id="toggleApiKey">Toggle</button>
      </div>
      <div id="settingsModal" style="display: none;">
        <input id="apiKeySettingsInput" type="password" readonly />
        <button id="changeApiKeySettings">Change</button>
        <button id="resetApiKey">Clear</button>
        <textarea id="defaultPromptInput"></textarea>
        <button id="resetPrompt">Reset</button>
        <button id="savePromptSettings">Save</button>
      </div>
      <div id="apiStatus" style="display: none;">
        <button id="changeApiKey">Change</button>
      </div>
      <div id="toast" style="display: none;"></div>
      <div id="uploadSection"></div>
      <button id="settingsBtn">Settings</button>
      <button id="closeSettings">Close</button>
    `;

    // Mock default responses
    (ChromeStorage.getApiKey as jest.Mock).mockResolvedValue(null);
    (ChromeStorage.getUserPhoto as jest.Mock).mockResolvedValue(null);
    (ChromeStorage.getTryOnMode as jest.Mock).mockResolvedValue("overall");
  });

  describe("API Key Management", () => {
    it("should save API key successfully", async () => {
      const mockValidateApiKey = jest.fn().mockResolvedValue(true);
      (ChromeStorage.setApiKey as jest.Mock).mockResolvedValue(undefined);

      // Create controller instance
      const controller = new SimplePopupController();
      controller.validateApiKey = mockValidateApiKey;

      const apiKeyInput = document.getElementById("apiKey") as HTMLInputElement;
      const saveButton = document.getElementById("saveApiKey") as HTMLButtonElement;

      // Set API key value
      apiKeyInput.value = "test-api-key-123";

      // Simulate save button click
      saveButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(mockValidateApiKey).toHaveBeenCalledWith("test-api-key-123");
      expect(ChromeStorage.setApiKey).toHaveBeenCalledWith("test-api-key-123");
    });

    it("should show error for empty API key", async () => {
      const controller = new SimplePopupController();
      const apiKeyInput = document.getElementById("apiKey") as HTMLInputElement;
      const saveButton = document.getElementById("saveApiKey") as HTMLButtonElement;
      const toast = document.getElementById("toast") as HTMLElement;

      // Set empty API key
      apiKeyInput.value = "";

      // Simulate save button click
      saveButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(toast.textContent).toBe("Please enter API key");
      expect(ChromeStorage.setApiKey).not.toHaveBeenCalled();
    });

    it("should clear API key successfully", async () => {
      (ChromeStorage.remove as jest.Mock).mockResolvedValue(undefined);
      
      // Mock window.confirm to return true
      global.confirm = jest.fn().mockReturnValue(true);

      const controller = new SimplePopupController();
      const resetButton = document.getElementById("resetApiKey") as HTMLButtonElement;

      // Simulate reset button click
      resetButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(ChromeStorage.remove).toHaveBeenCalledWith(["apiKey"]);
    });

    it("should not clear API key when user cancels", async () => {
      // Mock window.confirm to return false
      global.confirm = jest.fn().mockReturnValue(false);

      const controller = new SimplePopupController();
      const resetButton = document.getElementById("resetApiKey") as HTMLButtonElement;

      // Simulate reset button click
      resetButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(ChromeStorage.remove).not.toHaveBeenCalled();
    });

    it("should handle API key change in settings", async () => {
      const mockValidateApiKey = jest.fn().mockResolvedValue(true);
      (ChromeStorage.setApiKey as jest.Mock).mockResolvedValue(undefined);

      const controller = new SimplePopupController();
      controller.validateApiKey = mockValidateApiKey;

      const settingsInput = document.getElementById("apiKeySettingsInput") as HTMLInputElement;
      const changeButton = document.getElementById("changeApiKeySettings") as HTMLButtonElement;

      // Simulate change button click
      changeButton.click();

      // Input should be editable now
      expect(settingsInput.readOnly).toBe(false);
      expect(settingsInput.type).toBe("text");
      expect(changeButton.textContent).toBe("Save");

      // Set new API key
      settingsInput.value = "new-api-key-456";

      // Simulate save button click (now the change button acts as save)
      changeButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(mockValidateApiKey).toHaveBeenCalledWith("new-api-key-456");
      expect(ChromeStorage.setApiKey).toHaveBeenCalledWith("new-api-key-456");
    });

    it("should handle Escape key to cancel API key editing", async () => {
      const controller = new SimplePopupController();
      const settingsInput = document.getElementById("apiKeySettingsInput") as HTMLInputElement;
      const changeButton = document.getElementById("changeApiKeySettings") as HTMLButtonElement;

      // Start editing
      changeButton.click();

      // Set a value
      settingsInput.value = "test-key";

      // Simulate Escape key press
      const escapeEvent = new KeyboardEvent("keydown", { key: "Escape" });
      settingsInput.dispatchEvent(escapeEvent);

      // Input should be reset to readonly state
      expect(settingsInput.readOnly).toBe(true);
      expect(settingsInput.type).toBe("password");
      expect(changeButton.textContent).toBe("Change");
    });

    it("should handle Enter key to save API key", async () => {
      const mockValidateApiKey = jest.fn().mockResolvedValue(true);
      (ChromeStorage.setApiKey as jest.Mock).mockResolvedValue(undefined);

      const controller = new SimplePopupController();
      controller.validateApiKey = mockValidateApiKey;

      const settingsInput = document.getElementById("apiKeySettingsInput") as HTMLInputElement;
      const changeButton = document.getElementById("changeApiKeySettings") as HTMLButtonElement;

      // Start editing
      changeButton.click();
      settingsInput.value = "enter-key-test";

      // Simulate Enter key press
      const enterEvent = new KeyboardEvent("keydown", { key: "Enter" });
      settingsInput.dispatchEvent(enterEvent);

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(mockValidateApiKey).toHaveBeenCalledWith("enter-key-test");
      expect(ChromeStorage.setApiKey).toHaveBeenCalledWith("enter-key-test");
    });
  });

  describe("Settings Management", () => {
    it("should save prompt settings", async () => {
      (ChromeStorage.setDefaultPrompt as jest.Mock).mockResolvedValue(undefined);

      const controller = new SimplePopupController();
      const promptInput = document.getElementById("defaultPromptInput") as HTMLTextAreaElement;
      const saveButton = document.getElementById("savePromptSettings") as HTMLButtonElement;

      promptInput.value = "Custom try-on prompt";
      saveButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(ChromeStorage.setDefaultPrompt).toHaveBeenCalledWith("Custom try-on prompt");
    });

    it("should reset prompt settings", async () => {
      (ChromeStorage.clearDefaultPrompt as jest.Mock).mockResolvedValue(undefined);

      const controller = new SimplePopupController();
      const promptInput = document.getElementById("defaultPromptInput") as HTMLTextAreaElement;
      const resetButton = document.getElementById("resetPrompt") as HTMLButtonElement;

      promptInput.value = "Some text";
      resetButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(promptInput.value).toBe("");
      expect(ChromeStorage.clearDefaultPrompt).toHaveBeenCalled();
    });

    it("should open and close settings modal", async () => {
      (ChromeStorage.getApiKey as jest.Mock).mockResolvedValue("existing-key");
      (ChromeStorage.getDefaultPrompt as jest.Mock).mockResolvedValue("existing-prompt");

      const controller = new SimplePopupController();
      const settingsModal = document.getElementById("settingsModal") as HTMLElement;
      const settingsButton = document.getElementById("settingsBtn") as HTMLButtonElement;
      const closeButton = document.getElementById("closeSettings") as HTMLButtonElement;

      // Open settings
      settingsButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(settingsModal.style.display).toBe("block");

      // Close settings
      closeButton.click();
      expect(settingsModal.style.display).toBe("none");
    });
  });

  describe("UI State Management", () => {
    it("should toggle API key visibility", () => {
      const controller = new SimplePopupController();
      const apiKeyInput = document.getElementById("apiKey") as HTMLInputElement;
      const toggleButton = document.getElementById("toggleApiKey") as HTMLButtonElement;

      // Initially password type
      apiKeyInput.type = "password";
      toggleButton.innerHTML = "👁️";

      // Toggle to show
      toggleButton.click();
      expect(apiKeyInput.type).toBe("text");
      expect(toggleButton.innerHTML).toBe("🙈");

      // Toggle to hide
      toggleButton.click();
      expect(apiKeyInput.type).toBe("password");
      expect(toggleButton.innerHTML).toBe("👁️");
    });

    it("should show API key status when configured", async () => {
      (ChromeStorage.getApiKey as jest.Mock).mockResolvedValue("configured-key");

      const controller = new SimplePopupController();
      const setupCard = document.getElementById("setupCard") as HTMLElement;

      // Wait for loadSavedData to complete
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(setupCard.style.display).toBe("none");
    });

    it("should show setup card when no API key configured", async () => {
      (ChromeStorage.getApiKey as jest.Mock).mockResolvedValue(null);

      const controller = new SimplePopupController();
      const setupCard = document.getElementById("setupCard") as HTMLElement;

      // Wait for loadSavedData to complete
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(setupCard.style.display).toBe("block");
    });
  });

  describe("Error Handling", () => {
    it("should handle storage errors gracefully", async () => {
      const storageError = new Error("Storage quota exceeded");
      (ChromeStorage.setApiKey as jest.Mock).mockRejectedValue(storageError);

      const controller = new SimplePopupController();
      const apiKeyInput = document.getElementById("apiKey") as HTMLInputElement;
      const saveButton = document.getElementById("saveApiKey") as HTMLButtonElement;
      const toast = document.getElementById("toast") as HTMLElement;

      apiKeyInput.value = "test-key";
      controller.validateApiKey = jest.fn().mockResolvedValue(true);

      saveButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(toast.textContent).toBe("Save failed, please try again");
    });

    it("should handle invalid API key", async () => {
      const mockValidateApiKey = jest.fn().mockResolvedValue(false);

      const controller = new SimplePopupController();
      controller.validateApiKey = mockValidateApiKey;

      const apiKeyInput = document.getElementById("apiKey") as HTMLInputElement;
      const saveButton = document.getElementById("saveApiKey") as HTMLButtonElement;
      const toast = document.getElementById("toast") as HTMLElement;

      apiKeyInput.value = "invalid-key";
      saveButton.click();

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(mockValidateApiKey).toHaveBeenCalledWith("invalid-key");
      expect(toast.textContent).toBe("Invalid API key, please check and try again");
      expect(ChromeStorage.setApiKey).not.toHaveBeenCalled();
    });
  });
});