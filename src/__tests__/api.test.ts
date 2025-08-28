import { NanoBananaAPI, imageUrlToBase64, validateImageFormat, compressImage } from '../utils/api';

// Mock fetch globally
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

describe('NanoBananaAPI', () => {
  let api: NanoBananaAPI;
  const testApiKey = 'test-api-key';

  beforeEach(() => {
    api = new NanoBananaAPI(testApiKey);
    jest.clearAllMocks();
  });

  it('should throw error if no API key provided', () => {
    expect(() => new NanoBananaAPI('')).toThrow('API密鑰是必需的');
  });

  describe('virtualTryOn', () => {
    it('should make successful API call', async () => {
      const mockResponse = {
        success: true,
        output_image: 'https://example.com/result.jpg'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      } as Response);

      const request = {
        user_image: 'data:image/jpeg;base64,userdata',
        clothing_image: 'data:image/jpeg;base64,clothingdata',
        prompt: 'Virtual try-on test',
        maintain_face: true,
        maintain_pose: true,
        quality: 'high' as const
      };

      const result = await api.virtualTryOn(request);

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.nanobanana.com/v1/virtual-tryon',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${testApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(request)
        }
      );

      expect(result).toEqual(mockResponse);
    });

    it('should handle API error response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized'
      } as Response);

      const request = {
        user_image: 'data:image/jpeg;base64,userdata',
        clothing_image: 'data:image/jpeg;base64,clothingdata',
        prompt: 'Virtual try-on test'
      };

      await expect(api.virtualTryOn(request)).rejects.toThrow('API調用失敗: 401 Unauthorized');
    });

    it('should handle network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const request = {
        user_image: 'data:image/jpeg;base64,userdata',
        clothing_image: 'data:image/jpeg;base64,clothingdata',
        prompt: 'Virtual try-on test'
      };

      await expect(api.virtualTryOn(request)).rejects.toThrow('Network error');
    });
  });

  describe('validateApiKey', () => {
    it('should return true for valid API key', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true
      } as Response);

      const result = await NanoBananaAPI.validateApiKey('valid-key');

      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.nanobanana.com/v1/validate',
        {
          method: 'GET',
          headers: {
            'Authorization': 'Bearer valid-key'
          }
        }
      );
    });

    it('should return false for invalid API key', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false
      } as Response);

      const result = await NanoBananaAPI.validateApiKey('invalid-key');

      expect(result).toBe(false);
    });

    it('should return false on network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await NanoBananaAPI.validateApiKey('any-key');

      expect(result).toBe(false);
    });
  });
});

describe('imageUrlToBase64', () => {
  it('should convert image URL to base64', async () => {
    const mockBlob = new Blob(['fake image data'], { type: 'image/jpeg' });
    
    mockFetch.mockResolvedValueOnce({
      ok: true,
      blob: () => Promise.resolve(mockBlob)
    } as Response);

    const result = await imageUrlToBase64('https://example.com/image.jpg');

    expect(result).toMatch(/^data:image\/jpeg;base64,/);
    expect(mockFetch).toHaveBeenCalledWith('https://example.com/image.jpg');
  });

  it('should handle fetch error', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404
    } as Response);

    await expect(imageUrlToBase64('https://example.com/notfound.jpg'))
      .rejects.toThrow('無法獲取圖片: 404');
  });

  it('should handle network error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    await expect(imageUrlToBase64('https://example.com/image.jpg'))
      .rejects.toThrow('Network error');
  });
});

describe('validateImageFormat', () => {
  it('should return true for supported formats', () => {
    expect(validateImageFormat('data:image/jpeg;base64,abc')).toBe(true);
    expect(validateImageFormat('data:image/jpg;base64,abc')).toBe(true);
    expect(validateImageFormat('data:image/png;base64,abc')).toBe(true);
    expect(validateImageFormat('data:image/webp;base64,abc')).toBe(true);
  });

  it('should return false for unsupported formats', () => {
    expect(validateImageFormat('data:image/gif;base64,abc')).toBe(false);
    expect(validateImageFormat('data:image/svg+xml;base64,abc')).toBe(false);
    expect(validateImageFormat('data:text/plain;base64,abc')).toBe(false);
    expect(validateImageFormat('not-a-data-url')).toBe(false);
  });
});

describe('compressImage', () => {
  it('should compress image and return data URL', async () => {
    const testDataUrl = 'data:image/jpeg;base64,testdata';
    
    const result = await compressImage(testDataUrl, 0.8);

    expect(result).toMatch(/^data:image\/jpeg;base64,/);
    expect(result).toBe('data:image/jpeg;base64,mock'); // From mock canvas
  });

  it('should handle image load error', async () => {
    // Mock image that fails to load
    const originalImage = (global as any).Image;
    (global as any).Image = class {
      onerror: (() => void) | null = null;
      onload: (() => void) | null = null;
      
      set src(value: string) {
        setTimeout(() => {
          if (this.onerror) {
            this.onerror();
          }
        }, 0);
      }
    };

    await expect(compressImage('data:image/jpeg;base64,invalid', 0.8))
      .rejects.toThrow('圖片加載失敗');

    // Restore original Image
    (global as any).Image = originalImage;
  });

  it('should handle missing canvas context', async () => {
    // Mock canvas without context
    const originalCreateElement = document.createElement;
    (global.document.createElement as jest.Mock).mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return {
          getContext: () => null,
          width: 0,
          height: 0
        };
      }
      return originalCreateElement.call(document, tagName);
    });

    await expect(compressImage('data:image/jpeg;base64,testdata', 0.8))
      .rejects.toThrow('無法創建canvas上下文');
  });
});
