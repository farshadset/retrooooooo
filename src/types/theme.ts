export interface ThemeColors {
  background: string
  foreground: string
  primary: string
  primaryForeground: string
  accent: string
  accentForeground: string
  border: string
  card: string
  cardForeground: string
  gold: string
  secondary: string
  muted: string
  mutedForeground: string
  itemTitleColor?: string // رنگ نام آیتم منو
  itemDescriptionColor?: string // رنگ توضیحات آیتم منو
  itemSupplementaryTextColor?: string // رنگ توضیحات اضافی آیتم منو
}

export interface ThemeTypography {
  fontFamily: string
  headlineFontFamily: string
  headerTitleFontFamily: string
  headerSubtitleFontFamily: string
  navbarFontFamily: string
  itemTitleFontFamily: string
  descriptionFontFamily: string
  descriptionBold?: boolean
  fontSize: {
    sm: string
    base: string
    lg: string
    xl: string
    '2xl': string
    '3xl': string
    '4xl': string
    '5xl': string
  }
  fontWeight: {
    normal: string
    medium: string
    semibold: string
    bold: string
  }
  lineHeight: {
    tight: string
    normal: string
    relaxed: string
  }
}

export interface ThemeHeader {
  type: 'text' | 'logo' | 'textAndLogo'
  title: string
  logoUrl?: string
  showBackground: boolean
  backgroundHeight: 'normal' | 'large'
  titleColor?: string // رنگ متن سربرگ (HSL format)
  customFontUrl?: string // URL فونت سفارشی برای سربرگ
  customFontName?: string // نام فونت سفارشی
  fontSize?: string // اندازه فونت سربرگ (مثلاً '2rem', '24px')
}

export interface ThemeLayout {
  borderRadius: {
    sm: string
    md: string
    lg: string
    xl: string
  }
  shadow: {
    sm: string
    md: string
    lg: string
    xl: string
    '2xl': string
  }
  opacity: {
    card: string
    backdrop: string
    hover: string
  }
  spacing: {
    card: string
    section: string
  }
}

export interface ThemeEffects {
  hoverScale: string
  hoverTranslateY: string
  transitionDuration: string
  backdropBlur: string
}

export interface SpectrumConfig {
  colors?: string[]
  rotation?: number
  autoRotate?: number
  speed?: number
  scale?: number
  frequency?: number
  warpStrength?: number
  mouseInfluence?: number
  parallax?: number
  noise?: number
}

export interface GradientConfig {
  gradientBackgroundStart?: string // رنگ شروع گرادیان پس‌زمینه
  gradientBackgroundEnd?: string // رنگ پایان گرادیان پس‌زمینه
  firstColor?: string // رنگ اول (RGB بدون rgb)
  secondColor?: string // رنگ دوم
  thirdColor?: string // رنگ سوم
  fourthColor?: string // رنگ چهارم
  fifthColor?: string // رنگ پنجم
  pointerColor?: string // رنگ اشاره‌گر ماوس
  size?: string // اندازه دایره‌های گرادیان
  blendingValue?: string // حالت ترکیب (blend mode)
  interactive?: boolean // تعاملی بودن با ماوس
  speed?: number // سرعت انیمیشن دایره‌ها (0.5 تا 2.0)
  maxDistance?: number // حداکثر فاصله دایره‌ها از هم (200 تا 800)
  numberOfCircles?: number // تعداد دایره‌ها (1 تا 5)
}

export interface ThemeConfig {
  colors: ThemeColors
  typography: ThemeTypography
  header: ThemeHeader
  layout: ThemeLayout
  effects: ThemeEffects
  backgroundImageUrl?: string // URL تصویر بک‌گراند (فقط برای تم پیش‌فرض)
  auroraBackground?: boolean // فعال/غیرفعال کردن بک‌گراند Aurora (درخشان)
  gradientBackground?: boolean // فعال/غیرفعال کردن بک‌گراند گرادیان پویا
  gradientConfig?: GradientConfig // تنظیمات بک‌گراند گرادیان پویا
  spectrumBackground?: boolean // فعال/غیرفعال کردن بک‌گراند Spectrum (طیفی)
  spectrumConfig?: SpectrumConfig // تنظیمات بک‌گراند Spectrum
}

export interface ThemePreset {
  id: string
  name: string
  config: ThemeConfig
}

