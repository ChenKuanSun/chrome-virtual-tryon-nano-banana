// Multi-language support system

type Language = 'en' | 'zh-TW' | 'zh-CN';

interface Translations {
  [key: string]: {
    [key in Language]: string;
  };
}

const translations: Translations = {
  // Header
  'app.title': {
    'en': 'AI Try-On',
    'zh-TW': 'AI 虛擬試穿',
    'zh-CN': 'AI 虚拟试穿'
  },
  'app.subtitle': {
    'en': 'Virtual Fashion Experience',
    'zh-TW': '虛擬時尚體驗',
    'zh-CN': '虚拟时尚体验'
  },
  'status.ready': {
    'en': 'Ready',
    'zh-TW': '就緒',
    'zh-CN': '就绪'
  },

  // Setup API Key
  'setup.title': {
    'en': 'Setup API Key',
    'zh-TW': '設置 API 金鑰',
    'zh-CN': '设置 API 密钥'
  },
  'setup.subtitle': {
    'en': 'Connect your Gemini AI account',
    'zh-TW': '連接您的 Gemini AI 帳戶',
    'zh-CN': '连接您的 Gemini AI 账户'
  },
  'setup.placeholder': {
    'en': 'Enter your Gemini API key',
    'zh-TW': '輸入您的 Gemini API 金鑰',
    'zh-CN': '输入您的 Gemini API 密钥'
  },
  'setup.save': {
    'en': 'Save',
    'zh-TW': '儲存',
    'zh-CN': '保存'
  },
  'setup.help': {
    'en': 'Get your free API key from',
    'zh-TW': '從以下網址取得免費 API 金鑰',
    'zh-CN': '从以下网址获取免费 API 密钥'
  },

  // Upload Section
  'upload.user.title': {
    'en': 'Your Photo',
    'zh-TW': '您的照片',
    'zh-CN': '您的照片'
  },
  'upload.user.subtitle': {
    'en': 'Upload a clear photo',
    'zh-TW': '上傳清晰照片',
    'zh-CN': '上传清晰照片'
  },
  'upload.user.button': {
    'en': 'Choose Photo',
    'zh-TW': '選擇照片',
    'zh-CN': '选择照片'
  },
  'upload.clothing.title': {
    'en': 'Clothing',
    'zh-TW': '服裝',
    'zh-CN': '服装'
  },
  'upload.clothing.subtitle': {
    'en': 'Upload clothing image',
    'zh-TW': '上傳服裝圖片',
    'zh-CN': '上传服装图片'
  },
  'upload.change': {
    'en': 'Change',
    'zh-TW': '更換',
    'zh-CN': '更换'
  },

  // Try-On Button
  'tryon.button': {
    'en': 'Generate Virtual Try-On',
    'zh-TW': '生成虛擬試穿',
    'zh-CN': '生成虚拟试穿'
  },

  // Results
  'result.title': {
    'en': 'Your Virtual Try-On',
    'zh-TW': '您的虛擬試穿',
    'zh-CN': '您的虚拟试穿'
  },
  'result.download': {
    'en': 'Download',
    'zh-TW': '下載',
    'zh-CN': '下载'
  },
  'result.share': {
    'en': 'Share',
    'zh-TW': '分享',
    'zh-CN': '分享'
  },
  'result.custom': {
    'en': 'Custom Prompt',
    'zh-TW': '自訂提示',
    'zh-CN': '自定义提示'
  },
  'result.retry': {
    'en': 'Try Again',
    'zh-TW': '重新嘗試',
    'zh-CN': '重新尝试'
  },

  // Custom Prompt Modal
  'custom.title': {
    'en': 'Custom Prompt',
    'zh-TW': '自訂提示',
    'zh-CN': '自定义提示'
  },
  'custom.label': {
    'en': 'Describe how you want the try-on to look:',
    'zh-TW': '描述您想要的試穿效果：',
    'zh-CN': '描述您想要的试穿效果：'
  },
  'custom.placeholder': {
    'en': 'e.g., Make it more casual, add a leather jacket, change to outdoor setting...',
    'zh-TW': '例如：更休閒的風格、戶外場景、溫暖的燈光...',
    'zh-CN': '例如：更休闲的风格、户外场景、温暖的灯光...'
  },
  'custom.cancel': {
    'en': 'Cancel',
    'zh-TW': '取消',
    'zh-CN': '取消'
  },
  'custom.generate': {
    'en': 'Generate',
    'zh-TW': '生成',
    'zh-CN': '生成'
  },

  // Settings Modal
  'settings.title': {
    'en': 'Prompt Settings',
    'zh-TW': '提示設定',
    'zh-CN': '提示设定'
  },
  'settings.label': {
    'en': 'Default Try-On Prompt:',
    'zh-TW': '預設試穿提示：',
    'zh-CN': '默认试穿提示：'
  },
  'settings.placeholder': {
    'en': 'Leave empty to use system default...',
    'zh-TW': '留空使用系統預設...',
    'zh-CN': '留空使用系统默认...'
  },
  'settings.help.title': {
    'en': 'Tips:',
    'zh-TW': '提示：',
    'zh-CN': '提示：'
  },
  'settings.help.scene': {
    'en': 'Add scene preferences: "outdoor setting", "elegant backdrop"',
    'zh-TW': '添加場景偏好：「戶外環境」、「優雅背景」',
    'zh-CN': '添加场景偏好："户外环境"、"优雅背景"'
  },
  'settings.help.style': {
    'en': 'Add style preferences: "casual style", "professional look"',
    'zh-TW': '添加風格偏好：「休閒風格」、「專業造型」',
    'zh-CN': '添加风格偏好："休闲风格"、"专业造型"'
  },
  'settings.help.lighting': {
    'en': 'Add lighting preferences: "natural lighting", "studio lighting"',
    'zh-TW': '添加燈光偏好：「自然光」、「攝影棚燈光」',
    'zh-CN': '添加灯光偏好："自然光"、"摄影棚灯光"'
  },
  'settings.reset': {
    'en': 'Reset to Default',
    'zh-TW': '重置為預設',
    'zh-CN': '重置为默认'
  },
  'settings.save': {
    'en': 'Save Settings',
    'zh-TW': '儲存設定',
    'zh-CN': '保存设定'
  },

  // Progress Steps
  'progress.api': {
    'en': 'API',
    'zh-TW': 'API',
    'zh-CN': 'API'
  },
  'progress.photo': {
    'en': 'Photo',
    'zh-TW': '照片',
    'zh-CN': '照片'
  },
  'progress.clothing': {
    'en': 'Clothing',
    'zh-TW': '服裝',
    'zh-CN': '服装'
  },

  // Messages
  'message.apiSaved': {
    'en': 'API key saved successfully',
    'zh-TW': 'API 金鑰儲存成功',
    'zh-CN': 'API 密钥保存成功'
  },
  'message.photoSaved': {
    'en': 'Photo uploaded successfully',
    'zh-TW': '照片上傳成功',
    'zh-CN': '照片上传成功'
  },
  'message.photoCleared': {
    'en': 'Photo cleared',
    'zh-TW': '照片已清除',
    'zh-CN': '照片已清除'
  },
  'message.settingsSaved': {
    'en': 'Settings saved successfully',
    'zh-TW': '設定儲存成功',
    'zh-CN': '设定保存成功'
  },
  'message.settingsReset': {
    'en': 'Settings reset to default',
    'zh-TW': '設定已重置為預設',
    'zh-CN': '设定已重置为默认'
  },

  // Errors
  'error.apiRequired': {
    'en': 'Please enter API key',
    'zh-TW': '請輸入 API 金鑰',
    'zh-CN': '请输入 API 密钥'
  },
  'error.photoRequired': {
    'en': 'Please upload both user photo and clothing image',
    'zh-TW': '請上傳用戶照片和服裝圖片',
    'zh-CN': '请上传用户照片和服装图片'
  },
  'error.customPromptRequired': {
    'en': 'Please enter a custom prompt',
    'zh-TW': '請輸入自訂提示',
    'zh-CN': '请输入自定义提示'
  }
};

