import { CircleDashed } from "lucide-react";

/**
 * Standard Loading Spinner for the HR System.
 * @param {string} message - Optional message to display below the spinner.
 * @param {boolean} fullPage - If true, occupies the full viewport center.
 */
const LoadingSpinner = ({ message = "Loading data...", fullPage = false }) => {
  const containerClass = fullPage 
    ? "fixed inset-0 flex flex-col items-center justify-center bg-background/50 backdrop-blur-sm z-[100]" 
    : "flex flex-col items-center justify-center py-20 gap-4 w-full";

  return (
    <div className={containerClass}>
      <div className="relative">
        {/* Outer Pulsing Ring */}
        <div className="h-16 w-16 rounded-full border-4 border-primary/20 animate-pulse" />
        
        {/* Inner Spinning Icon */}
        <CircleDashed className="absolute top-0 left-0 h-16 w-16 text-primary animate-spin-slow stroke-[1.5]" />
        
        {/* Middle Pulse Dot */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-2 w-2 bg-primary rounded-full animate-ping" />
      </div>
      
      {message && (
        <p className="text-muted-foreground font-bold text-sm uppercase tracking-[0.2em] animate-pulse">
            {message}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;