// Default theme configuration
export const defaultTheme: ThemeConfig = {
  colors: {
    background: '45 56% 88%', // Warm Beige-Gold
    foreground: '0 0% 9%', // Matte Black
    primary: '0 68% 42%', // Rich Red
    primaryForeground: '0 0% 98%', // Off-White
    accent: '45 100% 51%', // Vibrant Gold
    accentForeground: '0 0% 9%', // Matte Black
    border: '0 0% 89%', // Subtle Silver
    card: '0 0% 100%', // Pure White
    cardForeground: '0 0% 9%', // Matte Black
    gold: '45 100% 51%', // Vibrant Gold
    secondary: '45 30% 90%', // Lighter Beige
    muted: '0 0% 60%', // Muted Gray
    mutedForeground: '0 0% 40%', // Darker Muted Gray
    itemTitleColor: '0 0% 9%', // رنگ پیش‌فرض نام آیتم (مشکی)
    itemDescriptionColor: '0 0% 40%', // رنگ پیش‌فرض توضیحات (خاکستری تیره)
    itemSupplementaryTextColor: '0 0% 20%', // رنگ پیش‌فرض توضیحات اضافی (خاکستری)
  },
  typography: {
    fontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif',
    headlineFontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif',
    headerTitleFontFamily: 'Montserrat, Arial, sans-serif',
    headerSubtitleFontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif',
    navbarFontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif',
    itemTitleFontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif',
    descriptionFontFamily: 'Vazirmatn, Tahoma, Arial, sans-serif',
    fontSize: {
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem',
      '4xl': '2.25rem',
      '5xl': '3rem',
    },
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
    lineHeight: {
      tight: '1.25',
      normal: '1.5',
      relaxed: '1.75',
    },
  },
  header: {
    type: 'text',
    title: 'RETRO',
    logoUrl: '/api/placeholder/200/80/cccccc/666666?text=RETRO',
    showBackground: true,
    backgroundHeight: 'normal',
    titleColor: '0 0% 9%', // رنگ پیش‌فرض متن سربرگ (مشکی)
    fontSize: undefined, // اندازه پیش‌فرض فونت (از CSS استفاده می‌شود)
  },
  layout: {
    borderRadius: {
      sm: '0.25rem',
      md: '0.375rem',
      lg: '0.5rem',
      xl: '0.75rem',
    },
    shadow: {
      sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
      md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
      lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
      xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
      '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
    },
    opacity: {
      card: '0.95',
      backdrop: '0.8',
      hover: '0.9',
    },
    spacing: {
      card: '2rem',
      section: '3rem',
    },
  },
  effects: {
    hoverScale: '1.02',
    hoverTranslateY: '-0.5rem',
    transitionDuration: '300ms',
    backdropBlur: '12px',
  },
  auroraBackground: false, // بک‌گراند Aurora (درخشان) به صورت پیش‌فرض غیرفعال است
  gradientBackground: false, // بک‌گراند گرادیان پویا به صورت پیش‌فرض غیرفعال است
  spectrumBackground: false, // بک‌گراند Spectrum (طیفی) به صورت پیش‌فرض غیرفعال است
}

// Theme presets
export const themePresets: ThemePreset[] = [
  {
    id: 'default',
    name: 'پیش‌فرض (گرم و دلپذیر)',
    config: defaultTheme,
  },
  {
    id: 'radiant',
    name: '✨ درخشان (Aurora)',
    config: {
      ...defaultTheme,
      colors: {
        ...defaultTheme.colors,
        background: '240 20% 8%', // Dark background like the image (almost black with blue-gray tint)
        foreground: '0 0% 98%', // White text
        primary: '240 90% 50%', // Bright blue (same as radiant-light)
        primaryForeground: '0 0% 98%',
        accent: '270 80% 60%', // Purple-violet accent (same as radiant-light)
        accentForeground: '0 0% 98%',
        card: '240 15% 12%', // Dark card (slightly lighter than background)
        cardForeground: '0 0% 98%', // White text on cards
        border: '240 25% 20%', // Dark border with blue tint
        muted: '240 15% 55%', // Muted with blue tint
        mutedForeground: '240 10% 75%', // Lighter muted foreground
      },
      auroraBackground: true, // فعال کردن بک‌گراند Aurora
    },
  },
  {
    id: 'dynamic',
    name: '🌈 پویا (گرادیان متحرک)',
    config: {
      ...defaultTheme,
      colors: {
        ...defaultTheme.colors,
        background: '31 70% 64%', // #E3A563 - Light orange-beige background
        foreground: '0 0% 98%', // White text
        primary: '15 92% 41%', // #C93808 - Dark red-orange
        primaryForeground: '0 0% 98%',
        accent: '15 92% 41%', // Match primary for consistency
        accentForeground: '0 0% 98%',
        card: '31 60% 70%', // Lighter card for contrast
        cardForeground: '0 0% 20%', // Dark text on cards
        border: '31 50% 60%', // Medium border
        muted: '31 40% 65%',
        mutedForeground: '31 30% 30%', // Darker muted foreground for light background
      },
      gradientBackground: true, // فعال کردن بک‌گراند گرادیان پویا
      gradientConfig: {
        gradientBackgroundStart: "rgb(220, 194, 132)", // #DCC284
        gradientBackgroundEnd: "rgb(226, 163, 111)", // #E2A36F
        firstColor: "60, 175, 163", // #3CAFA3
        secondColor: "237, 86, 59", // #ED563B
        thirdColor: "102, 219, 255", // #66DBFF
        size: "80%",
        blendingValue: "soft-light",
        speed: 1.0,
        maxDistance: 400,
        numberOfCircles: 3,
      },
    },
  },
  {
    id: 'spectrum',
    name: '🌈 طیفی (Spectrum)',
    config: {
      ...defaultTheme,
      colors: {
        ...defaultTheme.colors,
        background: '270 40% 8%', // Dark purple background for spectrum theme
        foreground: '0 0% 98%', // White text
        primary: '270 80% 60%', // Purple
        primaryForeground: '0 0% 98%',
        accent: '350 70% 55%', // Pink-red accent
        accentForeground: '0 0% 98%',
        card: '270 35% 12%', // Dark card for contrast
        cardForeground: '0 0% 98%', // White text on cards
        border: '270 30% 20%', // Darker border
        muted: '270 20% 55%',
        mutedForeground: '270 15% 75%', // Lighter muted foreground for dark background
      },
      spectrumBackground: true, // فعال کردن بک‌گراند Spectrum
      spectrumConfig: {
        colors: ['#ff6b9d', '#c084fc', '#60a5fa', '#34d399'],
        rotation: 0,
        autoRotate: 0,
        speed: 0.15,
        scale: 1.2,
        frequency: 0.8,
        warpStrength: 0.6,
        mouseInfluence: 0.8,
        parallax: 0.4,
        noise: 0.05,
      },
    },
  },
]
