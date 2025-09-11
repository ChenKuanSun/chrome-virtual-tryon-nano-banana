import { ChromeStorage, StorageQuotaManager } from "../src/utils/storage";

describe("ChromeStorage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Basic Storage Operations", () => {
    it("should get data from chrome storage", async () => {
      const mockData = { userPhoto: "test-photo-data" };
      (chrome.storage.local.get as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback(mockData);
        }
      );

      const result = await ChromeStorage.get(["userPhoto"]);

      expect(chrome.storage.local.get).toHaveBeenCalledWith(
        ["userPhoto"],
        expect.any(Function)
      );
      expect(result).toEqual(mockData);
    });

    it("should set data to chrome storage", async () => {
      (chrome.storage.local.set as jest.Mock).mockImplementation(
        (_data, callback) => {
          callback();
        }
      );

      const testData = { userPhoto: "new-photo-data" };
      await ChromeStorage.set(testData);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        testData,
        expect.any(Function)
      );
    });

    it("should remove data from chrome storage", async () => {
      (chrome.storage.local.remove as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback();
        }
      );

      await ChromeStorage.remove(["userPhoto"]);

      expect(chrome.storage.local.remove).toHaveBeenCalledWith(
        ["userPhoto"],
        expect.any(Function)
      );
    });

    it("should clear all data from chrome storage", async () => {
      (chrome.storage.local.clear as jest.Mock).mockImplementation(
        (callback) => {
          callback();
        }
      );

      await ChromeStorage.clear();

      expect(chrome.storage.local.clear).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });
  });

  describe("User Photo Management", () => {
    it("should get user photo", async () => {
      const mockPhoto = "data:image/jpeg;base64,test123";
      (chrome.storage.local.get as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback({ userPhoto: mockPhoto });
        }
      );

      const result = await ChromeStorage.getUserPhoto();

      expect(result).toBe(mockPhoto);
      expect(chrome.storage.local.get).toHaveBeenCalledWith(
        ["userPhoto"],
        expect.any(Function)
      );
    });

    it("should set user photo", async () => {
      const testPhoto = "data:image/jpeg;base64,newphoto";
      (chrome.storage.local.set as jest.Mock).mockImplementation(
        (_data, callback) => {
          callback();
        }
      );

      await ChromeStorage.setUserPhoto(testPhoto);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { userPhoto: testPhoto },
        expect.any(Function)
      );
    });

    it("should clear user photo", async () => {
      (chrome.storage.local.remove as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback();
        }
      );

      await ChromeStorage.clearUserPhoto();

      expect(chrome.storage.local.remove).toHaveBeenCalledWith(
        ["userPhoto"],
        expect.any(Function)
      );
    });
  });

  describe("API Key Management", () => {
    it("should get API key", async () => {
      const mockApiKey = "test-api-key-123";
      (chrome.storage.local.get as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback({ apiKey: mockApiKey });
        }
      );

      const result = await ChromeStorage.getApiKey();

      expect(result).toBe(mockApiKey);
      expect(chrome.storage.local.get).toHaveBeenCalledWith(
        ["apiKey"],
        expect.any(Function)
      );
    });

    it("should set API key", async () => {
      const testApiKey = "new-api-key-456";
      (chrome.storage.local.set as jest.Mock).mockImplementation(
        (_data, callback) => {
          callback();
        }
      );

      await ChromeStorage.setApiKey(testApiKey);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { apiKey: testApiKey },
        expect.any(Function)
      );
    });

    it("should trim API key when setting", async () => {
      const testApiKey = "  new-api-key-456  ";
      (chrome.storage.local.set as jest.Mock).mockImplementation(
        (_data, callback) => {
          callback();
        }
      );

      await ChromeStorage.setApiKey(testApiKey);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        { apiKey: "new-api-key-456" },
        expect.any(Function)
      );
    });

    it("should throw error when setting empty API key", async () => {
      await expect(ChromeStorage.setApiKey("")).rejects.toThrow(
        "API key cannot be empty"
      );

      await expect(ChromeStorage.setApiKey("   ")).rejects.toThrow(
        "API key cannot be empty"
      );
    });

    it("should clear API key using remove method", async () => {
      (chrome.storage.local.remove as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback();
        }
      );

      await ChromeStorage.remove(["apiKey"]);

      expect(chrome.storage.local.remove).toHaveBeenCalledWith(
        ["apiKey"],
        expect.any(Function)
      );
    });
  });

  describe("Settings Management", () => {
    it("should get default settings when none exist", async () => {
      (chrome.storage.local.get as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback({});
        }
      );

      const result = await ChromeStorage.getSettings();

      expect(result).toEqual({});
    });

    it("should get existing settings", async () => {
      const mockSettings = { tryOnMode: "direct", lastUsed: 1234567890 };
      (chrome.storage.local.get as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback({ settings: mockSettings });
        }
      );

      const result = await ChromeStorage.getSettings();

      expect(result).toEqual(mockSettings);
    });

    it("should set settings with lastUsed timestamp", async () => {
      const existingSettings = { tryOnMode: "overall" };
      const newSettings = { tryOnMode: "direct" as const };

      (chrome.storage.local.get as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback({ settings: existingSettings });
        }
      );
      (chrome.storage.local.set as jest.Mock).mockImplementation(
        (_data, callback) => {
          callback();
        }
      );

      await ChromeStorage.setSettings(newSettings);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        {
          settings: expect.objectContaining({
            tryOnMode: "direct",
            lastUsed: expect.any(Number),
          }),
        },
        expect.any(Function)
      );
    });

    it("should get try-on mode with default fallback", async () => {
      (chrome.storage.local.get as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback({});
        }
      );

      const result = await ChromeStorage.getTryOnMode();

      expect(result).toBe("overall");
    });

    it("should get existing try-on mode", async () => {
      const mockSettings = { tryOnMode: "direct" };
      (chrome.storage.local.get as jest.Mock).mockImplementation(
        (_keys, callback) => {
          callback({ settings: mockSettings });
        }
      );

      const result = await ChromeStorage.getTryOnMode();

      expect(result).toBe("direct");
    });
  });

  describe("Configuration Check", () => {
    it("should return true when both photo and API key exist", async () => {
      (chrome.storage.local.get as jest.Mock)
        .mockImplementationOnce((_keys, callback) => {
          callback({ userPhoto: "test-photo" });
        })
        .mockImplementationOnce((_keys, callback) => {
          callback({ apiKey: "test-key" });
        });

      const result = await ChromeStorage.isConfigured();

      expect(result).toBe(true);
    });

    it("should return false when photo is missing", async () => {
      (chrome.storage.local.get as jest.Mock)
        .mockImplementationOnce((_keys, callback) => {
          callback({});
        })
        .mockImplementationOnce((_keys, callback) => {
          callback({ apiKey: "test-key" });
        });

      const result = await ChromeStorage.isConfigured();

      expect(result).toBe(false);
    });

    it("should return false when API key is missing", async () => {
      (chrome.storage.local.get as jest.Mock)
        .mockImplementationOnce((_keys, callback) => {
          callback({ userPhoto: "test-photo" });
        })
        .mockImplementationOnce((_keys, callback) => {
          callback({});
        });

      const result = await ChromeStorage.isConfigured();

      expect(result).toBe(false);
    });
  });
});

