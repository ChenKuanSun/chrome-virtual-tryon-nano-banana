import { ChromeStorage, StorageQuotaManager } from '../utils/storage';

describe('ChromeStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('should retrieve data from chrome.storage.local', async () => {
      const mockData = { userPhoto: 'base64data', apiKey: 'test-key' };
      (chrome.storage.local.get as jest.Mock).mockImplementation((keys, callback) => {
        callback(mockData);
      });

      const result = await ChromeStorage.get(['userPhoto', 'apiKey']);

      expect(chrome.storage.local.get).toHaveBeenCalledWith(['userPhoto', 'apiKey'], expect.any(Function));
      expect(result).toEqual(mockData);
    });
  });

  describe('set', () => {
    it('should save data to chrome.storage.local', async () => {
      const testData = { userPhoto: 'new-photo-data' };
      (chrome.storage.local.set as jest.Mock).mockImplementation((data, callback) => {
        callback();
      });

      await ChromeStorage.set(testData);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(testData, expect.any(Function));
    });
  });

  describe('getUserPhoto', () => {
    it('should return user photo from storage', async () => {
      const mockPhoto = 'base64photodata';
      (chrome.storage.local.get as jest.Mock).mockImplementation((keys, callback) => {
        callback({ userPhoto: mockPhoto });
      });

      const result = await ChromeStorage.getUserPhoto();

      expect(result).toBe(mockPhoto);
    });

    it('should return undefined if no photo stored', async () => {
      (chrome.storage.local.get as jest.Mock).mockImplementation((keys, callback) => {
        callback({});
      });

      const result = await ChromeStorage.getUserPhoto();

      expect(result).toBeUndefined();
    });
  });

  describe('setApiKey', () => {
    it('should save API key to storage', async () => {
      const testKey = 'test-api-key';
      (chrome.storage.local.set as jest.Mock).mockImplementation((data, callback) => {
        callback();
      });

      await ChromeStorage.setApiKey(testKey);

      expect(chrome.storage.local.set).toHaveBeenCalledWith({ apiKey: testKey }, expect.any(Function));
    });
  });

  describe('isConfigured', () => {
    it('should return true when both photo and API key exist', async () => {
      (chrome.storage.local.get as jest.Mock)
        .mockImplementationOnce((keys, callback) => callback({ userPhoto: 'photo' }))
        .mockImplementationOnce((keys, callback) => callback({ apiKey: 'key' }));

      const result = await ChromeStorage.isConfigured();

      expect(result).toBe(true);
    });

    it('should return false when photo or API key is missing', async () => {
      (chrome.storage.local.get as jest.Mock)
        .mockImplementationOnce((keys, callback) => callback({}))
        .mockImplementationOnce((keys, callback) => callback({ apiKey: 'key' }));

      const result = await ChromeStorage.isConfigured();

      expect(result).toBe(false);
    });
  });
});

describe('StorageQuotaManager', () => {
  describe('getUsage', () => {
    it('should return storage usage in bytes', async () => {
      const mockUsage = 1024;
      (chrome.storage.local.getBytesInUse as jest.Mock).mockImplementation((callback) => {
        callback(mockUsage);
      });

      const result = await StorageQuotaManager.getUsage();

      expect(result).toBe(mockUsage);
    });
  });

  describe('getUsagePercentage', () => {
    it('should calculate usage percentage correctly', async () => {
      const mockUsage = 1024 * 1024; // 1MB
      const mockQuota = 5 * 1024 * 1024; // 5MB
      
      (chrome.storage.local.getBytesInUse as jest.Mock).mockImplementation((callback) => {
        callback(mockUsage);
      });

      const result = await StorageQuotaManager.getUsagePercentage();

      expect(result).toBe(20); // 1MB / 5MB * 100 = 20%
    });
  });

  describe('isNearLimit', () => {
    it('should return true when usage exceeds threshold', async () => {
      const mockUsage = 4 * 1024 * 1024; // 4MB
      const mockQuota = 5 * 1024 * 1024; // 5MB
      
      (chrome.storage.local.getBytesInUse as jest.Mock).mockImplementation((callback) => {
        callback(mockUsage);
      });

      const result = await StorageQuotaManager.isNearLimit(70); // 70% threshold

      expect(result).toBe(true); // 80% > 70%
    });

    it('should return false when usage is below threshold', async () => {
      const mockUsage = 1024 * 1024; // 1MB
      const mockQuota = 5 * 1024 * 1024; // 5MB
      
      (chrome.storage.local.getBytesInUse as jest.Mock).mockImplementation((callback) => {
        callback(mockUsage);
      });

      const result = await StorageQuotaManager.isNearLimit(70);

      expect(result).toBe(false); // 20% < 70%
    });
  });
});
