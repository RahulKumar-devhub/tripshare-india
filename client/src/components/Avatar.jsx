import React from 'react';
import { initials } from '../services/api';

// Initials-on-gradient avatar. Seed/sample users must never show foreign
// stock-photo faces; only a real user-uploaded (non-Unsplash) photo shows.
const GRADIENTS = [
  'linear-gradient(135deg,#f43f5e,#f97316)', 'linear-gradient(135deg,#7c3aed,#2563eb)',
  'linear-gradient(135deg,#059669,#0d9488)', 'linear-gradient(135deg,#d97706,#dc2626)',
  'linear-gradient(135deg,#2563eb,#06b6d4)', 'linear-gradient(135deg,#db2777,#7c3aed)',
  'linear-gradient(135deg,#65a30d,#059669)', 'linear-gradient(135deg,#ea580c,#eab308)',
];
export const isStockPhoto = (url) => !url || /unsplash|pravatar|randomuser|pexels/i.test(String(url));

export default function Avatar({ name = '', src, size = 40, className = '', style = {} }) {
  const h = [...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0);
  const base = {
    width: size, height: size, borderRadius: '50%', flexShrink: 0, overflow: 'hidden',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    background: GRADIENTS[h % GRADIENTS.length], color: '#fff',
    fontWeight: 700, fontSize: Math.max(11, size * 0.36), ...style,
  };
  if (src && !isStockPhoto(src)) {
    return <span className={className} style={base}><img loading="lazy" decoding="async" src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></span>;
  }
  return <span className={className} style={base} aria-label={name}>{initials(name)}</span>;
}
