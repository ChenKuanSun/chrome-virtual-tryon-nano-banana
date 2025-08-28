// Jest 測試環境設置
import "jest";

// Mock Chrome APIs
const mockChrome = {
  runtime: {
    onMessage: {
      addListener: jest.fn(),
      removeListener: jest.fn(),
    },
    sendMessage: jest.fn(),
    onInstalled: {
      addListener: jest.fn(),
    },
  },
  storage: {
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
    },
  },
  contextMenus: {
    create: jest.fn(),
    onClicked: {
      addListener: jest.fn(),
    },
  },
  tabs: {
    sendMessage: jest.fn(),
  },
  action: {
    openPopup: jest.fn(),
  },
  alarms: {
    create: jest.fn(),
    onAlarm: {
      addListener: jest.fn(),
    },
  },
};

// 設置全局 chrome 對象
(global as any).chrome = mockChrome;

// Mock fetch
global.fetch = jest.fn();

// Mock FileReader
class MockFileReader {
  result: string | ArrayBuffer | null = null;
  onload: ((event: ProgressEvent<FileReader>) => void) | null = null;
  onerror: ((event: ProgressEvent<FileReader>) => void) | null = null;
  onloadend: ((event: ProgressEvent<FileReader>) => void) | null = null;

  readAsDataURL(_file: Blob): void {
    setTimeout(() => {
      this.result =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";
      if (this.onloadend) {
        this.onloadend({} as ProgressEvent<FileReader>);
      }
    }, 0);
  }
}

(global as any).FileReader = MockFileReader;

// Mock Image
class MockImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src: string = "";
  width: number = 100;
  height: number = 100;

  set srcValue(value: string) {
    this.src = value;
    setTimeout(() => {
      if (this.onload) {
        this.onload();
      }
    }, 0);
  }
}

(global as any).Image = MockImage;

// Mock Canvas
const mockCanvas = {
  getContext: jest.fn(() => ({
    drawImage: jest.fn(),
  })),
  toDataURL: jest.fn(() => "data:image/jpeg;base64,mock"),
  width: 0,
  height: 0,
};

(global as any).HTMLCanvasElement = jest.fn(() => mockCanvas);
(global.document.createElement as jest.Mock) = jest.fn((tagName: string) => {
  if (tagName === "canvas") {
    return mockCanvas as any;
  }
  return document.createElement(tagName);
});

// Mock navigator
Object.defineProperty(global.navigator, "clipboard", {
  value: {
    writeText: jest.fn().mockResolvedValue(void 0),
  },
  writable: true,
});

Object.defineProperty(global.navigator, "share", {
  value: jest.fn().mockResolvedValue(void 0),
  writable: true,
});

Object.defineProperty(global.navigator, "canShare", {
  value: jest.fn().mockReturnValue(true),
  writable: true,
});

// 清理函數
afterEach(() => {
  jest.clearAllMocks();
});
