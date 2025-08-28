const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * 打包腳本 - 為Chrome商店發布準備擴展包
 */

const DIST_DIR = path.join(__dirname, '../dist');
const PACKAGE_DIR = path.join(__dirname, '../package');

function main() {
  console.log('🚀 開始打包Chrome擴展...');

  // 1. 確保dist目錄存在且包含構建文件
  if (!fs.existsSync(DIST_DIR)) {
    console.error('❌ dist目錄不存在，請先運行 npm run build');
    process.exit(1);
  }

  // 2. 創建package目錄
  if (fs.existsSync(PACKAGE_DIR)) {
    fs.rmSync(PACKAGE_DIR, { recursive: true });
  }
  fs.mkdirSync(PACKAGE_DIR, { recursive: true });

  // 3. 複製必要文件到package目錄
  const filesToCopy = [
    'manifest.json',
    'background.js',
    'content.js',
    'content.css',
    'popup.js',
    'popup.css',
    'popup.html'
  ];

  filesToCopy.forEach(file => {
    const srcPath = path.join(DIST_DIR, file);
    const destPath = path.join(PACKAGE_DIR, file);
    
    if (fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, destPath);
      console.log(`✅ 複製: ${file}`);
    } else {
      console.warn(`⚠️  文件不存在: ${file}`);
    }
  });

  // 4. 複製icons目錄（如果存在）
  const iconsDir = path.join(DIST_DIR, 'icons');
  if (fs.existsSync(iconsDir)) {
    const packageIconsDir = path.join(PACKAGE_DIR, 'icons');
    fs.mkdirSync(packageIconsDir, { recursive: true });
    
    const iconFiles = fs.readdirSync(iconsDir);
    iconFiles.forEach(file => {
      fs.copyFileSync(
        path.join(iconsDir, file),
        path.join(packageIconsDir, file)
      );
    });
    console.log('✅ 複製: icons目錄');
  }

  // 5. 驗證manifest.json
  const manifestPath = path.join(PACKAGE_DIR, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      
      // 基本驗證
      const requiredFields = ['name', 'version', 'manifest_version', 'description'];
      const missingFields = requiredFields.filter(field => !manifest[field]);
      
      if (missingFields.length > 0) {
        console.error(`❌ manifest.json缺少必要字段: ${missingFields.join(', ')}`);
        process.exit(1);
      }
      
      console.log(`✅ manifest.json驗證通過 (v${manifest.version})`);
    } catch (error) {
      console.error('❌ manifest.json格式錯誤:', error.message);
      process.exit(1);
    }
  }

  // 6. 創建ZIP文件
  try {
    const zipName = `virtual-tryon-extension-${getVersion()}.zip`;
    const zipPath = path.join(__dirname, '../', zipName);
    
    // 刪除舊的ZIP文件
    if (fs.existsSync(zipPath)) {
      fs.unlinkSync(zipPath);
    }
    
    // 創建ZIP
    process.chdir(PACKAGE_DIR);
    execSync(`zip -r "${zipPath}" .`, { stdio: 'inherit' });
    
    console.log(`✅ 創建ZIP文件: ${zipName}`);
    console.log(`📦 文件大小: ${(fs.statSync(zipPath).size / 1024 / 1024).toFixed(2)}MB`);
    
  } catch (error) {
    console.error('❌ 創建ZIP文件失敗:', error.message);
    process.exit(1);
  }

  // 7. 清理package目錄
  fs.rmSync(PACKAGE_DIR, { recursive: true });
  console.log('🧹 清理臨時文件');

  console.log('🎉 打包完成！');
  console.log('\n📋 接下來的步驟:');
  console.log('1. 在Chrome中加載擴展進行測試');
  console.log('2. 準備商店資料（圖標、截圖、描述等）');
  console.log('3. 上傳到Chrome Web Store');
}

function getVersion() {
  try {
    const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
    return packageJson.version;
  } catch {
    return 'unknown';
  }
}

// 運行腳本
if (require.main === module) {
  main();
}
