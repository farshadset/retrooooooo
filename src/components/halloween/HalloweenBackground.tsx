'use client';

import { useEffect, useRef } from 'react';
import styles from './HalloweenBackground.module.css';

export default function HalloweenBackground() {
    const containerRef = useRef<HTMLDivElement>(null);
    const mouseXRef = useRef(0);
    const mouseYRef = useRef(0);
    const currentXRef = useRef(0);
    const currentYRef = useRef(0);
    const touchXRef = useRef(0);
    const touchYRef = useRef(0);
    const animationFrameRef = useRef<number | null>(null);
    // برای device orientation در موبایل
    const deviceXRef = useRef(0);
    const deviceYRef = useRef(0);
    const smoothDeviceXRef = useRef(0);
    const smoothDeviceYRef = useRef(0);

    useEffect(() => {
        const isMobile = window.innerWidth <= 768;
        const starCount = isMobile ? 30 : 60;
        const glowLightCount = isMobile ? 8 : 15;
        const candleCount = isMobile ? 2 : 4; // تعداد کمتر برای ظاهر تمیزتر

        if (!containerRef.current) return;

        const sky = containerRef.current.querySelector(`.${styles.sky}`) as HTMLElement;
        if (!sky) return;

        // Create stars
        for (let i = 0; i < starCount; i++) {
            const star = document.createElement('div');
            star.className = styles.star;
            star.style.left = Math.random() * 100 + '%';
            star.style.top = Math.random() * 80 + '%';
            star.style.animationDelay = Math.random() * 3 + 's';
            star.style.animationDuration = (Math.random() * 2 + 2) + 's';
            sky.appendChild(star);
        }

        // Clouds, ghosts, and bats removed per user request

        // Jack-o'-lanterns removed per user request

        // Floating ghost removed per user request

        // Create candles with SVG graphics - highly random positions and properties
        for (let i = 0; i < candleCount; i++) {
            const candle = document.createElement('div');
            candle.className = `${styles.candle} ${styles.parallaxMedium}`;
            
            // کاملاً رندوم در کل صفحه - بدون محدودیت
            candle.style.left = Math.random() * 98 + '%';
            candle.style.top = Math.random() * 95 + '%'; // از 0% تا 95%
            
            // اندازه‌های کاملاً رندوم و متنوع
            const width = 15 + Math.random() * 25; // 15-40px
            const height = 50 + Math.random() * 50; // 50-100px
            candle.style.width = width + 'px';
            candle.style.height = height + 'px';
            
            // چرخش تصادفی برای تنوع بیشتر
            const rotation = (Math.random() - 0.5) * 15; // -7.5 تا +7.5 درجه
            candle.style.transform = `rotate(${rotation}deg)`;
            
            // انیمیشن با سرعت و تأخیر کاملاً رندوم
            const animationDuration = 2 + Math.random() * 5; // 2-7 ثانیه
            const animationDelay = Math.random() * 4; // 0-4 ثانیه تأخیر
            candle.style.animation = `candleFloat ${animationDuration}s ease-in-out infinite`;
            candle.style.animationDelay = animationDelay + 's';
            
            // شفافیت رندوم
            candle.style.opacity = (0.6 + Math.random() * 0.4).toString(); // 0.6 تا 1.0
            
            // فیلتر و درخشش با شدت رندوم
            const glowIntensity = 0.6 + Math.random() * 0.4; // 0.6 تا 1.0
            candle.style.filter = `drop-shadow(0 0 ${10 + Math.random() * 15}px rgba(255, 170, 68, ${glowIntensity}))`;
            
            const candleSVG = `
                <svg viewBox="0 0 50 100" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: 100%;">
                    <defs>
                        <linearGradient id="candleGradient${i}" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" style="stop-color:#fff;stop-opacity:1" />
                            <stop offset="50%" style="stop-color:#f5f5f5;stop-opacity:1" />
                            <stop offset="100%" style="stop-color:#e0e0e0;stop-opacity:1" />
                        </linearGradient>
                        <radialGradient id="flameGradient${i}" cx="50%" cy="50%">
                            <stop offset="0%" style="stop-color:#ffdd88;stop-opacity:1" />
                            <stop offset="50%" style="stop-color:#ffaa44;stop-opacity:1" />
                            <stop offset="100%" style="stop-color:#ff6600;stop-opacity:1" />
                        </radialGradient>
                        <filter id="glow${i}">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                            <feMerge>
                                <feMergeNode in="coloredBlur"/>
                                <feMergeNode in="SourceGraphic"/>
                            </feMerge>
                        </filter>
                    </defs>
                    <!-- Candle body -->
                    <rect x="10" y="20" width="30" height="65" rx="2" fill="url(#candleGradient${i})" 
                          stroke="#d0d0d0" stroke-width="0.5" />
                    <!-- Candle wick -->
                    <line x1="25" y1="20" x2="25" y2="15" stroke="#8b7355" stroke-width="2" />
                    <!-- Flame outer -->
                    <ellipse cx="25" cy="10" rx="6" ry="10" fill="url(#flameGradient${i})" 
                             filter="url(#glow${i})" opacity="0.9">
                        <animate attributeName="ry" values="10;12;10" dur="0.3s" repeatCount="indefinite" />
                        <animate attributeName="rx" values="6;7;6" dur="0.25s" repeatCount="indefinite" />
                    </ellipse>
                    <!-- Flame inner (bright core) -->
                    <ellipse cx="25" cy="8" rx="3" ry="6" fill="#fff" opacity="0.8">
                        <animate attributeName="ry" values="6;7;6" dur="0.2s" repeatCount="indefinite" />
                    </ellipse>
                </svg>
            `;
            candle.innerHTML = candleSVG;
            sky.appendChild(candle);
        }

        // Lanterns removed per user request

        // Create glowing lights
        for (let i = 0; i < glowLightCount; i++) {
            const light = document.createElement('div');
            light.className = styles.glowLight;
            light.style.left = Math.random() * 100 + '%';
            light.style.top = (30 + Math.random() * 60) + '%';
            light.style.animationDelay = Math.random() * 2 + 's';
            sky.appendChild(light);
        }

        // Shooting stars with improved graphics
        const createShootingStar = () => {
            const star = document.createElement('div');
            star.className = styles.shootingStar;
            const startX = Math.random() * 40 + '%';
            const startY = Math.random() * 25 + '%';
            star.style.left = startX;
            star.style.top = startY;
            star.style.width = '3px';
            star.style.height = '100px';
            star.style.animation = 'shoot 2.5s ease-out forwards';
            star.style.filter = 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.9))';
            
            // Create SVG shooting star
            const starSVG = `
                <svg viewBox="0 0 10 200" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: 100%;">
                    <defs>
                        <linearGradient id="starGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" style="stop-color:#fff;stop-opacity:1" />
                            <stop offset="20%" style="stop-color:#ffdd88;stop-opacity:0.9" />
                            <stop offset="60%" style="stop-color:#ffaa44;stop-opacity:0.6" />
                            <stop offset="100%" style="stop-color:#ff6600;stop-opacity:0" />
                        </linearGradient>
                        <filter id="starGlow">
                            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                            <feMerge>
                                <feMergeNode in="coloredBlur"/>
                                <feMergeNode in="SourceGraphic"/>
                            </feMerge>
                        </filter>
                    </defs>
                    <!-- Shooting star trail -->
                    <line x1="5" y1="0" x2="5" y2="200" stroke="url(#starGradient)" 
                          stroke-width="4" stroke-linecap="round" filter="url(#starGlow)" />
                    <!-- Bright head -->
                    <circle cx="5" cy="10" r="4" fill="#fff" filter="url(#starGlow)" />
                    <circle cx="5" cy="10" r="2" fill="#ffdd88" />
                </svg>
            `;
            star.innerHTML = starSVG;
            sky.appendChild(star);

            setTimeout(() => {
                if (star.parentNode) {
                    star.remove();
                }
            }, 2500);
        };

        // Create first shooting star immediately
        createShootingStar();
        
        // Then create them at intervals
        const shootingStarInterval = setInterval(
            createShootingStar,
            4000 + Math.random() * 3000 // Every 4-7 seconds
        );

        // Parallax effect برای دسکتاپ (mouse)
        const updateParallax = () => {
            if (!containerRef.current) return;

            const elements = {
                slow: containerRef.current.querySelectorAll(`.${styles.parallaxSlow}`),
                medium: containerRef.current.querySelectorAll(`.${styles.parallaxMedium}`),
                fast: containerRef.current.querySelectorAll(`.${styles.parallaxFast}`)
            };

            const speedSlow = 0.02;
            const speedMedium = 0.05;
            const speedFast = 0.08;

            currentXRef.current += (mouseXRef.current - currentXRef.current) * speedSlow;
            currentYRef.current += (mouseYRef.current - currentYRef.current) * speedSlow;

            elements.slow.forEach((el) => {
                const htmlEl = el as HTMLElement;
                const offsetX = (currentXRef.current - window.innerWidth / 2) * speedSlow;
                const offsetY = (currentYRef.current - window.innerHeight / 2) * speedSlow;
                htmlEl.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
            });

            elements.medium.forEach((el) => {
                const htmlEl = el as HTMLElement;
                const offsetX = (currentXRef.current - window.innerWidth / 2) * speedMedium;
                const offsetY = (currentYRef.current - window.innerHeight / 2) * speedMedium;
                htmlEl.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
            });

            elements.fast.forEach((el) => {
                const htmlEl = el as HTMLElement;
                const offsetX = (currentXRef.current - window.innerWidth / 2) * speedFast;
                const offsetY = (currentYRef.current - window.innerHeight / 2) * speedFast;
                htmlEl.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
            });

            animationFrameRef.current = requestAnimationFrame(updateParallax);
        };

        // Parallax effect برای موبایل (device orientation)
        const updateDeviceParallax = () => {
            if (!containerRef.current) return;

            const elements = {
                slow: containerRef.current.querySelectorAll(`.${styles.parallaxSlow}`),
                medium: containerRef.current.querySelectorAll(`.${styles.parallaxMedium}`),
                fast: containerRef.current.querySelectorAll(`.${styles.parallaxFast}`)
            };

            // نرم‌سازی بیشتر برای حرکت روان‌تر (smoothing factor کمتر = نرم‌تر)
            const smoothingFactor = 0.03; // کاهش از 0.1 به 0.03 برای نرم‌تر شدن
            smoothDeviceXRef.current += (deviceXRef.current - smoothDeviceXRef.current) * smoothingFactor;
            smoothDeviceYRef.current += (deviceYRef.current - smoothDeviceYRef.current) * smoothingFactor;

            // استفاده از device orientation
            // beta: خم شدن جلو/عقب (نوسان عمودی) → حرکت عمودی المان‌ها
            // gamma: خم شدن چپ/راست (نوسان افقی) → حرکت افقی المان‌ها
            const speedSlow = 0.12;
            const speedMedium = 0.2;
            const speedFast = 0.28;

            // محدود کردن مقدار برای نرم‌تر شدن حرکت
            const maxTilt = 45; // حداکثر 45 درجه
            // Normalize به محدوده -1 تا +1
            const normalizedX = Math.max(-maxTilt, Math.min(maxTilt, smoothDeviceXRef.current)) / maxTilt;
            const normalizedY = Math.max(-maxTilt, Math.min(maxTilt, smoothDeviceYRef.current)) / maxTilt;
            
            // Debug log (فقط در development)
            if (process.env.NODE_ENV === 'development' && Math.random() < 0.01) {
                console.log('Device Orientation:', {
                    gamma: smoothDeviceXRef.current,
                    beta: smoothDeviceYRef.current,
                    normalizedX,
                    normalizedY
                });
            }

            // تبدیل به پیکسل - افزایش مقدار برای واضح‌تر شدن حرکت
            const maxOffsetX = 120; // افزایش برای حرکت افقی
            const maxOffsetY = 120; // افزایش برای حرکت عمودی (باید واضح‌تر باشد)

            elements.slow.forEach((el) => {
                const htmlEl = el as HTMLElement;
                const offsetX = normalizedX * maxOffsetX * speedSlow;
                const offsetY = normalizedY * maxOffsetY * speedSlow;
                // اطمینان از اعمال شدن هر دو محور
                htmlEl.style.transform = `translate(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px)`;
            });

            elements.medium.forEach((el) => {
                const htmlEl = el as HTMLElement;
                const offsetX = normalizedX * maxOffsetX * speedMedium;
                const offsetY = normalizedY * maxOffsetY * speedMedium;
                htmlEl.style.transform = `translate(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px)`;
            });

            elements.fast.forEach((el) => {
                const htmlEl = el as HTMLElement;
                const offsetX = normalizedX * maxOffsetX * speedFast;
                const offsetY = normalizedY * maxOffsetY * speedFast;
                htmlEl.style.transform = `translate(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px)`;
            });

            animationFrameRef.current = requestAnimationFrame(updateDeviceParallax);
        };

        const handleMouseMove = (e: MouseEvent) => {
            mouseXRef.current = e.clientX;
            mouseYRef.current = e.clientY;
        };

        // Handler برای device orientation (موبایل) - با throttling برای نرم‌تر شدن
        let lastOrientationUpdate = 0;
        const orientationThrottle = 16; // ~60 FPS (یکبار در هر 16ms)
        
        const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
            // gamma: خم شدن چپ/راست (-90 تا +90) → حرکت افقی
            // beta: خم شدن جلو/عقب (-180 تا +180) → حرکت عمودی
            // alpha: چرخش دور محور (0 تا 360) - استفاده نمی‌کنیم
            
            const now = Date.now();
            if (now - lastOrientationUpdate < orientationThrottle) {
                return; // Skip if too frequent
            }
            lastOrientationUpdate = now;
            
            if (e.gamma !== null && e.beta !== null) {
                // نرم‌سازی اولیه (کمتر از قبل برای نرم‌تر شدن)
                const smoothing = 0.15;
                
                // Normalize gamma (-90 to +90) → deviceX
                // محدود کردن gamma به محدوده منطقی
                const normalizedGamma = Math.max(-90, Math.min(90, e.gamma));
                deviceXRef.current += (normalizedGamma - deviceXRef.current) * smoothing;
                
                // Normalize beta (-180 to +180) → deviceY
                // beta: -180 (upside down) تا +180 (upside down)
                // برای استفاده معمول: 0 = افقی، -90 = عمودی رو به بالا، +90 = عمودی رو به پایین
                // محدود کردن beta به محدوده منطقی و تبدیل به محدوده مشابه gamma
                let normalizedBeta = e.beta;
                // اگر beta بین -90 تا 90 است، استفاده مستقیم
                if (normalizedBeta > 90) {
                    normalizedBeta = 180 - normalizedBeta; // تبدیل 90-180 به 90-0
                } else if (normalizedBeta < -90) {
                    normalizedBeta = -180 - normalizedBeta; // تبدیل -90 تا -180 به -90 تا 0
                }
                // اکنون normalizedBeta بین -90 تا +90 است
                normalizedBeta = Math.max(-90, Math.min(90, normalizedBeta));
                deviceYRef.current += (normalizedBeta - deviceYRef.current) * smoothing;
            }
        };

        let lastScrollY = window.scrollY;
        const handleScroll = () => {
            const scrollY = window.scrollY;
            const scrollDiff = scrollY - lastScrollY;
            const speed = 0.1;

            containerRef.current
                ?.querySelectorAll(`.${styles.parallaxSlow}, .${styles.parallaxMedium}`)
                .forEach((el) => {
                    const htmlEl = el as HTMLElement;
                    const currentTransform = htmlEl.style.transform || 'translate(0px, 0px)';
                    const matches = currentTransform.match(/translate\(([^,]+),\s*([^)]+)\)/);
                    if (matches) {
                        const x = parseFloat(matches[1]) || 0;
                        const y = parseFloat(matches[2]) || 0;
                        htmlEl.style.transform = `translate(${x}px, ${y + scrollDiff * speed}px)`;
                    }
                });

            lastScrollY = scrollY;
        };

        // Set up event listeners
        if (!isMobile) {
            // دسکتاپ: استفاده از mouse parallax
            window.addEventListener('mousemove', handleMouseMove);
            updateParallax();
        } else {
            // موبایل: استفاده از device orientation (gyroscope)
            // درخواست مجوز برای دسترسی به orientation (اگر نیاز باشد)
            if (typeof DeviceOrientationEvent !== 'undefined' && 
                typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
                // iOS 13+ نیاز به مجوز دارد
                (DeviceOrientationEvent as any).requestPermission()
                    .then((response: string) => {
                        if (response === 'granted') {
                            window.addEventListener('deviceorientation', handleDeviceOrientation);
                            updateDeviceParallax();
                        }
                    })
                    .catch(() => {
                        // اگر مجوز داده نشد، از orientation بدون مجوز استفاده می‌کنیم
                        window.addEventListener('deviceorientation', handleDeviceOrientation);
                        updateDeviceParallax();
                    });
            } else {
                // دستگاه‌هایی که نیاز به مجوز ندارند (Android و iOS قدیمی‌تر)
                window.addEventListener('deviceorientation', handleDeviceOrientation);
                updateDeviceParallax();
            }
        }

        window.addEventListener('scroll', handleScroll, { passive: true });

        // Cleanup
        return () => {
            clearInterval(shootingStarInterval);
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('deviceorientation', handleDeviceOrientation);
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    return (
        <div ref={containerRef} className={styles.halloweenBg}>
            <div className={styles.sky}></div>
            <div className={`${styles.moon} ${styles.parallaxSlow}`}></div>
            <div className={styles.fog}>
                <div className={styles.fogLayer}></div>
                <div className={styles.fogLayer}></div>
            </div>
        </div>
    );
}

