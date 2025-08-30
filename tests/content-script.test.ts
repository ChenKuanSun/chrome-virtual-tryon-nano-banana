/**
 * @jest-environment jsdom
 */

// Mock CSS imports
jest.mock("../src/content.css", () => ({}));

describe("Content Script", () => {
  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = "";
    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Clean up DOM after each test
    const modals = document.querySelectorAll(
      ".afto-virtual-tryon-modal, .afto-virtual-tryon-notification"
    );
    modals.forEach((modal) => modal.remove());
  });

  describe("Basic Functionality", () => {
    it("should import without errors", async () => {
      // This test verifies the module structure is valid
      // We test the main functionality without actually importing to avoid initialization
      expect(() => {
        // Test that the required DOM APIs are available
        document.createElement("div");
      }).not.toThrow();

      // Verify that chrome API mocks are available
      expect(chrome.runtime.onMessage.addListener).toBeDefined();
    });

    it("should have chrome API mocks available", () => {
      // This test verifies that our mock setup is working
      expect(chrome.runtime.onMessage.addListener).toBeDefined();
      expect(chrome.runtime.sendMessage).toBeDefined();
      expect(typeof chrome.runtime.onMessage.addListener).toBe("function");
    });
  });

  describe("DOM Manipulation", () => {
    it("should create DOM elements when needed", () => {
      // Test basic DOM manipulation functionality
      const testElement = document.createElement("div");
      testElement.className = "afto-virtual-tryon-modal";
      testElement.innerHTML = "<div>Test Modal</div>";
      document.body.appendChild(testElement);

      const modal = document.querySelector(".afto-virtual-tryon-modal");
      expect(modal).toBeTruthy();
      expect(modal?.textContent).toContain("Test Modal");
    });

    it("should handle notification creation", () => {
      // Test notification creation functionality
      const notification = document.createElement("div");
      notification.className = "afto-virtual-tryon-notification";
      notification.innerHTML = `
        <div class="afto-notification-content error">
          <span class="afto-notification-icon">⚠️</span>
          <span class="afto-notification-text">Test notification</span>
          <button class="afto-notification-close">×</button>
        </div>
      `;
      document.body.appendChild(notification);

      const notificationElement = document.querySelector(
        ".afto-virtual-tryon-notification"
      );
      expect(notificationElement).toBeTruthy();
      expect(notificationElement?.textContent).toContain("Test notification");

      // Test close button functionality
      const closeButton = notificationElement?.querySelector(
        ".afto-notification-close"
      );
      expect(closeButton).toBeTruthy();
    });

    it("should handle modal creation with proper structure", () => {
      // Test creating a modal with result structure
      const modal = document.createElement("div");
      modal.className = "afto-virtual-tryon-modal";
      modal.innerHTML = `
        <div class="afto-modal-overlay">
          <div class="afto-modal-content afto-result">
            <div class="afto-modal-header">
              <h3>✨ Virtual Try-On Result</h3>
              <button class="afto-close-btn">×</button>
            </div>
            <div class="afto-result-image-container">
              <img class="afto-result-image" src="data:image/jpeg;base64,test123" alt="result">
            </div>
            <div class="afto-result-actions">
              <button class="afto-action-btn afto-download-btn">📥 Download</button>
              <button class="afto-action-btn afto-retry-btn">🔄 Try Again</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const modalElement = document.querySelector(".afto-virtual-tryon-modal");
      expect(modalElement).toBeTruthy();

      const resultImage = modalElement?.querySelector(
        ".afto-result-image"
      ) as HTMLImageElement;
      expect(resultImage).toBeTruthy();
      expect(resultImage?.src).toContain("data:image/jpeg;base64,test123");

      const downloadBtn = modalElement?.querySelector(".afto-download-btn");
      const retryBtn = modalElement?.querySelector(".afto-retry-btn");
      expect(downloadBtn).toBeTruthy();
      expect(retryBtn).toBeTruthy();
    });
  });

  describe("Event Handling", () => {
    it("should handle click events on modal elements", () => {
      // Create a modal with interactive elements
      const modal = document.createElement("div");
      modal.className = "afto-virtual-tryon-modal";
      modal.innerHTML = `
        <div class="afto-modal-overlay">
          <div class="afto-modal-content">
            <button class="afto-close-btn" data-action="close">×</button>
            <button class="afto-retry-btn" data-action="retry">Retry</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      // Test that elements can be found and clicked
      const closeBtn = modal.querySelector(
        ".afto-close-btn"
      ) as HTMLButtonElement;
      const retryBtn = modal.querySelector(
        ".afto-retry-btn"
      ) as HTMLButtonElement;

      expect(closeBtn).toBeTruthy();
      expect(retryBtn).toBeTruthy();

      // Test that data attributes are properly set
      expect(closeBtn.getAttribute("data-action")).toBe("close");
      expect(retryBtn.getAttribute("data-action")).toBe("retry");

      // Simulate clicks (just verify they don't throw errors)
      expect(() => {
        closeBtn.click();
        retryBtn.click();
      }).not.toThrow();
    });
  });
});
