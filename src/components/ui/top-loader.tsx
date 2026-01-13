import { useEffect, useState } from "react";
import { useIsFetching } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const TopLoader = () => {
  const isFetching = useIsFetching();
  const location = useLocation();
  const [isNavigating, setIsNavigating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  // Show loader during route changes
  useEffect(() => {
    setIsNavigating(true);
    setProgress(30);
    setVisible(true);

    const timer = setTimeout(() => {
      setProgress(100);
      setTimeout(() => {
        setIsNavigating(false);
        setVisible(false);
        setProgress(0);
      }, 200);
    }, 300);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  // Show loader during data fetching
  useEffect(() => {
    if (isFetching > 0) {
      setVisible(true);
      setProgress(60);
    } else if (!isNavigating) {
      setProgress(100);
      const timer = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isFetching, isNavigating]);

  if (!visible && progress === 0) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] h-1 bg-transparent">
      <div
        className={cn(
          "h-full bg-gradient-to-r from-primary via-primary/80 to-primary transition-all duration-300 ease-out",
          "shadow-[0_0_10px_hsl(var(--primary)),0_0_5px_hsl(var(--primary))]"
        )}
        style={{
          width: `${progress}%`,
          opacity: visible ? 1 : 0,
        }}
      />
    </div>
  );
};

export default TopLoader;
