import type { Metadata } from 'next'
import { Vazirmatn, Montserrat } from 'next/font/google'
import './globals.css'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { MenuDataProvider } from '@/contexts/MenuDataContext'
import { SelectedCardProvider } from '@/contexts/SelectedCardContext'
import { IOSNavbarScript } from '@/components/layout/IOSNavbarScript'
import { IOSDebugConsole } from '@/components/debug/IOSDebugConsole'
import { ConditionalAuroraBackground } from '@/components/radiant/ConditionalAuroraBackground'
import { ConditionalGradientBackground } from '@/components/dynamic/ConditionalGradientBackground'
import { ConditionalSpectrumBackground } from '@/components/spectrum/ConditionalSpectrumBackground'
import { ConditionalBackgroundImage } from '@/components/default/ConditionalBackgroundImage'
import { ThemeInitializer } from '@/components/theme/ThemeInitializer'
import { getServerTheme } from '@/lib/get-server-theme'
import { defaultTheme } from '@/types/theme'
import { hslToHex } from '@/lib/utils'


const vazirmatn = Vazirmatn({ 
  subsets: ['arabic'],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-vazirmatn',
  display: 'swap',
})

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-montserrat',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://retrocafebakery.ir'),
  title: 'RETRO - کافه و شیرینی‌فروشی رترو',
  description: 'منوی دیجیتال کافه RETRO - تجربه‌ای از ترکیب سنت و نوآوری. قهوه، کیک، دسر و نوشیدنی‌های خوشمزه',
  keywords: 'کافه رترو, قهوه, کیک, دسر, نوشیدنی, شیرینی, منوی دیجیتال',
  authors: [{ name: 'RETRO Cafe & Bakery' }],
  creator: 'RETRO Cafe & Bakery',
  publisher: 'RETRO Cafe & Bakery',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    url: 'https://retrocafebakery.ir',
    title: 'RETRO - کافه و شیرینی‌فروشی رترو',
    description: 'منوی دیجیتال کافه RETRO - تجربه‌ای از ترکیب سنت و نوآوری',
    siteName: 'RETRO Cafe & Bakery',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RETRO - کافه و شیرینی‌فروشی رترو',
    description: 'منوی دیجیتال کافه RETRO - تجربه‌ای از ترکیب سنت و نوآوری',
  },
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  manifest: '/manifest.json',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Load theme from Supabase in server-side to prevent flash
  let serverTheme
  try {
    serverTheme = await getServerTheme()
  } catch (error) {
    // Fallback to default theme if server theme fails to load
    serverTheme = defaultTheme
  }
  
  // Inject critical CSS variables server-side to avoid first-paint mismatch
  const serverCssVars: Record<string, string> = {
    '--md-background': serverTheme.colors.background || '',
    '--md-primary': serverTheme.colors.primary || '',
    '--md-on-primary': serverTheme.colors.primaryForeground || '',
    '--md-surface': serverTheme.colors.card || '',
    '--md-on-surface': serverTheme.colors.cardForeground || '',
    // Common theme variables used by UI library (e.g. shadcn)
    '--primary': serverTheme.colors.primary || '',
    '--primary-foreground': serverTheme.colors.primaryForeground || '',
    '--background': serverTheme.colors.background || '',
    '--foreground': serverTheme.colors.foreground || '',
    '--card': serverTheme.colors.card || '',
    '--card-foreground': serverTheme.colors.cardForeground || '',
    '--accent': serverTheme.colors.accent || '',
    '--accent-foreground': serverTheme.colors.accentForeground || '',
    '--muted-foreground': serverTheme.colors.mutedForeground || '',
    '--border': serverTheme.colors.border || '',
  }
  
  // Mark dynamic backgrounds on HTML for CSS to react immediately (no JS needed)
  const htmlDynamicClasses = [
    serverTheme.auroraBackground ? 'aurora-background-active' : '',
    serverTheme.gradientBackground ? 'gradient-background-active' : '',
    serverTheme.spectrumBackground ? 'spectrum-background-active' : '',
  ].filter(Boolean).join(' ')
  
  // Determine header background color for theme-color meta tag
  // This should match the header background color logic in page.tsx
  const headerBackgroundColor = serverTheme.header.showBackground
    ? serverTheme.colors.primary
    : serverTheme.colors.card
  
  // Convert HSL to HEX for theme-color meta tag
  const themeColorHex = hslToHex(headerBackgroundColor || serverTheme.colors.primary || '0 68% 42%')
  
  return (
    <html 
      lang="fa" 
      dir="rtl" 
      suppressHydrationWarning
      className={htmlDynamicClasses}
      style={{ ...(serverCssVars as any) }}
    >
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no, shrink-to-fit=no, maximum-scale=1" />
        <meta name="theme-color" content={themeColorHex} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="apple-touch-fullscreen" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <ThemeInitializer serverTheme={serverTheme} />
      </head>
      <body className={`${vazirmatn.variable} ${montserrat.variable} font-body antialiased`} style={{ background: 'transparent' }}>
        <IOSNavbarScript />
        <IOSDebugConsole />
        <ThemeProvider>
          <MenuDataProvider>
            <SelectedCardProvider>
              <ConditionalBackgroundImage />
              <ConditionalAuroraBackground />
              <ConditionalGradientBackground />
              <ConditionalSpectrumBackground />
              {children}
              <Analytics />
            </SelectedCardProvider>
          </MenuDataProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
