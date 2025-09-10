import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const inputSvg = path.join(__dirname, 'public/icons/icon.svg');
const outputDir = path.join(__dirname, 'public/icons');

// 需要生成的图标尺寸
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

async function generateIcons() {
  console.log('开始生成PWA图标...');
  
  // 确保输出目录存在
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  for (const size of sizes) {
    const outputPath = path.join(outputDir, `icon-${size}x${size}.png`);
    
    try {
      await sharp(inputSvg)
        .resize(size, size, {
          fit: 'cover',
          background: { r: 33, g: 150, b: 243, alpha: 1 } // #2196F3
        })
        .png({
          quality: 95,
          compressionLevel: 9
        })
        .toFile(outputPath);
      
      console.log(`✓ 生成图标: ${size}x${size}`);
    } catch (error) {
      console.error(`✗ 生成图标失败 ${size}x${size}:`, error.message);
    }
  }

  // 生成 Apple Touch Icon
  try {
    await sharp(inputSvg)
      .resize(180, 180, {
        fit: 'cover',
        background: { r: 33, g: 150, b: 243, alpha: 1 }
      })
      .png({ quality: 95 })
      .toFile(path.join(__dirname, 'public/apple-touch-icon.png'));
    
    console.log('✓ 生成 Apple Touch Icon');
  } catch (error) {
    console.error('✗ 生成 Apple Touch Icon 失败:', error.message);
  }

  // 生成 Mask Icon (Safari)
  try {
    const svgContent = fs.readFileSync(inputSvg, 'utf8');
    const maskIconSvg = svgContent
      .replace(/fill="[^"]*"/g, 'fill="black"')
      .replace(/stroke="[^"]*"/g, 'stroke="black"')
      .replace(/<defs>[\s\S]*?<\/defs>/g, '');
    
    fs.writeFileSync(path.join(__dirname, 'public/masked-icon.svg'), maskIconSvg);
    console.log('✓ 生成 Mask Icon');
  } catch (error) {
    console.error('✗ 生成 Mask Icon 失败:', error.message);
  }

  console.log('✨ 所有图标生成完成!');
}

generateIcons().catch(console.error);