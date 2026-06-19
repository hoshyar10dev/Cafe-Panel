const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const getFullImageUrl = (imageUrl) => {
  if (!imageUrl) return null;
  
  // اگر مسیر کامل است (با http شروع می‌شود)، همان را برگردان
  if (imageUrl.startsWith('http')) {
    return imageUrl;
  }
  
  // اگر مسیر نسبی است (با / شروع می‌شود)، آدرس سرور را اضافه کن
  if (imageUrl.startsWith('/')) {
    return `${API_URL}${imageUrl}`;
  }
  
  // در غیر این صورت، فرض کن مسیر نسبی به uploads است
  return `${API_URL}/uploads/${imageUrl}`;
};

export default getFullImageUrl;