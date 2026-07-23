import { useState, useEffect, useRef } from 'react';

export function useCountdown(targetTimestamp, onExpire) {
  const [timeLeft, setTimeLeft] = useState(0);

  // Keep the latest callback in a ref instead of the effect's dependency
  // array. onExpire is typically a fresh inline function on every parent
  // render, so depending on it directly would tear down and rebuild the
  // interval every second instead of only when the target time changes.
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!targetTimestamp) return;

    const calculateTimeLeft = () => {
      const diff = targetTimestamp - new Date().getTime();
      return diff > 0 ? diff : 0;
    };

    setTimeLeft(calculateTimeLeft());

    const interval = setInterval(() => {
      const remaining = calculateTimeLeft();
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        if (onExpireRef.current) onExpireRef.current();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [targetTimestamp]);

  const formatTime = () => {
    const totalSeconds = Math.floor(timeLeft / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return {
    timeLeft,
    formatted: formatTime(),
    isExpired: timeLeft <= 0
  };
}