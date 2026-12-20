import { useState } from 'react';

export const useConfetti = () => {
  const [showConfetti, setShowConfetti] = useState(false);

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => {
      setShowConfetti(false);
    }, 1800);
  };

  return {
    showConfetti,
    triggerConfetti,
  };
};
