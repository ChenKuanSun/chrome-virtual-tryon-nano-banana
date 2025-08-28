# Virtual Try-On Chrome Extension

A Chrome extension that uses Google Gemini 2.5 Flash to create virtual try-on effects for clothing.

## Setup Instructions

### 1. Get Gemini API Key
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the API key for later use

### 2. Install Extension
1. Run `npm run build` to build the extension
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked" and select the `dist` folder

### 3. Configure Extension
1. Click the extension icon in Chrome toolbar
2. Enter your Gemini API key and click "Save"
3. Upload your photo by clicking "Upload Photo" or dragging an image

## How to Use

### Method 1: Using the Popup
1. Click the extension icon
2. Upload your photo and a clothing image
3. Click "Start Try-On"

### Method 2: Right-click on clothing images
1. Right-click any clothing image on a website
2. Select "🍌 虛擬試穿這件衣服" from the context menu
3. The extension will automatically process the try-on

## Features

- **Virtual Try-On**: AI-powered clothing try-on using Gemini 2.5 Flash
- **Context Menu Integration**: Right-click any clothing image to try it on
- **Image Processing**: Automatic compression and format validation
- **Results Management**: Download and share try-on results
- **Storage Management**: Automatic cleanup of old data

## Technical Details

- Uses Google Gemini 2.5 Flash Image Preview model
- Supports JPEG, PNG, and WebP image formats
- Maximum image size: 5MB
- Images are automatically compressed to 1024x1024px max
- Stores user photo and API key locally in Chrome storage

## Troubleshooting

### Common Issues

1. **"API Key not configured"**: Make sure you've entered and saved your Gemini API key
2. **"Permission denied"**: Make sure the manifest has the correct permissions
3. **"Service worker registration failed"**: Try reloading the extension
4. **Poor try-on results**: Use clear, well-lit photos with the person facing forward

### Requirements

- Chrome browser (Manifest V3 compatible)
- Valid Gemini API key
- Internet connection for API calls

## Privacy

- Your photos are only sent to Google Gemini API for processing
- API key and photos are stored locally in Chrome storage
- No data is sent to third-party servers except Google Gemini