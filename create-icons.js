const fs = require('fs');
const path = require('path');

// Create simple base64 encoded PNG icons
const createIcon = (size) => {
  // This is a simple 1x1 pixel transparent PNG as base64
  const base64Header = 'data:image/png;base64,';
  
  // Simple colored square PNG for different sizes
  const coloredSquare = (size, color) => {
    // Create a canvas-like representation
    const canvas = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#4ECDC4"/>
          <stop offset="100%" style="stop-color:#45B7D1"/>
        </linearGradient>
      </defs>
      <rect width="${size}" height="${size}" fill="url(#grad)" rx="8"/>
      <circle cx="${size/2}" cy="${size/3}" r="${size/8}" fill="white"/>
      <rect x="${size/4}" y="${size/2}" width="${size/2}" height="${size/3}" fill="white" rx="4"/>
      <text x="${size/2}" y="${size - 4}" text-anchor="middle" font-size="${size/8}" fill="white">AI</text>
    </svg>`;
    
    return canvas;
  };
  
  return coloredSquare(size);
};

// Create icon files
const sizes = [16, 32, 48, 128];
const iconsDir = path.join(__dirname, 'dist', 'icons');

// Make sure icons directory exists
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

sizes.forEach(size => {
  const svgContent = createIcon(size);
  const filename = `icon${size}.svg`;
  fs.writeFileSync(path.join(iconsDir, filename), svgContent);
  console.log(`Created ${filename}`);
});

console.log('Icons created successfully!');