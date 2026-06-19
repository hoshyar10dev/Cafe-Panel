import { useState, useRef, useEffect, useCallback } from 'react';

/**
 * کامپوننت برش تصویر پیشرفته
 * قابلیت‌ها: زوم، تغییر اندازه از ۴ گوشه و ۴ لبه، جابجایی کادر
 */
export default function ImageCropper({ imageSrc, onCropComplete, onCancel }) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const containerRef = useRef(null);
  
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  
  // وضعیت crop area
  const [cropArea, setCropArea] = useState({
    x: 50,
    y: 50,
    width: 200,
    height: 150,
  });
  
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [cropStart, setCropStart] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [zoomPercent, setZoomPercent] = useState(100);
  const zoom = zoomPercent / 100;

  // اندازه حداقل کادر برش
  const MIN_CROP_SIZE = 30;

  // بارگذاری تصویر
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageRef.current = img;
      setImageSize({ width: img.width, height: img.height });
      setImageLoaded(true);
      
      // محاسبه اندازه نمایش
      const container = containerRef.current;
      if (container) {
        const maxWidth = container.clientWidth;
        const maxHeight = 400;
        const ratio = Math.min(maxWidth / img.width, maxHeight / img.height);
        setDisplaySize({
          width: img.width * ratio,
          height: img.height * ratio,
        });
        
        // تنظیم اولیه crop area در مرکز
        const cropWidth = Math.min(250, img.width * ratio * 0.7);
        const cropHeight = cropWidth * 0.75;
        setCropArea({
          x: (img.width * ratio - cropWidth) / 2,
          y: (img.height * ratio - cropHeight) / 2,
          width: cropWidth,
          height: cropHeight,
        });
      }
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // رسم canvas
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    canvas.width = displaySize.width;
    canvas.height = displaySize.height;

    // پاک کردن canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // رسم تصویر با zoom
    const scaledWidth = displaySize.width * zoom;
    const scaledHeight = displaySize.height * zoom;
    const offsetX = (displaySize.width - scaledWidth) / 2;
    const offsetY = (displaySize.height - scaledHeight) / 2;
    
    ctx.drawImage(img, offsetX, offsetY, scaledWidth, scaledHeight);

    // رسم overlay تیره
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // پاک کردن ناحیه crop (نمایش تصویر اصلی)
    ctx.clearRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);
    ctx.drawImage(
      img,
      (cropArea.x - offsetX) / zoom,
      (cropArea.y - offsetY) / zoom,
      cropArea.width / zoom,
      cropArea.height / zoom,
      cropArea.x,
      cropArea.y,
      cropArea.width,
      cropArea.height
    );

    // رسم حاشیه crop area
    ctx.strokeStyle = '#C59A6F';
    ctx.lineWidth = 2;
    ctx.strokeRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);

    // رسم grid lines (قانون thirds)
    ctx.strokeStyle = 'rgba(197, 154, 111, 0.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    
    for (let i = 1; i < 3; i++) {
      const x = cropArea.x + (cropArea.width / 3) * i;
      ctx.beginPath();
      ctx.moveTo(x, cropArea.y);
      ctx.lineTo(x, cropArea.y + cropArea.height);
      ctx.stroke();
    }
    
    for (let i = 1; i < 3; i++) {
      const y = cropArea.y + (cropArea.height / 3) * i;
      ctx.beginPath();
      ctx.moveTo(cropArea.x, y);
      ctx.lineTo(cropArea.x + cropArea.width, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // رسم handle های resize (۴ گوشه + ۴ لبه)
    const handleSize = 12;
    ctx.fillStyle = '#C59A6F';
    ctx.strokeStyle = '#1A1613';
    ctx.lineWidth = 2;

    const handles = [
      { x: cropArea.x, y: cropArea.y }, // بالا-چپ
      { x: cropArea.x + cropArea.width / 2, y: cropArea.y }, // بالا-وسط
      { x: cropArea.x + cropArea.width, y: cropArea.y }, // بالا-راست
      { x: cropArea.x, y: cropArea.y + cropArea.height / 2 }, // وسط-چپ
      { x: cropArea.x + cropArea.width, y: cropArea.y + cropArea.height / 2 }, // وسط-راست
      { x: cropArea.x, y: cropArea.y + cropArea.height }, // پایین-چپ
      { x: cropArea.x + cropArea.width / 2, y: cropArea.y + cropArea.height }, // پایین-وسط
      { x: cropArea.x + cropArea.width, y: cropArea.y + cropArea.height }, // پایین-راست
    ];

    handles.forEach((h) => {
      ctx.beginPath();
      ctx.arc(h.x, h.y, handleSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }, [displaySize, cropArea, zoom]);

  useEffect(() => {
    if (imageLoaded) {
      drawCanvas();
    }
  }, [imageLoaded, drawCanvas]);

  // تشخیص handle تحت موس
  const getHandleAtPoint = (x, y) => {
    const handleRadius = 10;
    const handles = [
      { name: 'nw', x: cropArea.x, y: cropArea.y },
      { name: 'n', x: cropArea.x + cropArea.width / 2, y: cropArea.y },
      { name: 'ne', x: cropArea.x + cropArea.width, y: cropArea.y },
      { name: 'w', x: cropArea.x, y: cropArea.y + cropArea.height / 2 },
      { name: 'e', x: cropArea.x + cropArea.width, y: cropArea.y + cropArea.height / 2 },
      { name: 'sw', x: cropArea.x, y: cropArea.y + cropArea.height },
      { name: 's', x: cropArea.x + cropArea.width / 2, y: cropArea.y + cropArea.height },
      { name: 'se', x: cropArea.x + cropArea.width, y: cropArea.y + cropArea.height },
    ];

    for (const h of handles) {
      const dist = Math.sqrt((x - h.x) ** 2 + (y - h.y) ** 2);
      if (dist <= handleRadius) {
        return h.name;
      }
    }
    return null;
  };

  // تغییر cursor بر اساس موقعیت موس
  const getCursorStyle = (x, y) => {
    const handle = getHandleAtPoint(x, y);
    if (handle) {
      const cursors = {
        nw: 'nw-resize', n: 'n-resize', ne: 'ne-resize',
        w: 'w-resize', e: 'e-resize',
        sw: 'sw-resize', s: 's-resize', se: 'se-resize',
      };
      return cursors[handle];
    }
    if (
      x >= cropArea.x && x <= cropArea.x + cropArea.width &&
      y >= cropArea.y && y <= cropArea.y + cropArea.height
    ) {
      return 'move';
    }
    return 'default';
  };

  const [cursorStyle, setCursorStyle] = useState('default');

  const handleMouseMoveCursor = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setCursorStyle(getCursorStyle(x, y));
  };

  // هندل mouse events
  const handleMouseDown = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const handle = getHandleAtPoint(x, y);
    if (handle) {
      setIsResizing(true);
      setResizeHandle(handle);
      setDragStart({ x, y });
      setCropStart({ ...cropArea });
    } else if (
      x >= cropArea.x && x <= cropArea.x + cropArea.width &&
      y >= cropArea.y && y <= cropArea.y + cropArea.height
    ) {
      setIsDragging(true);
      setDragStart({ x: x - cropArea.x, y: y - cropArea.y });
    }
  };

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (isResizing && resizeHandle) {
      const dx = x - dragStart.x;
      const dy = y - dragStart.y;
      let newArea = { ...cropStart };

      switch (resizeHandle) {
        case 'nw':
          newArea.x = Math.min(cropStart.x + dx, cropStart.x + cropStart.width - MIN_CROP_SIZE);
          newArea.y = Math.min(cropStart.y + dy, cropStart.y + cropStart.height - MIN_CROP_SIZE);
          newArea.width = cropStart.width - (newArea.x - cropStart.x);
          newArea.height = cropStart.height - (newArea.y - cropStart.y);
          break;
        case 'n':
          newArea.y = Math.min(cropStart.y + dy, cropStart.y + cropStart.height - MIN_CROP_SIZE);
          newArea.height = cropStart.height - (newArea.y - cropStart.y);
          break;
        case 'ne':
          newArea.y = Math.min(cropStart.y + dy, cropStart.y + cropStart.height - MIN_CROP_SIZE);
          newArea.width = Math.max(MIN_CROP_SIZE, cropStart.width + dx);
          newArea.height = cropStart.height - (newArea.y - cropStart.y);
          break;
        case 'w':
          newArea.x = Math.min(cropStart.x + dx, cropStart.x + cropStart.width - MIN_CROP_SIZE);
          newArea.width = cropStart.width - (newArea.x - cropStart.x);
          break;
        case 'e':
          newArea.width = Math.max(MIN_CROP_SIZE, cropStart.width + dx);
          break;
        case 'sw':
          newArea.x = Math.min(cropStart.x + dx, cropStart.x + cropStart.width - MIN_CROP_SIZE);
          newArea.width = cropStart.width - (newArea.x - cropStart.x);
          newArea.height = Math.max(MIN_CROP_SIZE, cropStart.height + dy);
          break;
        case 's':
          newArea.height = Math.max(MIN_CROP_SIZE, cropStart.height + dy);
          break;
        case 'se':
          newArea.width = Math.max(MIN_CROP_SIZE, cropStart.width + dx);
          newArea.height = Math.max(MIN_CROP_SIZE, cropStart.height + dy);
          break;
      }

      // محدود کردن به bounds تصویر
      newArea.x = Math.max(0, newArea.x);
      newArea.y = Math.max(0, newArea.y);
      newArea.width = Math.min(newArea.width, displaySize.width - newArea.x);
      newArea.height = Math.min(newArea.height, displaySize.height - newArea.y);

      setCropArea(newArea);
    } else if (isDragging) {
      let newX = x - dragStart.x;
      let newY = y - dragStart.y;

      newX = Math.max(0, Math.min(newX, displaySize.width - cropArea.width));
      newY = Math.max(0, Math.min(newY, displaySize.height - cropArea.height));

      setCropArea((prev) => ({ ...prev, x: newX, y: newY }));
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
    setResizeHandle(null);
  };

  // هندل touch events
  const handleTouchStart = (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvasRef.current.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    const handle = getHandleAtPoint(x, y);
    if (handle) {
      setIsResizing(true);
      setResizeHandle(handle);
      setDragStart({ x, y });
      setCropStart({ ...cropArea });
    } else if (
      x >= cropArea.x && x <= cropArea.x + cropArea.width &&
      y >= cropArea.y && y <= cropArea.y + cropArea.height
    ) {
      setIsDragging(true);
      setDragStart({ x: x - cropArea.x, y: y - cropArea.y });
    }
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    if (!isDragging && !isResizing) return;

    const touch = e.touches[0];
    const rect = canvasRef.current.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    if (isResizing && resizeHandle) {
      const dx = x - dragStart.x;
      const dy = y - dragStart.y;
      let newArea = { ...cropStart };

      switch (resizeHandle) {
        case 'nw':
          newArea.x = Math.min(cropStart.x + dx, cropStart.x + cropStart.width - MIN_CROP_SIZE);
          newArea.y = Math.min(cropStart.y + dy, cropStart.y + cropStart.height - MIN_CROP_SIZE);
          newArea.width = cropStart.width - (newArea.x - cropStart.x);
          newArea.height = cropStart.height - (newArea.y - cropStart.y);
          break;
        case 'n':
          newArea.y = Math.min(cropStart.y + dy, cropStart.y + cropStart.height - MIN_CROP_SIZE);
          newArea.height = cropStart.height - (newArea.y - cropStart.y);
          break;
        case 'ne':
          newArea.y = Math.min(cropStart.y + dy, cropStart.y + cropStart.height - MIN_CROP_SIZE);
          newArea.width = Math.max(MIN_CROP_SIZE, cropStart.width + dx);
          newArea.height = cropStart.height - (newArea.y - cropStart.y);
          break;
        case 'w':
          newArea.x = Math.min(cropStart.x + dx, cropStart.x + cropStart.width - MIN_CROP_SIZE);
          newArea.width = cropStart.width - (newArea.x - cropStart.x);
          break;
        case 'e':
          newArea.width = Math.max(MIN_CROP_SIZE, cropStart.width + dx);
          break;
        case 'sw':
          newArea.x = Math.min(cropStart.x + dx, cropStart.x + cropStart.width - MIN_CROP_SIZE);
          newArea.width = cropStart.width - (newArea.x - cropStart.x);
          newArea.height = Math.max(MIN_CROP_SIZE, cropStart.height + dy);
          break;
        case 's':
          newArea.height = Math.max(MIN_CROP_SIZE, cropStart.height + dy);
          break;
        case 'se':
          newArea.width = Math.max(MIN_CROP_SIZE, cropStart.width + dx);
          newArea.height = Math.max(MIN_CROP_SIZE, cropStart.height + dy);
          break;
      }

      newArea.x = Math.max(0, newArea.x);
      newArea.y = Math.max(0, newArea.y);
      newArea.width = Math.min(newArea.width, displaySize.width - newArea.x);
      newArea.height = Math.min(newArea.height, displaySize.height - newArea.y);

      setCropArea(newArea);
    } else if (isDragging) {
      let newX = x - dragStart.x;
      let newY = y - dragStart.y;
      newX = Math.max(0, Math.min(newX, displaySize.width - cropArea.width));
      newY = Math.max(0, Math.min(newY, displaySize.height - cropArea.height));
      setCropArea((prev) => ({ ...prev, x: newX, y: newY }));
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    setIsResizing(false);
    setResizeHandle(null);
  };

  // کنترل‌های زوم
  const handleZoomIn = () => setZoomPercent((prev) => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoomPercent((prev) => Math.max(prev - 25, 0));
  const handleZoomReset = () => setZoomPercent(100);

  // تأیید برش
  const handleConfirm = () => {
    if (!imageRef.current) return;

    // محاسبه موقعیت تصویر در canvas (با در نظر گرفتن zoom)
    const scaledWidth = displaySize.width * zoom;
    const scaledHeight = displaySize.height * zoom;
    const offsetX = (displaySize.width - scaledWidth) / 2;
    const offsetY = (displaySize.height - scaledHeight) / 2;

    // تبدیل مختصات crop از display به image coordinates
    const cropInImageDisplay = {
      x: cropArea.x - offsetX,
      y: cropArea.y - offsetY,
      width: cropArea.width,
      height: cropArea.height,
    };

    // تبدیل به مختصات واقعی تصویر
    const realCrop = {
      x: Math.round((cropInImageDisplay.x / scaledWidth) * imageSize.width),
      y: Math.round((cropInImageDisplay.y / scaledHeight) * imageSize.height),
      width: Math.round((cropInImageDisplay.width / scaledWidth) * imageSize.width),
      height: Math.round((cropInImageDisplay.height / scaledHeight) * imageSize.height),
    };

    // محدود کردن به ابعاد تصویر
    realCrop.x = Math.max(0, realCrop.x);
    realCrop.y = Math.max(0, realCrop.y);
    realCrop.width = Math.min(realCrop.width, imageSize.width - realCrop.x);
    realCrop.height = Math.min(realCrop.height, imageSize.height - realCrop.y);

    const cropPercent = {
      x: (realCrop.x / imageSize.width) * 100,
      y: (realCrop.y / imageSize.height) * 100,
      width: (realCrop.width / imageSize.width) * 100,
      height: (realCrop.height / imageSize.height) * 100,
    };

    if (onCropComplete) {
      onCropComplete(cropPercent, realCrop);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onCancel} />

      <div className="relative glass-panel p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* هدر */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-cafe-accent flex items-center gap-2">
            <span>✂️</span> ویرایش و برش تصویر
          </h2>
          <button
            onClick={onCancel}
            className="text-cafe-light/50 hover:text-cafe-light transition-colors text-2xl"
          >
            ✕
          </button>
        </div>

        {/* ناحیه Crop */}
        <div 
          ref={containerRef}
          className="relative w-full bg-black rounded-xl overflow-hidden mb-4 flex items-center justify-center"
          style={{ minHeight: '320px' }}
        >
          {imageLoaded ? (
            <canvas
              ref={canvasRef}
              style={{ cursor: cursorStyle }}
              onMouseDown={handleMouseDown}
              onMouseMove={(e) => { handleMouseMove(e); handleMouseMoveCursor(e); }}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            />
          ) : (
            <div className="text-cafe-light/50 py-8">در حال بارگذاری تصویر...</div>
          )}
        </div>

        {/* کنترل‌های زوم */}
        <div className="mb-4">
          <label className="block text-cafe-light/70 text-sm mb-2">
            بزرگنمایی: {zoomPercent}%
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={handleZoomOut}
              className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-cafe-light flex items-center justify-center transition-all text-lg font-bold"
              title="کوچک‌نمایی"
            >
              −
            </button>
            <input
              type="range"
              min={0}
              max={200}
              step={1}
              value={zoomPercent}
              onChange={(e) => setZoomPercent(Number(e.target.value))}
              className="flex-1 h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cafe-accent"
            />
            <button
              onClick={handleZoomIn}
              className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-cafe-light flex items-center justify-center transition-all text-lg font-bold"
              title="بزرگ‌نمایی"
            >
              +
            </button>
            <button
              onClick={handleZoomReset}
              className="px-3 h-10 rounded-lg bg-cafe-accent/20 hover:bg-cafe-accent/30 text-cafe-accent text-sm transition-all"
              title="بازنشانی زوم به حالت پیش‌فرض"
            >
              100%
            </button>
          </div>
        </div>

        {/* راهنما */}
        <div className="mb-4 p-3 bg-cafe-accent/10 border border-cafe-accent/30 rounded-xl">
          <p className="text-cafe-light/80 text-sm">
            💡 کادر نارنجی را جابجا کنید. از دایره‌های گوشه و لبه برای تغییر اندازه استفاده کنید. با دکمه‌های + و − زوم کنید.
          </p>
        </div>

        {/* دکمه‌ها */}
        <div className="flex gap-3">
          <button
            onClick={handleConfirm}
            disabled={!imageLoaded}
            className="flex-1 bg-cafe-accent hover:bg-cafe-accent/80 disabled:opacity-50 text-cafe-dark font-bold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
          >
            <span>✓</span> تأیید برش
          </button>
          <button
            onClick={onCancel}
            className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-cafe-light py-3 rounded-xl transition-all duration-200"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}