describe("StorageQuotaManager", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should get storage usage", async () => {
    const mockUsage = 1024 * 1024; // 1MB
    (chrome.storage.local.getBytesInUse as jest.Mock).mockImplementation(
      (callback) => {
        callback(mockUsage);
      }
    );

    const result = await StorageQuotaManager.getUsage();

    expect(result).toBe(mockUsage);
    expect(chrome.storage.local.getBytesInUse).toHaveBeenCalledWith(
      expect.any(Function)
    );
  });

  it("should get storage quota", async () => {
    const result = await StorageQuotaManager.getQuota();

    expect(result).toBe(5 * 1024 * 1024); // 5MB
  });

  it("should calculate usage percentage", async () => {
    const mockUsage = 1024 * 1024; // 1MB
    (chrome.storage.local.getBytesInUse as jest.Mock).mockImplementation(
      (callback) => {
        callback(mockUsage);
      }
    );

    const result = await StorageQuotaManager.getUsagePercentage();

    expect(result).toBe(20); // 1MB out of 5MB = 20%
  });

  it("should detect when near limit", async () => {
    const mockUsage = 4.5 * 1024 * 1024; // 4.5MB
    (chrome.storage.local.getBytesInUse as jest.Mock).mockImplementation(
      (callback) => {
        callback(mockUsage);
      }
    );

    const result = await StorageQuotaManager.isNearLimit(80);

    expect(result).toBe(true); // 90% > 80%
  });

  it("should not detect as near limit when usage is low", async () => {
    const mockUsage = 1 * 1024 * 1024; // 1MB
    (chrome.storage.local.getBytesInUse as jest.Mock).mockImplementation(
      (callback) => {
        callback(mockUsage);
      }
    );

    const result = await StorageQuotaManager.isNearLimit(80);

    expect(result).toBe(false); // 20% < 80%
  });

  it("should cleanup expired user photos", async () => {
    const oneWeekAgo = Date.now() - 8 * 24 * 60 * 60 * 1000; // 8 days ago
    const mockSettings = { lastUsed: oneWeekAgo };

    (chrome.storage.local.get as jest.Mock).mockImplementation(
      (_keys, callback) => {
        callback({ settings: mockSettings });
      }
    );
    (chrome.storage.local.remove as jest.Mock).mockImplementation(
      (_keys, callback) => {
        callback();
      }
    );

    await StorageQuotaManager.cleanup();

    expect(chrome.storage.local.remove).toHaveBeenCalledWith(
      ["userPhoto"],
      expect.any(Function)
    );
  });

  it("should not cleanup recent user photos", async () => {
    const yesterday = Date.now() - 1 * 24 * 60 * 60 * 1000; // 1 day ago
    const mockSettings = { lastUsed: yesterday };

    (chrome.storage.local.get as jest.Mock).mockImplementation(
      (_keys, callback) => {
        callback({ settings: mockSettings });
      }
    );

    await StorageQuotaManager.cleanup();

    expect(chrome.storage.local.remove).not.toHaveBeenCalled();
  });
});
