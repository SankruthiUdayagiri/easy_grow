'use client';

import React from 'react';
import { Sun, Moon } from 'lucide-react';

interface NavbarProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  mounted: boolean;
}

export default function Navbar({ theme, onToggleTheme, mounted }: NavbarProps) {
  return (
    <header className="flex justify-between items-center border-b border-[var(--border-color)] bg-[var(--bg-card)] px-8 py-4 mb-8" style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white bg-[var(--primary-light)]" style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--primary-light)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          GE
        </div>
        <span className="text-xl font-extrabold text-[var(--primary-light)] tracking-tight" style={{ fontSize: '20px', fontWeight: '800', color: 'var(--primary-light)' }}>
          GrowEasy CRM
        </span>
      </div>

      <div className="flex items-center gap-6">
        <button 
          className="flex items-center gap-2 px-4 py-2 border border-[var(--border-color)] bg-[var(--bg-canvas)] rounded-md font-semibold text-sm cursor-pointer hover:bg-[var(--border-color)] transition-all" 
          onClick={onToggleTheme} 
          type="button"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            color: 'var(--text-primary)'
          }}
        >
          {!mounted ? (
            <>
              <Moon size={16} />
              <span>Dark Mode</span>
            </>
          ) : theme === 'light' ? (
            <>
              <Moon size={16} />
              <span>Dark Mode</span>
            </>
          ) : (
            <>
              <Sun size={16} />
              <span>Light Mode</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-3 px-3 py-2 bg-[var(--bg-canvas)] rounded-lg" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 12px', backgroundColor: 'var(--bg-canvas)', borderRadius: '8px' }}>
          <div className="w-8 h-8 rounded bg-[var(--primary-color)] text-white flex items-center justify-center font-bold text-sm" style={{ width: '32px', height: '32px', borderRadius: '4px', backgroundColor: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700' }}>
            VK
          </div>
          <div className="flex flex-col" style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="text-sm font-semibold" style={{ fontSize: '13px', fontWeight: '600' }}>VK Test</span>
            <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider" style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Owner</span>
          </div>
        </div>
      </div>
    </header>
  );
}
