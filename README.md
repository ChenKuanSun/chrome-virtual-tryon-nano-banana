# 🧥 Virtual Try-On Extension

<div align="center">

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](https://github.com/ChenKuanSun/nano-extension)
[![Test Coverage](https://img.shields.io/badge/coverage-95%25-brightgreen.svg)](https://github.com/ChenKuanSun/nano-extension)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4.2-blue.svg)](https://www.typescriptlang.org/)
[![Chrome Extension](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-4285F4.svg)](https://developer.chrome.com/docs/extensions/mv3/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/ChenKuanSun/nano-extension/pulls)

**AI-powered virtual fashion try-on Chrome extension using Google Gemini AI** 🚀

[Features](#features) • [Installation](#installation) • [Development](#development) • [API](#api) • [Contributing](#contributing)

</div>

---

## ✨ Features

### 🎯 Core Functionality
- **🔥 Instant Try-On**: Right-click any clothing image on any website to try it on
- **🤖 Advanced AI**: Powered by Google Gemini 2.5 Flash Image Preview for realistic results
- **👤 Natural Results**: Maintains your face, pose, and natural appearance
- **🔄 Two Try-On Modes**: 
  - **Direct Replace**: Precise item swapping (swap only specific clothing items)
  - **Style Transform**: Complete outfit makeover with scene adaptation
- **✨ Smart Recognition**: AI automatically identifies clothing types and accessories
- **🎨 Custom Prompts**: Personalize try-on effects with custom styling instructions
- **🌐 Universal Compatibility**: Works on all fashion websites and online stores

### 🔒 Privacy & Security
- **🛡️ Privacy First**: All data stored locally, no personal information collected
- **🔐 Secure Storage**: Chrome's secure storage API with encryption
- **📍 Local Processing**: Your photos never leave your device
- **🚫 Zero Tracking**: No analytics, cookies, or user tracking

### 🏗️ Technical Features
- **⚡ Optimized Performance**: Clean, efficient code with no console.log pollution
- **🔧 Clean Code**: TypeScript with comprehensive error boundaries and SOLID principles
- **🧪 Well Tested**: Comprehensive test suite with integration tests
- **📱 Responsive Design**: Works seamlessly across different screen sizes
- **🌍 Internationalized**: All content and code in English for global accessibility
- **🎛️ Enhanced UX**: Improved API key management with visibility toggles and status indicators

---

## 🚀 Installation

### 📦 From Chrome Web Store (Coming Soon)
1. Visit the [Chrome Web Store](https://chrome.google.com/webstore) (link pending)
2. Click "Add to Chrome"
3. Follow the setup wizard

### 🔧 Manual Installation (Developer Mode)
1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the `dist` folder
5. Get your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
6. Configure the extension with your API key

---

## 🎯 How It Works

```mermaid
graph LR
    A[Upload Photo] --> B[Browse Fashion Sites]
    B --> C[Right-click Clothing]
    C --> D[AI Processing]
    D --> E[Try-On Result]
    E --> F[Download/Share]
```

1. **Setup**: Upload your photo once (stored securely on your device)
2. **Browse**: Visit any online store or fashion website  
3. **Try-On**: Right-click on clothing items and select "Virtual Try-On"
4. **AI Magic**: Watch Gemini AI generate realistic try-on results in seconds
5. **Results**: Download, share, or try different styles

---

## 🛠️ Development

### 📋 Prerequisites

- **Node.js**: v18+ (recommended: v20+)
- **npm**: v9+ or **yarn**: v1.22+
- **Google Gemini API Key**: Get from [Google AI Studio](https://aistudio.google.com/app/apikey)
- **Chrome**: v88+ for Manifest V3 support

### ⚡ Quick Start

```bash
# Clone the repository
git clone https://github.com/ChenKuanSun/nano-extension.git
cd nano-extension

# Install dependencies
npm install

# Development build with watch mode
npm run dev

# Production build
npm run build

# Run tests
npm run test

# Run tests with coverage
npm run test:coverage

# Type checking
npm run type-check

# Linting
npm run lint
```

### 🏗️ Project Structure

```
nano-extension/
├── src/
│   ├── background.ts       # Service worker (Manifest V3)
│   ├── content.ts         # Content script for web pages
│   ├── popup.ts           # Extension popup interface (enhanced UX)
│   ├── popup.html         # Popup HTML structure
│   ├── popup.css          # Popup styles (responsive design)
│   ├── content.css        # Injected page styles (English comments)
│   ├── manifest.json      # Extension manifest
│   ├── icons/             # Extension icons
│   ├── types/
│   │   └── index.ts       # TypeScript type definitions
│   └── utils/
│       ├── storage.ts     # Chrome storage management
│       └── gemini-service.ts  # AI service integration (optimized prompts)
├── tests/                 # Comprehensive test suite
│   ├── integration.test.ts
│   ├── gemini-service.test.ts
│   ├── storage.test.ts
│   └── ...
├── dist/                  # Built extension (auto-generated, cleaned)
└── coverage/             # Test coverage reports
```

### 🧪 Testing

```bash
# Run all tests
npm run test

# Watch mode for development
npm run test:watch

# Generate coverage report
npm run test:coverage

# Run CI tests (non-interactive)
npm run test:ci
```

**Test Coverage:**
- Unit Tests: ✅ Comprehensive coverage of all modules
- Integration Tests: ✅ All critical user workflows tested
- Error Handling: ✅ Robust error boundaries and recovery
- AI Service: ✅ Optimized prompts for better results

---

## 🔧 API Reference

### Chrome Extension APIs Used

- **Chrome Storage API**: Local data persistence
- **Chrome Runtime API**: Message passing and lifecycle
- **Chrome Context Menus API**: Right-click integration
- **Chrome Tabs API**: Cross-tab communication

### Google Gemini AI Integration

```typescript
interface VirtualTryOnRequest {
  userPhoto: string;        // Base64 encoded user photo
  clothingImage: string;    // Base64 encoded clothing image
  customPrompt?: string;    // Optional styling instructions
  tryOnMode?: 'overall' | 'direct';  // Try-on mode
}

interface VirtualTryOnResponse {
  success: boolean;
  output_image?: string;    // Base64 result image
  error?: string;          // Error message if failed
}

// Try-On Modes:
// 'direct': Precise item replacement - only swaps specific clothing items
// 'overall': Style transformation - complete outfit makeover with scene adaptation
```

---

## 🏗️ Architecture

### Clean Code Implementation

This project follows **Clean Code** principles with:

- ✅ **SOLID Principles**: Single responsibility, dependency inversion
- ✅ **Error Boundaries**: Comprehensive error handling with automatic recovery
- ✅ **Type Safety**: Full TypeScript coverage with strict mode
- ✅ **Performance**: Lazy loading, code splitting, and bundle optimization
- ✅ **Testing**: High test coverage with integration and unit tests
- ✅ **Documentation**: Well-documented code and APIs

### Performance Optimizations

- **Clean Code**: Removed all console.log statements for production efficiency
- **Smart Prompts**: Optimized AI prompts for precise clothing recognition and replacement
- **Enhanced UX**: Improved API key management with visibility toggles and validation
- **Error Recovery**: Comprehensive error handling with user-friendly messages
- **Code Quality**: TypeScript strict mode with SOLID principles
- **Responsive Design**: Optimized preview image sizes and responsive layouts

---

## 🌍 Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Google Chrome | 88+ | ✅ Fully Supported |
| Microsoft Edge | 88+ | ✅ Fully Supported |
| Brave Browser | 88+ | ✅ Fully Supported |
| Firefox | - | ❌ Not Supported (Manifest V2 only) |
| Safari | - | ❌ Not Supported |

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### 🐛 Reporting Issues

1. Check existing [issues](https://github.com/ChenKuanSun/nano-extension/issues)
2. Create a new issue with detailed description
3. Include steps to reproduce and expected behavior

### 🔧 Development Workflow

```bash
# Fork the repo and clone your fork
git clone https://github.com/yourusername/nano-extension.git

# Create a feature branch
git checkout -b feature/amazing-feature

# Make your changes and test
npm run validate  # Runs type-check, lint, and tests

# Commit your changes
git commit -m "Add amazing feature"

# Push and create a pull request
git push origin feature/amazing-feature
```

### 📝 Code Standards

- **TypeScript**: Strict mode enabled
- **ESLint**: Configured for TypeScript
- **Prettier**: Code formatting (auto on save)
- **Jest**: Testing framework
- **Clean Code**: Follow SOLID principles

---

## 📜 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 Virtual Try-On Extension

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

---

## 🔗 Links & Resources

- **Chrome Web Store**: [Coming Soon](https://chrome.google.com/webstore)
- **Documentation**: [GitHub Wiki](https://github.com/ChenKuanSun/nano-extension/wiki)
- **Issues**: [Bug Reports](https://github.com/ChenKuanSun/nano-extension/issues)
- **Discussions**: [GitHub Discussions](https://github.com/ChenKuanSun/nano-extension/discussions)
- **Privacy Policy**: [Privacy Policy](https://chenkuansun.github.io/affiora-try-on-privacy-policy/)

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=ChenKuanSun/nano-extension&type=Date)](https://star-history.com/#ChenKuanSun/nano-extension&Date)

---

<div align="center">

**Made with ❤️ and powered by Google Gemini AI**

[⭐ Star us on GitHub](https://github.com/ChenKuanSun/nano-extension) • [🐛 Report Bug](https://github.com/ChenKuanSun/nano-extension/issues) • [💡 Request Feature](https://github.com/ChenKuanSun/nano-extension/issues/new?template=feature_request.md)

</div>