class I18n {
  private currentLanguage: Language = 'en';

  constructor() {
    this.detectLanguage();
  }

  private detectLanguage(): void {
    // Detect browser language
    const browserLang = navigator.language || navigator.languages?.[0];
    
    if (browserLang?.startsWith('zh')) {
      if (browserLang.includes('TW') || browserLang.includes('HK')) {
        this.currentLanguage = 'zh-TW';
      } else {
        this.currentLanguage = 'zh-CN';
      }
    } else {
      this.currentLanguage = 'en';
    }

    console.log(`Detected language: ${browserLang} -> ${this.currentLanguage}`);
  }

  getCurrentLanguage(): Language {
    return this.currentLanguage;
  }

  setLanguage(lang: Language): void {
    this.currentLanguage = lang;
  }

  t(key: string, fallback?: string): string {
    const translation = translations[key];
    if (!translation) {
      console.warn(`Missing translation for key: ${key}`);
      return fallback || key;
    }

    return translation[this.currentLanguage] || translation['en'] || fallback || key;
  }

  // Helper method to get all available languages
  getAvailableLanguages(): { code: Language; name: string }[] {
    return [
      { code: 'en', name: 'English' },
      { code: 'zh-TW', name: '繁體中文' },
      { code: 'zh-CN', name: '简体中文' }
    ];
  }
}

// Export singleton instance
export const i18n = new I18n();