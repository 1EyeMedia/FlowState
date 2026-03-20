import React, { useEffect, useState } from 'react';

export const Starscape = () => {
  const [stars, setStars] = useState<{ id: number; x: number; y: number; size: number }[]>([]);

  useEffect(() => {
    const newStars = Array.from({ length: 150 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 1,
    }));
    setStars(newStars);
  }, []);

  return (
    <div className="starscape pointer-events-none">
      <div className="absolute inset-0 glow-radial" style={{ '--x': '20%', '--y': '30%' } as any} />
      <div className="absolute inset-0 glow-radial" style={{ '--x': '80%', '--y': '70%' } as any} />
      {stars.map((star) => (
        <div
          key={star.id}
          className="star-dot"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            opacity: Math.random() * 0.5 + 0.2,
          }}
        />
      ))}
    </div>
  );
};
