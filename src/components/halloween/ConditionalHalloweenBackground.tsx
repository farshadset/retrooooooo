'use client';

import { useTheme } from '@/contexts/ThemeContext';
import HalloweenBackground from './HalloweenBackground';
import { useEffect, useState } from 'react';

export function ConditionalHalloweenBackground() {
  const { currentTheme } = useTheme();
  const [showBackground, setShowBackground] = useState(false);
  
  useEffect(() => {
    // چک کردن که آیا halloweenBackground فعال است یا نه
    const isActive = currentTheme.halloweenBackground === true;
    setShowBackground(isActive);
    
    // Debug: برای بررسی مقدار
    if (process.env.NODE_ENV === 'development') {
      console.log('🎃 Halloween Background Check:', {
        halloweenBackground: currentTheme.halloweenBackground,
        isActive,
        fullTheme: currentTheme
      });
    }
  }, [currentTheme]);
  
  // فقط اگر halloweenBackground فعال باشد، بک‌گراند را نمایش بده
  if (!showBackground) {
    return null;
  }
  
  return <HalloweenBackground />;
}

