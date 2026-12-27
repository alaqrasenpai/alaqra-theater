import { useState } from 'react';

export default function Poster({ item, className = '', eager = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  if (!item.poster || failedSrc === item.poster) {
    return (
      <div className={`flex items-end bg-raised p-3 ${className}`}>
        <span className="line-clamp-4 font-display text-sm font-semibold text-mute" dir="auto">{item.title}</span>
      </div>
    );
  }
  return (
    <img src={item.poster} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={() => setFailedSrc(item.poster)} className={`bg-raised object-cover ${className}`} />
  );
}
