'use client'

// Use CSS animations instead of framer-motion for better iOS Safari compatibility
export default function PulsatingLoader() {
  return (
    <div className="flex items-center justify-center">
      <div className="flex space-x-2 rtl:space-x-reverse">
        <div
          className="h-3 w-3 rounded-full pulsating-dot"
          style={{ 
            backgroundColor: 'hsl(var(--md-primary))',
            animationDelay: '0s'
          }}
        />
        <div
          className="h-3 w-3 rounded-full pulsating-dot"
          style={{ 
            backgroundColor: 'hsl(var(--md-primary))',
            animationDelay: '0.3s'
          }}
        />
        <div
          className="h-3 w-3 rounded-full pulsating-dot"
          style={{ 
            backgroundColor: 'hsl(var(--md-primary))',
            animationDelay: '0.6s'
          }}
        />
      </div>
      <style jsx>{`
        @keyframes pulsate {
          0%, 100% {
            transform: scale(1);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.5);
            opacity: 1;
          }
        }
        .pulsating-dot {
          animation: pulsate 1s ease-in-out infinite;
        }
      `}</style>
    </div>
  )
}

