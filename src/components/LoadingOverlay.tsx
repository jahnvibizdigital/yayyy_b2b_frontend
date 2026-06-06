import React, { useState, useEffect } from "react";

interface LoadingOverlayProps {
  message?: string;
  showRandomMessages?: boolean;
}

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ 
  message, 
  showRandomMessages = true 
}) => {
  const [currentMessage, setCurrentMessage] = useState("");

  const loadingMessages = [
    "🚀 Launching awesome content...",
    "✨ Sprinkling some magic dust...",
    "🎯 Gathering your data...",
    "⚡ Powering up the experience...",
    "⚙️ Fine-tuning the experience...",
    "🎵 Composing your experience...",
  ];

  useEffect(() => {
    if (showRandomMessages && !message) {
      // Set initial message
      setCurrentMessage(loadingMessages[Math.floor(Math.random() * loadingMessages.length)]);
      
      // Change message every 2 seconds
      const interval = setInterval(() => {
        setCurrentMessage(loadingMessages[Math.floor(Math.random() * loadingMessages.length)]);
      }, 2000);

      return () => clearInterval(interval);
    } else if (message) {
      setCurrentMessage(message);
    }
  }, [message, showRandomMessages]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/90 dark:bg-gray-dark/90 backdrop-blur-sm">
      {/* Spinner Container */}
      <div className="flex flex-col items-center space-y-4">
        {/* Enhanced Spinner */}
        <div className="relative">
          {/* Outer ring */}
          <div className="w-16 h-16 border-4 border-gray-200 dark:border-gray-600 rounded-full animate-pulse"></div>
          {/* Spinning ring */}
          <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-primary border-r-primary rounded-full animate-spin"></div>
          {/* Inner dot */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-primary rounded-full animate-ping"></div>
        </div>

        {/* Loading Text */}
        <div className="text-center max-w-sm">
          <p className="text-lg font-medium text-gray-800 dark:text-white mb-2 animate-fade-in">
            {currentMessage || "Loading..."}
          </p>
          <div className="flex justify-center space-x-1">
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </div>

      {/* Progress bar (optional visual enhancement) */}
      <div className="mt-6 w-64 h-1 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-primary to-stroke animate-pulse bg-primary/50 w-1/3 rounded-full"></div>
      </div>
    </div>
  );
};

export default LoadingOverlay;