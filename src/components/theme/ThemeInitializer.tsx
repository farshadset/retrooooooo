import { ThemeConfig } from '@/types/theme'

/**
 * ThemeInitializer - یک Server Component که theme را از Supabase دریافت می‌کند
 * و به صورت inline script در HTML قرار می‌دهد تا از Flash of Default Theme جلوگیری کند
 */
interface ThemeInitializerProps {
  serverTheme: ThemeConfig
}

export function ThemeInitializer({ serverTheme }: ThemeInitializerProps) {
  // Serialize theme for injection into HTML
  // JSON.stringify already escapes quotes and special characters safely
  const themeJson = JSON.stringify(serverTheme)
  
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
          (function() {
            'use strict';
            
            // Safari-compatible initialization - non-blocking
            // Use requestIdleCallback if available, otherwise setTimeout
            function scheduleInit(callback) {
              if (typeof requestIdleCallback !== 'undefined') {
                requestIdleCallback(callback, { timeout: 100 });
              } else {
                setTimeout(callback, 0);
              }
            }
            
            function hslToHex(hsl) {
              // Parse HSL string like "0 68% 42%" or "45 56% 88%"
              const match = hsl.match(/(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/);
              if (!match) {
                return '#F97316'; // Fallback to default orange
              }
              
              const h = parseFloat(match[1]);
              const s = parseFloat(match[2]) / 100;
              const l = parseFloat(match[3]) / 100;
              
              const a = s * Math.min(l, 1 - l);
              const f = (n) => {
                const k = (n + h / 30) % 12;
                const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
                return Math.round(255 * color)
                  .toString(16)
                  .padStart(2, '0');
              };
              return '#' + f(0) + f(8) + f(4);
            }
            
            function updateThemeColor(theme) {
              try {
                // Always use primary color for theme-color meta tag (browser top bar)
                // (رنگ اصلی سایت در پاپ آپ ادمین / بخش رنگ‌ها تعریف می‌شود)
                const primaryColor = (theme.colors && theme.colors.primary) || '0 68% 42%';
                
                // Convert HSL to HEX for theme-color meta tag
                const themeColorHex = hslToHex(primaryColor);
                
                // Update theme-color meta tag
                let themeColorMeta = document.querySelector('meta[name="theme-color"]');
                if (!themeColorMeta) {
                  themeColorMeta = document.createElement('meta');
                  themeColorMeta.setAttribute('name', 'theme-color');
                  document.head.appendChild(themeColorMeta);
                }
                themeColorMeta.setAttribute('content', themeColorHex);
              } catch (e) {
                // Ignore errors
              }
            }
            
            function applyTheme(theme) {
              try {
                const root = document.documentElement;
                if (!root || !root.style) return;
                
                // NOTE: Do NOT update theme-color here!
                // theme-color is already set correctly from serverTheme (Supabase)
                // and will be updated by ThemeContext when user changes theme in admin
                
                // Apply theme colors to CSS variables immediately
                if (theme.colors) {
                  Object.entries(theme.colors).forEach(([key, value]) => {
                    const cssVar = key.replace(/([A-Z])/g, '-$1').toLowerCase();
                    try {
                      root.style.setProperty('--' + cssVar, value, 'important');
                    } catch (e) {
                      // Ignore errors
                    }
                  });
                  
                  // Apply menu item font colors with fallback to auto colors
                  // همیشه از تم پیش‌فرض برای محاسبه رنگ‌های خودکار استفاده می‌کنیم
                  try {
                    // استفاده از مقدار ثابت تم پیش‌فرض: '45 56% 88%' (light background)
                    const defaultBackground = '45 56% 88%';
                    const bgParts = defaultBackground.split(' ');
                    const lightnessRaw = bgParts[2] || '50%';
                    const lightnessValue = parseFloat(String(lightnessRaw).replace('%', ''));
                    const isDarkBackground = lightnessValue < 50; // false برای تم پیش‌فرض
                    const isSpectrumBackground = theme.spectrumBackground === true;
                    const isGradientBackground = theme.gradientBackground === true;
                    
                    // Auto colors for fallback - استفاده از منطق تم پیش‌فرض
                    const autoTitleColor = isSpectrumBackground 
                      ? '0 0% 100%'
                      : (isGradientBackground 
                        ? (isDarkBackground ? '0 0% 100%' : '0 0% 9%')
                        : (isDarkBackground ? '0 0% 100%' : '0 0% 9%'));
                    
                    const autoDescriptionColor = isSpectrumBackground
                      ? '0 0% 85%'
                      : (isGradientBackground
                        ? (isDarkBackground ? '0 0% 85%' : '0 0% 40%')
                        : (isDarkBackground ? '0 0% 85%' : '0 0% 40%'));
                    
                    const autoTextColor = isSpectrumBackground
                      ? '0 0% 100%'
                      : (isGradientBackground
                        ? (isDarkBackground ? '0 0% 100%' : '0 0% 9%')
                        : (isDarkBackground ? '0 0% 100%' : '0 0% 9%'));
                    
                    // Apply menu item colors with fallback
                    root.style.setProperty('--item-title-color', theme.colors.itemTitleColor || autoTitleColor, 'important');
                    root.style.setProperty('--item-description-color', theme.colors.itemDescriptionColor || autoDescriptionColor, 'important');
                    root.style.setProperty('--item-supplementary-text-color', theme.colors.itemSupplementaryTextColor || autoTextColor, 'important');
                  } catch (e) {
                    // Ignore errors
                  }
                }
                
                // Apply Material Design CSS variables with important flag
                if (theme.colors) {
                  try {
                    root.style.setProperty('--md-background', theme.colors.background || '', 'important');
                    root.style.setProperty('--md-primary', theme.colors.primary || '', 'important');
                    root.style.setProperty('--md-on-primary', theme.colors.primaryForeground || '', 'important');
                    root.style.setProperty('--md-secondary', theme.colors.accent || '', 'important');
                    root.style.setProperty('--md-on-secondary', theme.colors.accentForeground || '', 'important');
                    root.style.setProperty('--md-surface', theme.colors.card || '', 'important');
                    root.style.setProperty('--md-on-surface', theme.colors.cardForeground || '', 'important');
                    root.style.setProperty('--md-outline', theme.colors.border || '', 'important');
                  } catch (e) {
                    // Ignore errors
                  }
                }
                
                // Apply background settings
                // Remove existing background classes first
                root.classList.remove('aurora-background-active', 'gradient-background-active', 'spectrum-background-active');
                
                if (theme.auroraBackground === true) {
                  root.classList.add('aurora-background-active');
                }
                if (theme.gradientBackground === true) {
                  root.classList.add('gradient-background-active');
                }
                if (theme.spectrumBackground === true) {
                  root.classList.add('spectrum-background-active');
                }
                
                // Remove background from body and html when dynamic backgrounds are active
                // Use requestAnimationFrame to avoid hydration mismatch
                requestAnimationFrame(() => {
                  const body = document.body;
                  const html = document.documentElement;
                  
                  if (theme.auroraBackground === true || theme.gradientBackground === true || theme.spectrumBackground === true || theme.backgroundImageUrl) {
                    if (body) {
                      body.style.setProperty('background', 'transparent', 'important');
                      body.style.setProperty('background-color', 'transparent', 'important');
                    }
                    if (html) {
                      html.style.setProperty('background', 'transparent', 'important');
                      html.style.setProperty('background-color', 'transparent', 'important');
                    }
                  } else {
                    // Restore default background if no dynamic background
                    if (body) {
                      body.style.removeProperty('background');
                      body.style.removeProperty('background-color');
                    }
                    if (html) {
                      html.style.removeProperty('background');
                      html.style.removeProperty('background-color');
                    }
                  }
                });
              } catch (error) {
                // Silently fail - theme will load normally via React
              }
            }
            
            // Simplified waitForBody for Safari - avoid MutationObserver blocking
            function waitForBody(callback) {
              if (document.body) {
                callback();
                return;
              }
              
              // Use simple polling instead of MutationObserver for Safari compatibility
              let attempts = 0;
              const maxAttempts = 50; // 500ms max wait
              const checkInterval = setInterval(function() {
                attempts++;
                if (document.body || attempts >= maxAttempts) {
                  clearInterval(checkInterval);
                  if (document.body) {
                    callback();
                  }
                }
              }, 10);
              
              // Fallback: also try on DOMContentLoaded
              if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', function() {
                  clearInterval(checkInterval);
                  if (document.body) {
                    callback();
                  }
                }, { once: true });
              }
            }
            
            function initTheme() {
              try {
                // Theme loaded from Supabase in server-side
                const serverTheme = ${themeJson};
              
                // Try localStorage first (might be newer), fallback to server theme
                // Use try-catch with timeout for Safari localStorage access
                let theme = serverTheme;
                try {
                  // Safari localStorage access can be slow, use timeout
                  const startTime = Date.now();
                  const savedTheme = localStorage.getItem('retro-theme');
                  const accessTime = Date.now() - startTime;
                  
                  // If localStorage access took too long (>100ms), skip it for Safari
                  if (accessTime < 100 && savedTheme) {
                    const parsedTheme = JSON.parse(savedTheme);
                    // Use localStorage if it exists (user might have made changes)
                    theme = parsedTheme;
                  }
                } catch (e) {
                  // Use server theme if localStorage parse fails or access is slow
                  // Silently continue with serverTheme
                }
                
                // Make theme available to React immediately (critical for hydration)
                if (typeof window !== 'undefined') {
                  (window as any).__INITIAL_THEME__ = theme;
                }
                
                // Apply theme to root immediately if available
                if (document.documentElement) {
                  // IMPORTANT: Always use serverTheme for theme-color (browser top bar)
                  // because serverTheme is the authoritative source from Supabase
                  // localStorage might have old/stale theme data
                  updateThemeColor(serverTheme);
                  
                  // Apply CSS variables to root immediately (body not needed for this)
                  try {
                    const root = document.documentElement;
                    if (theme.colors) {
                      Object.entries(theme.colors).forEach(([key, value]) => {
                        const cssVar = key.replace(/([A-Z])/g, '-$1').toLowerCase();
                        try {
                          root.style.setProperty('--' + cssVar, value, 'important');
                        } catch (e) {}
                      });
                      
                      root.style.setProperty('--md-background', theme.colors.background || '', 'important');
                      root.style.setProperty('--md-primary', theme.colors.primary || '', 'important');
                      root.style.setProperty('--md-surface', theme.colors.card || '', 'important');
                      root.style.setProperty('--md-on-primary', theme.colors.primaryForeground || '', 'important');
                      root.style.setProperty('--md-on-surface', theme.colors.cardForeground || '', 'important');
                    }
                    
                    // Apply background classes
                    root.classList.remove('aurora-background-active', 'gradient-background-active', 'spectrum-background-active');
                    if (theme.auroraBackground === true) root.classList.add('aurora-background-active');
                    if (theme.gradientBackground === true) root.classList.add('gradient-background-active');
                    if (theme.spectrumBackground === true) root.classList.add('spectrum-background-active');
                  } catch (e) {}
                }
                
                // Wait for body to be available before applying full theme
                // Use scheduleInit to avoid blocking Safari
                waitForBody(function() {
                  scheduleInit(function() {
                    applyTheme(theme);
                  });
                });
                
                // Also apply on DOMContentLoaded (non-blocking)
                if (document.readyState === 'loading') {
                  document.addEventListener('DOMContentLoaded', function() {
                    scheduleInit(function() {
                      applyTheme(theme);
                    });
                  }, { once: true });
                }
                
                // Apply again on load event to ensure everything is set (non-blocking)
                window.addEventListener('load', function() {
                  scheduleInit(function() {
                    applyTheme(theme);
                  });
                }, { once: true });
                
                // Sync server theme to localStorage if not exists (non-blocking)
                // Use setTimeout to avoid blocking Safari
                setTimeout(function() {
                  try {
                    if (!localStorage.getItem('retro-theme')) {
                      localStorage.setItem('retro-theme', JSON.stringify(serverTheme));
                    }
                  } catch (e) {
                    // Ignore localStorage errors in Safari
                  }
                }, 0);
              } catch (error) {
                // Silently fail - theme will load normally via React
                console.warn('Theme initialization error (non-critical):', error);
              }
            }
          
          // Initialize theme IMMEDIATELY (critical for React hydration)
          // Don't wait for idle - theme must be available before React hydrates
          if (document.readyState === 'loading') {
            // If still loading, wait for DOMContentLoaded but don't delay too much
            document.addEventListener('DOMContentLoaded', function() {
              initTheme();
            }, { once: true });
            
            // Also try immediately in case DOM is ready
            if (document.documentElement) {
              initTheme();
            }
          } else {
            // Document already loaded, initialize immediately
            initTheme();
          }
        })();
        `,
      }}
    />
  )
}

