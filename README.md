# Affiora Virtual Try-On Assistant

🍌 AI-powered virtual fashion try-on Chrome extension using Google Gemini AI.

## Features

- **Instant Try-On**: Right-click any clothing image on any website to try it on
- **Advanced AI**: Powered by Google Gemini AI (Nano Banana) for realistic results
- **Natural Results**: Maintains your face, pose, and natural appearance
- **Custom Styling**: Personalize try-on effects with custom prompts
- **Universal Compatibility**: Works on all fashion websites and online stores
- **Privacy First**: All data stored locally, no personal information collected

## How It Works

1. **Setup**: Upload your photo in the extension (stored securely on your device)
2. **Browse**: Visit any online store or fashion website  
3. **Try-On**: Right-click on clothing items and select "Virtual Try-On"
4. **See Results**: Watch AI generate realistic try-on results in seconds
5. **Shop Confidently**: Make informed purchasing decisions

## Installation

1. Download the extension from Chrome Web Store
2. Add your Google Gemini API key (get it from [Google AI Studio](https://aistudio.google.com/app/apikey))
3. Upload your photo once
4. Start trying on clothes anywhere on the web!

## Development

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Google Gemini API key

### Setup
\`\`\`bash
git clone https://github.com/ChenKuanSun/nano-extension.git
cd nano-extension
npm install
\`\`\`

### Development Build
\`\`\`bash
npm run dev
\`\`\`

### Production Build
\`\`\`bash
npm run build
\`\`\`

The built extension will be in the \`dist/\` folder, ready for Chrome Web Store upload.

## Privacy & Security

- ✅ No personal data collection
- ✅ Local storage only
- ✅ Encrypted API communications
- ✅ GDPR & CCPA compliant
- ✅ Full user control over data

See our [Privacy Policy](https://chenkuansun.github.io/affiora-try-on-privacy-policy/) for details.

## Technology Stack

- **Frontend**: TypeScript, HTML5, CSS3
- **AI Engine**: Google Gemini 2.5 Flash Image Preview
- **Build System**: Webpack 5
- **Extension API**: Chrome Extension Manifest V3
- **Storage**: Chrome Storage API (local)

## Browser Support

- Chrome 88+ (Manifest V3 required)
- Microsoft Edge 88+ (Chromium-based)

## License

This project is licensed under the MIT License.

## Support

- 📧 Contact us through the Chrome Web Store support page
- 🐛 Report bugs via GitHub Issues
- 💡 Feature requests welcome!

---

**Powered by Nano Banana Technology** 🍌

© 2025 Affiora Virtual Try-On Assistant. All rights reserved.
