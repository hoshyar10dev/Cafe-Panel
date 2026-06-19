let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  console.warn('ماژول sharp یافت نشد. پردازش تصویر نادیده گرفته می‌شود.');
}

const path = require('path');
const fs = require('fs');

/**
 * پردازش و تبدیل تصاویر آپلود شده به WebP
 * این middleware بعد از multer اجرا می‌شود و تصویر را پردازش می‌کند
 */
const processImage = async (req, res, next) => {
  try {
    // اگر فایلی آپلود نشده یا sharp در دسترس نیست، ادامه بده
    if (!req.file || !sharp) {
      return next();
    }

    const filePath = req.file.path;
    const extname = path.extname(req.file.originalname).toLowerCase();
    
    // فقط تصاویر را پردازش کن
    const imageTypes = ['.jpg', '.jpeg', '.png', '.webp'];
    if (!imageTypes.includes(extname)) {
      return next();
    }

    // نام فایل جدید با پسوند webp
    const newFilename = req.file.filename.replace(/\.[^/.]+$/, '.webp');
    const outputPath = path.join(path.dirname(filePath), newFilename);

    // پردازش تصویر با sharp
    let sharpInstance = sharp(filePath);
    
    // دریافت اطلاعات تصویر
    const metadata = await sharpInstance.metadata();
    
    // اگر مختصات crop ارسال شده، اعمال کن
    if (req.body.crop) {
      try {
        const crop = JSON.parse(req.body.crop);
        const { x, y, width, height } = crop;
        
        // محاسبه مختصات واقعی بر اساس ابعاد تصویر
        const left = Math.round((x / 100) * metadata.width);
        const top = Math.round((y / 100) * metadata.height);
        const cropWidth = Math.round((width / 100) * metadata.width);
        const cropHeight = Math.round((height / 100) * metadata.height);
        
        sharpInstance = sharpInstance.extract({
          left,
          top,
          width: cropWidth,
          height: cropHeight
        });
      } catch (e) {
        console.warn('Invalid crop data:', e.message);
      }
    }

    // تبدیل به WebP با کیفیت 80
    await sharpInstance
      .webp({ quality: 80 })
      .toFile(outputPath);

    // حذف فایل اصلی (غیر WebP)
    fs.unlinkSync(filePath);

    // به‌روزرسانی اطلاعات فایل در req
    req.file.filename = newFilename;
    req.file.path = outputPath;
    req.file.mimetype = 'image/webp';

    console.log(`Image processed: ${req.file.originalname} -> ${newFilename}`);
    next();
  } catch (error) {
    console.error('Image processing error:', error);
    // اگر خطا رخ داد، بدون پردازش ادامه بده
    next();
  }
};

module.exports = processImage;