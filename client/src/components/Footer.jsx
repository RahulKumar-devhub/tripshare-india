import React from 'react';
import { ShieldCheck, Heart, MapPin, Users, BookOpen } from 'lucide-react';

export default function Footer({ onNavigate, setActiveView }) {
  // App.jsx passes onNavigate (same prop Navbar/pages use); setActiveView
  // is accepted as a fallback so a prop-name mismatch can never again
  // silently kill every footer link.
  const go = onNavigate || setActiveView;
  const navigate = (view) => {
    if (go) go(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer style={{ background: '#F7F8FA', borderTop: '1px solid var(--border-subtle)', padding: '4.5rem 0 2.5rem 0', marginTop: '5rem' }}>
      <div className="container-custom">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '3rem', marginBottom: '3.5rem' }}>
          
          {/* Brand Col */}
          <div style={{ maxWidth: '340px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              {/* Same mark as Navbar / public/logo.svg */}
              <svg viewBox="0 0 64 64" width="42" height="42" aria-hidden="true" style={{ flexShrink: 0, filter: 'drop-shadow(0 6px 16px rgba(255,51,85,0.30))' }}>
                <defs>
                  <linearGradient id="ts-footer-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#FF3355" />
                    <stop offset="1" stopColor="#FF7A45" />
                  </linearGradient>
                </defs>
                <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ts-footer-grad)" />
                <path d="M15 49 C 21 42, 27 44, 33 37" fill="none" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeDasharray="0.1 7.5" opacity="0.95" />
                <circle cx="15" cy="49" r="3.6" fill="#FFFFFF" />
                <path d="M42 37 C 42 37, 30.5 25, 30.5 17.8 a 11.5 11.5 0 1 1 23 0 C 53.5 25, 42 37, 42 37 Z" fill="#FFFFFF" />
                <circle cx="42" cy="17.8" r="4.6" fill="#FF3355" />
              </svg>
              <span>
                <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, color: '#14181F', lineHeight: 1, letterSpacing: '-0.01em' }}>
                  TripShare
                </span>
                <span style={{ display: 'block', fontSize: '0.62rem', fontWeight: 700, color: '#FF3355', letterSpacing: '0.42em', textTransform: 'uppercase', marginTop: '4px' }}>
                  India
                </span>
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1.25rem' }}>
              India's premier travel companion and trip discovery platform. Connecting passionate travelers, road trippers, and alpine explorers across the subcontinent.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--emerald)' }}>
              <ShieldCheck size={16} />
              <span>100% Real Database-Backed & Verified</span>
            </div>
          </div>

          {/* Subcontinent Trails */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#14181F', marginBottom: '1.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Iconic Routes
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <li>
                <button onClick={() => navigate('explore')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  Spiti Valley Circuit
                </button>
              </li>
              <li>
                <button onClick={() => navigate('explore')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  Ladakh & Pangong Tso
                </button>
              </li>
              <li>
                <button onClick={() => navigate('explore')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  Meghalaya Rainforest Trek
                </button>
              </li>
              <li>
                <button onClick={() => navigate('explore')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  South Goa Coastal Trail
                </button>
              </li>
              <li>
                <button onClick={() => navigate('explore')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  Varanasi Sacred River Ghats
                </button>
              </li>
            </ul>
          </div>

          {/* Product Links */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#14181F', marginBottom: '1.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Platform
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <li>
                <button onClick={() => navigate('explore')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  Browse All Trips
                </button>
              </li>
              <li>
                <button onClick={() => navigate('buddies')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  Find Travel Buddy
                </button>
              </li>
              <li>
                <button onClick={() => navigate('destinations')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  Destination Guides
                </button>
              </li>
              <li>
                <button onClick={() => navigate('community')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.88rem', cursor: 'pointer', textAlign: 'left' }}>
                  Community Stories
                </button>
              </li>
            </ul>
          </div>

          {/* Trust & Safety */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#14181F', marginBottom: '1.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Safety & Standards
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1rem' }}>
              TripShare India enforces privacy-first connect requests. Contact details remain strictly protected until mutual connection acceptance.
            </p>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Built for curious travelers across India · © 2026 TripShare India
            </div>
          </div>

        </div>

        <div style={{
          paddingTop: '2rem',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          fontSize: '0.82rem',
          color: 'var(--text-muted)'
        }}>
          <div>
            "Travel is not just about the destination, but the kindred spirits you share the road with."
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#FF3355', background: '#FFF1F4', border: '1px solid #F6E3E9', borderRadius: '999px', padding: '0.2rem 0.6rem' }}>Build 2026.12.25-v3</span>
            <span>Made with passion for India</span>
            <Heart size={14} color="var(--saffron)" fill="var(--saffron)" />
          </div>
        </div>
      </div>
    </footer>
  );
}
