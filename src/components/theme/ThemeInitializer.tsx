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
            try {
              // Theme loaded from Supabase in server-side
              const serverTheme = ${themeJson};
              
              // Try localStorage first (might be newer), fallback to server theme
              let theme = serverTheme;
              try {
                const savedTheme = localStorage.getItem('retro-theme');
                if (savedTheme) {
                  const parsedTheme = JSON.parse(savedTheme);
                  // Use localStorage if it exists (user might have made changes)
                  theme = parsedTheme;
                }
              } catch (e) {
                // Use server theme if localStorage parse fails
              }
              
              const root = document.documentElement;
              if (!root || !root.style) return;
              
              // Apply theme colors to CSS variables
              if (theme.colors) {
                Object.entries(theme.colors).forEach(([key, value]) => {
                  const cssVar = key.replace(/([A-Z])/g, '-$1').toLowerCase();
                  try {
                    root.style.setProperty('--' + cssVar, value);
                  } catch (e) {
                    // Ignore errors
                  }
                });
                
                // Apply menu item font colors with fallback to auto colors
                try {
                  const bgParts = (theme.colors.background || '').split(' ');
                  const lightnessRaw = bgParts[2] || '50%';
                  const lightnessValue = parseFloat(String(lightnessRaw).replace('%', ''));
                  const isDarkBackground = lightnessValue < 50;
                  const isSpectrumBackground = theme.spectrumBackground === true;
                  const isGradientBackground = theme.gradientBackground === true;
                  
                  // Auto colors for fallback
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
                  root.style.setProperty('--item-title-color', theme.colors.itemTitleColor || autoTitleColor);
                  root.style.setProperty('--item-description-color', theme.colors.itemDescriptionColor || autoDescriptionColor);
                  root.style.setProperty('--item-supplementary-text-color', theme.colors.itemSupplementaryTextColor || autoTextColor);
                } catch (e) {
                  // Ignore errors
                }
              }
              
              // Apply Material Design CSS variables
              if (theme.colors) {
                try {
                  root.style.setProperty('--md-background', theme.colors.background || '');
                  root.style.setProperty('--md-primary', theme.colors.primary || '');
                  root.style.setProperty('--md-on-primary', theme.colors.primaryForeground || '');
                  root.style.setProperty('--md-secondary', theme.colors.accent || '');
                  root.style.setProperty('--md-on-secondary', theme.colors.accentForeground || '');
                  root.style.setProperty('--md-surface', theme.colors.card || '');
                  root.style.setProperty('--md-on-surface', theme.colors.cardForeground || '');
                  root.style.setProperty('--md-outline', theme.colors.border || '');
                } catch (e) {
                  // Ignore errors
                }
              }
              
              // Apply background settings
              if (theme.auroraBackground) {
                root.classList.add('aurora-background-active');
              }
              if (theme.gradientBackground) {
                root.classList.add('gradient-background-active');
              }
              if (theme.spectrumBackground) {
                root.classList.add('spectrum-background-active');
              }
              
              // Sync server theme to localStorage if not exists
              if (!localStorage.getItem('retro-theme')) {
                localStorage.setItem('retro-theme', JSON.stringify(serverTheme));
              }
            } catch (error) {
              // Silently fail - theme will load normally via React
            }
          })();
        `,
      }}
    />
  )
}

