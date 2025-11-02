# Halloween Background Component

A fully dynamic, interactive Halloween-themed website background with parallax effects, animations, and responsive design.

## Features

✅ **Background Sky**: Deep purple to black gradient  
✅ **Moon and Clouds**: Glowing full moon with moving semi-transparent clouds  
✅ **Fog/Mist**: Wispy fog at the bottom drifting horizontally  
✅ **Stars**: Twinkling stars scattered across the sky  
✅ **Shooting Stars**: Occasional shooting stars streaking diagonally  
✅ **Animated Elements**: Floating ghosts, bats, jack-o'-lanterns, candles, and lanterns  
✅ **Glowing Lights**: Orange lights blinking like candles  
✅ **Interactivity**: Mouse movement (desktop) and touch (mobile) parallax effects  
✅ **Performance Optimized**: Reduced element count on mobile devices  
✅ **Responsive**: Adapts to different screen sizes  

## Usage

### Standalone HTML Version

Simply open `halloween-background.html` in your browser or include it in your project.

### Next.js / React Version

1. Import the component:
```tsx
import HalloweenBackground from '@/components/halloween/HalloweenBackground';

export default function Page() {
    return (
        <>
            <HalloweenBackground />
            {/* Your content here */}
        </>
    );
}
```

2. The background is fixed and positioned behind content (z-index: -1)

## Customization

### Adjusting Element Counts

Edit the counts in the component:
- `starCount`: Number of stars (default: 60 desktop, 30 mobile)
- `ghostCount`: Number of ghosts (default: 4 desktop, 2 mobile)
- `batCount`: Number of bats (default: 4 desktop, 2 mobile)
- `candleCount`: Number of candles (default: 4 desktop, 2 mobile)
- `lanternCount`: Number of lanterns (default: 2 desktop, 1 mobile)
- `glowLightCount`: Number of glowing lights (default: 15 desktop, 8 mobile)

### Adjusting Animation Speeds

Edit the animation durations in the CSS:
- Cloud movement: `cloudFloat` animation
- Ghost floating: `ghostFloat` animation
- Bat flying: `batFly` animation
- Shooting stars: `shoot` animation

### Adjusting Parallax Sensitivity

Edit the speed values in the component:
- `speedSlow`: 0.02 (slow elements like moon)
- `speedMedium`: 0.05 (medium speed elements)
- `speedFast`: 0.08 (fast elements like bats)

## Performance Notes

- Element counts automatically reduce on mobile devices
- Uses CSS animations with GPU acceleration
- RequestAnimationFrame for smooth parallax effects
- Passive event listeners for better scroll performance

## Browser Support

- Modern browsers with CSS animations support
- Mobile browsers (iOS Safari, Chrome Mobile)
- Desktop browsers (Chrome, Firefox, Safari, Edge)

## Notes

- Background is fixed position (doesn't scroll with content)
- Z-index is set to -1 to stay behind content
- All animations are smooth and continuous
- Touch interactions work on mobile devices

