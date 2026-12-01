import React, { useState, useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

// ============================================================================
// 2. КАСТОМНЫЕ ТАКТИЧЕСКИЕ SVG-ИКОНКИ (ВЕЗДЕ В ИНТЕРФЕЙСЕ)
// ============================================================================
const Icons = {
  LogoMark: ({ className = 'w-full h-full' }) => (
    <img src="/logo.png" alt="" draggable="false" className={`${className} object-contain rounded-[22%]`} />
  ),
  HomeGrid: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <path d="M14 17.5H21M17.5 14V21" strokeLinecap="round" />
    </svg>
  ),
  TeamRoster: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 19.5C3 16.5 5.7 14.5 9 14.5C12.3 14.5 15 16.5 15 19.5" strokeLinecap="round" />
      <circle cx="17.5" cy="9" r="2.5" />
      <path d="M16.5 14.5C18.8 14.8 21 16.3 21 19" strokeLinecap="round" />
    </svg>
  ),
  ReprimandShield: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2.5L20 6V11.5C20 16.6 16.6 20.8 12 22C7.4 20.8 4 16.6 4 11.5V6L12 2.5Z" />
      <path d="M12 8V13" strokeLinecap="round" />
      <circle cx="12" cy="16.2" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  PromoUp: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 17L10 11L14 15L20 8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 8H20V13" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 21H20" strokeLinecap="round" strokeOpacity="0.45" />
    </svg>
  ),
  AccessGate: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V10" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  ),
  NotesFeed: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 4H15L19 8V20H5V4Z" strokeLinejoin="round" />
      <path d="M8.5 11H15.5M8.5 15H13.5" strokeLinecap="round" />
    </svg>
  ),
  CrownWatcher: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 17L5 7L10 12L12 5L14 12L19 7L21 17H3Z" strokeLinejoin="round" />
      <path d="M4 20H20" strokeLinecap="round" />
    </svg>
  ),
  EyeSupreme: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2.5 12C4.8 7.5 8.1 5.5 12 5.5C15.9 5.5 19.2 7.5 21.5 12C19.2 16.5 15.9 18.5 12 18.5C8.1 18.5 4.8 16.5 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  HelperBadge: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3L19 7V17L12 21L5 17V7L12 3Z" strokeLinejoin="round" />
      <path d="M9.5 9V15M14.5 9V15M9.5 12H14.5" strokeLinecap="round" />
    </svg>
  ),
  JuniorAdmin: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <polygon points="12 3 14.8 8.8 21 9.7 16.5 14.1 17.6 20.3 12 17.3 6.4 20.3 7.5 14.1 3 9.7 9.2 8.8 12 3" strokeLinejoin="round" />
    </svg>
  ),
  AdminShield: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2.8L19.5 6V11.5C19.5 16 16.4 19.6 12 21.2C7.6 19.6 4.5 16 4.5 11.5V6L12 2.8Z" strokeLinejoin="round" />
      <path d="M8.8 12.2L11.1 14.5L15.4 9.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Undo: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M9 7L4.5 11.5L9 16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 11.5H14.5C17.5 11.5 19.5 13.5 19.5 16.5V17.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  LoginKey: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H20.5M17 12V15.5M20.5 12V14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Download: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3.5V15M7.5 11L12 15.5L16.5 11M4.5 19.5H19.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Upload: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 16V4.5M7.5 9L12 4.5L16.5 9M4.5 19.5H19.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  UserPlus: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="10" cy="8.5" r="3.5" />
      <path d="M3.5 20C3.5 16.4 6.4 14 10 14C11.2 14 12.3 14.3 13.2 14.8M18 14V20M15 17H21" strokeLinecap="round" />
    </svg>
  ),
  ListBulk: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M9 6.5H20M9 12H20M9 17.5H20" strokeLinecap="round" />
      <circle cx="4.8" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.8" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.8" cy="17.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  InboxTray: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3.5 13L6.2 5.5H17.8L20.5 13V18.5H3.5V13Z" strokeLinejoin="round" />
      <path d="M3.5 13H8.5C8.5 14.7 9.9 15.5 12 15.5C14.1 15.5 15.5 14.7 15.5 13H20.5" strokeLinejoin="round" />
    </svg>
  ),
  Ban: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M6 6L18 18" strokeLinecap="round" />
    </svg>
  ),
  CalendarEvent: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <path d="M3 10H21M8 3V6.5M16 3V6.5" strokeLinecap="round" />
      <circle cx="8.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  CloudDeploy: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6.5 18H18C20.2 18 22 16.2 22 14C22 11.9 20.4 10.2 18.3 10C17.6 6.6 14.6 4 11 4C7.2 4 4.1 6.8 3.6 10.5C2.1 11.1 1 12.6 1 14.3C1 16.4 2.7 18 4.8 18H6.5Z" />
      <path d="M12 11V17M9.5 13.5L12 11L14.5 13.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  PlusBolt: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 5V19M5 12H19" strokeLinecap="round" />
    </svg>
  ),
  CheckMark: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M5 12.5L9.5 17L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  CloseCross: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 6L18 18M18 6L6 18" strokeLinecap="round" />
    </svg>
  ),
  LogoutDoor: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M10 4H5V20H10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 8L19 12L15 16M9 12H19" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  BellAlert: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 9C6 5.7 8.7 3 12 3C15.3 3 18 5.7 18 9V14L20 16.5H4L6 14V9Z" strokeLinejoin="round" />
      <path d="M10 19.5C10.5 20.4 11.2 21 12 21C12.8 21 13.5 20.4 14 19.5" strokeLinecap="round" />
    </svg>
  ),
  SearchLens: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16L20.5 20.5" strokeLinecap="round" />
    </svg>
  ),
  TrashBin: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 7H20M9 7V4.5H15V7M6.5 7L7.5 19.5H16.5L17.5 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  CopyClip: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M16 8V6C16 4.9 15.1 4 14 4H6C4.9 4 4 4.9 4 6V14C4 15.1 4.9 16 6 16H8" />
    </svg>
  ),
  ChevronDown: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M6 9L12 15L18 9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ChevronLeft: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M15 6L9 12L15 18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ChevronRight: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M9 6L15 12L9 18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ClockTimer: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9V13L14.5 14.5M9.5 2.5H14.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  FileDossier: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 5H10L12 7H20V19H4V5Z" strokeLinejoin="round" />
      <path d="M8 12H16M8 15.5H13" strokeLinecap="round" />
    </svg>
  ),
  ArrowRight: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12H19M13 6L19 12L13 18" />
    </svg>
  ),
  Telegram: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
      <path d="M21 4L3 11.2L9 13.4L11.2 20L14.2 16L18.6 19.4L21 4Z" />
      <path d="M9 13.4L21 4" />
    </svg>
  ),
  AdminTeam: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3L19 6V11.5C19 15.6 16.2 19.2 12 20.5C7.8 19.2 5 15.6 5 11.5V6L12 3Z" />
      <circle cx="12" cy="10" r="2.2" />
      <path d="M8.6 15.6C9.3 14.2 10.5 13.5 12 13.5C13.5 13.5 14.7 14.2 15.4 15.6" />
    </svg>
  ),
  Infinity: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 12C10.5 9.5 8.8 8 7 8C4.8 8 3.5 9.7 3.5 12C3.5 14.3 4.8 16 7 16C8.8 16 10.5 14.5 12 12C13.5 9.5 15.2 8 17 8C19.2 8 20.5 9.7 20.5 12C20.5 14.3 19.2 16 17 16C15.2 16 13.5 14.5 12 12Z" />
    </svg>
  ),
  WarnTriangle: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4L21 19H3L12 4Z" />
      <path d="M12 10V14M12 16.6V16.7" />
    </svg>
  ),
  Spinner: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={`${className} animate-spin`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M12 3A9 9 0 1 0 21 12" />
    </svg>
  ),
  Sparkle: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3L13.8 9.2L20 11L13.8 12.8L12 19L10.2 12.8L4 11L10.2 9.2L12 3Z" />
    </svg>
  ),
  Edit: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20H8L19 9L15 5L4 16V20Z" />
      <path d="M13 7L17 11" />
    </svg>
  )
};

// ============================================================================
// 3. КАСТОМНЫЙ ТАКТИЧЕСКИЙ SELECT С ИКОНКАМИ
// ============================================================================
const TacticalSelect = ({ value, onChange, options, placeholder = 'Выберите...' }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const onOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const selectedOption = options.find((o) => String(o.value) === String(value));
  const SelectedIcon = selectedOption?.icon || null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3.5 py-2.5 rounded-xl bg-[#09090b] border text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
          open
            ? 'border-[#ef4444] shadow-[0_0_16px_rgba(239,68,68,0.18)]'
            : 'border-[#222227] hover:border-zinc-600'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {SelectedIcon && <SelectedIcon className="w-4 h-4 text-[#ef4444] shrink-0" />}
          <span className={selectedOption ? 'text-white font-semibold truncate' : 'text-zinc-500 truncate'}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <Icons.ChevronDown
          className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#ef4444]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl bg-[#111114] border border-[#2a2a32] shadow-[0_18px_45px_rgba(0,0,0,0.92)] overflow-hidden py-1 max-h-56 overflow-y-auto">
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            const OptIcon = opt.icon || null;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#ef4444]/15 text-white font-extrabold'
                    : 'text-zinc-300 hover:bg-[#1a1a20] hover:text-white font-medium'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {OptIcon && (
                    <OptIcon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-[#ef4444]' : 'text-zinc-400'
                      }`}
                    />
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. КАСТОМНЫЙ КАЛЕНДАРЬ (ДЕНЬ ПОСТАНОВЛЕНИЯ)
// ============================================================================
const MONTHS_RU = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь'
];
const WEEKDAYS_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function toYmd(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYmdToTimestamp(ymd) {
  if (!ymd) return Date.now();
  const [y, m, d] = ymd.split('-').map(Number);
  const now = new Date();
  const dt = new Date(y, (m || 1) - 1, d || 1, now.getHours(), now.getMinutes(), now.getSeconds());
  return Math.min(Date.now(), dt.getTime());
}

function formatYmdRu(ymd) {
  if (!ymd) return 'Выберите дату';
  const [y, m, d] = ymd.split('-');
  return `${d}.${m}.${y}`;
}

const TacticalCalendarPicker = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const popRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const initialDate = useMemo(() => {
    if (value) {
      const [y, m, d] = value.split('-').map(Number);
      return new Date(y, (m || 1) - 1, d || 1);
    }
    return new Date();
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  // календарь рисуется поверх всего (fixed) и не обрезается рамкой модалки
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = containerRef.current?.getBoundingClientRect();
      if (!r) return;
      const W = 290;
      const H = popRef.current?.offsetHeight || 360;
      const left = Math.min(Math.max(8, r.right - W), window.innerWidth - W - 8);
      let top = r.bottom + 6;
      if (top + H > window.innerHeight - 8) top = Math.max(8, r.top - H - 6);
      setPos({ top, left });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, viewMonth, viewYear]);

  useEffect(() => {
    const onOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        !(popRef.current && popRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const today = new Date();
  const todayYmd = toYmd(today);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayRaw = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat
  const startOffset = firstDayRaw === 0 ? 6 : firstDayRaw - 1; // Mon=0..Sun=6

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day) => {
    const picked = new Date(viewYear, viewMonth, day);
    onChange(toYmd(picked));
    setOpen(false);
  };

  const elapsedDays = useMemo(() => {
    if (!value) return 0;
    const ts = parseYmdToTimestamp(value);
    return Math.max(0, Math.floor((Date.now() - ts) / (24 * 60 * 60 * 1000)));
  }, [value]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3.5 py-2.5 rounded-xl bg-[#09090b] border text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
          open
            ? 'border-[#ef4444] shadow-[0_0_16px_rgba(239,68,68,0.18)]'
            : 'border-[#222227] hover:border-zinc-600'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icons.CalendarEvent className="w-4 h-4 text-[#ef4444] shrink-0" />
          <span className="text-white font-semibold truncate">{formatYmdRu(value)}</span>
        </span>
        <span className="px-2 py-0.5 rounded-md bg-[#18181d] border border-[#222227] text-[10px] font-bold text-zinc-400 shrink-0">
          {elapsedDays} дн.
        </span>
      </button>

      {open && createPortal(
        <div
          ref={popRef}
          style={{ position: 'fixed', top: pos.top, left: pos.left }}
          className="z-[100] w-[290px] rounded-2xl bg-[#111114] border border-[#2a2a32] shadow-[0_22px_55px_rgba(0,0,0,0.95)] p-3.5 space-y-3"
        >
          {/* Заголовок месяца и года */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className="w-7 h-7 rounded-lg bg-[#18181d] hover:bg-[#24242b] text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <Icons.ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-xs font-extrabold text-white tracking-wide">
              {MONTHS_RU[viewMonth]} {viewYear}
            </div>

            <button
              type="button"
              onClick={nextMonth}
              className="w-7 h-7 rounded-lg bg-[#18181d] hover:bg-[#24242b] text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <Icons.ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Дни недели */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_RU.map((wd) => (
              <div key={wd} className="text-[10px] font-bold uppercase text-zinc-500 py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Сетка чисел */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: startOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-8" />
            ))}

            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const cellDate = new Date(viewYear, viewMonth, day);
              const cellYmd = toYmd(cellDate);
              const isSelected = cellYmd === value;
              const isToday = cellYmd === todayYmd;
              const isFuture = cellDate.getTime() > today.getTime();

              return (
                <button
                  key={day}
                  type="button"
                  disabled={isFuture}
                  onClick={() => handleSelectDay(day)}
                  className={`h-8 rounded-lg text-xs font-bold transition flex items-center justify-center ${
                    isFuture
                      ? 'text-zinc-700 cursor-not-allowed'
                      : isSelected
                      ? 'bg-[#ef4444] text-white font-black shadow-[0_0_12px_rgba(239,68,68,0.45)] cursor-pointer'
                      : isToday
                      ? 'bg-white/10 text-white border border-white/30 hover:bg-white hover:text-black cursor-pointer'
                      : 'text-zinc-300 hover:bg-[#1e1e26] hover:text-white cursor-pointer'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Быстрая кнопка "Сегодня" */}
          <div className="pt-2 border-t border-[#222227] flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">День постановления</span>
            <button
              type="button"
              onClick={() => {
                const nowD = new Date();
                setViewYear(nowD.getFullYear());
                setViewMonth(nowD.getMonth());
                onChange(toYmd(nowD));
                setOpen(false);
              }}
              className="text-white hover:text-[#ef4444] font-bold transition cursor-pointer"
            >
              Сегодня
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

// ============================================================================
// 5. КОНСТАНТЫ РОЛЕЙ (ТОЛЬКО ХЕЛПЕР И МЛ. АДМ), УРОВНЕЙ ДОСТУПА И УТИЛИТЫ
// ============================================================================
const STORAGE_KEY = 'helper_hub_prod_v2_state';
const SESSION_KEY = 'helper_hub_prod_v2_session';

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

const ROLE_DEFINITIONS = {
  supreme: {
    id: 'supreme',
    label: 'Следящий за происходящим',
    shortLabel: 'Следящий за происходящим',
    level: 3,
    badgeClass:
      'bg-gradient-to-r from-[#dc2626] to-[#ef4444] text-white border border-red-400/40 shadow-[0_0_16px_rgba(239,68,68,0.35)]'
  },
  head: {
    id: 'head',
    label: 'Главный следящий за хелперами',
    shortLabel: 'Гл. следящий за хелперами',
    level: 2,
    badgeClass:
      'bg-white text-black border border-white/80 shadow-[0_0_14px_rgba(255,255,255,0.2)]'
  },
  watcher: {
    id: 'watcher',
    label: 'Следящий за хелперами',
    shortLabel: 'Следящий за хелперами',
    level: 1,
    badgeClass: 'bg-[#18181d] text-zinc-200 border border-[#2c2c34]'
  }
};

// Лесенка рангов: Хелпер -> Мл. Адм -> Администратор (высший)
const HELPER_RANKS = ['Хелпер', 'Мл. Адм', 'Администратор'];
const MAX_RANK = HELPER_RANKS[HELPER_RANKS.length - 1];
const isMaxRank = (rank) => rank === MAX_RANK;
const nextRankOf = (rank) => {
  const i = HELPER_RANKS.indexOf(rank);
  return i >= 0 && i < HELPER_RANKS.length - 1 ? HELPER_RANKS[i + 1] : null;
};
const rankIcon = (rank) =>
  rank === 'Администратор' ? Icons.AdminShield : rank === 'Мл. Адм' ? Icons.JuniorAdmin : Icons.HelperBadge;

const NOTE_TAGS = {
  praise: {
    label: 'Похвала',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30'
  },
  warning: {
    label: 'Замечание / Косяк',
    bg: 'bg-red-500/15',
    text: 'text-red-400',
    border: 'border-red-500/30'
  },
  inactive: {
    label: 'Неактив',
    bg: 'bg-amber-500/15',
    text: 'text-amber-400',
    border: 'border-amber-500/30'
  },
  info: {
    label: 'Инфо',
    bg: 'bg-zinc-500/15',
    text: 'text-zinc-300',
    border: 'border-zinc-500/30'
  }
};

function formatDateShort(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function formatDateTime(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatLiveTimer(ms) {
  const safe = Math.max(0, ms);
  const days = Math.floor(safe / DAY_MS);
  const hours = Math.floor((safe % DAY_MS) / HOUR_MS);
  const mins = Math.floor((safe % HOUR_MS) / MIN_MS);
  const secs = Math.floor((safe % MIN_MS) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(days)}д : ${pad(hours)}ч : ${pad(mins)}м : ${pad(secs)}с`;
}

function fmtShort(ms) {
  const safe = Math.max(0, ms);
  const d = Math.floor(safe / DAY_MS);
  const h = Math.floor((safe % DAY_MS) / HOUR_MS);
  const m = Math.floor((safe % HOUR_MS) / MIN_MS);
  if (d > 0) return `${d}д ${h}ч`;
  if (h > 0) return `${h}ч ${m}м`;
  return `${m}м`;
}

// разбор списка ников: по строкам / запятым / «;», убирает нумерацию, повторы и тех, кто уже в составе
function parseNickList(text, existingHelpers) {
  const taken = new Set((existingHelpers || []).map((h) => h.nickname.toLowerCase()));
  const seen = new Set();
  const out = [];
  let skipped = 0;
  String(text || '')
    .split(/[\n,;]+/)
    .map((x) => x.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim())
    .filter(Boolean)
    .forEach((n) => {
      const k = n.toLowerCase();
      if (n.length > 32 || taken.has(k) || seen.has(k)) {
        skipped += 1;
        return;
      }
      seen.add(k);
      out.push(n);
    });
  return { nicks: out, skipped };
}

// ---------- Заголовок страницы с иконкой ----------
const PageTitle = ({ icon: Ic, children, small = false }) => (
  <div className="flex items-center gap-3.5 min-w-0">
    <span
      className={`${small ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl'} bg-white/[0.07] border border-white/12 flex items-center justify-center text-white shrink-0`}
    >
      <Ic className={small ? 'w-5 h-5' : 'w-6 h-6'} />
    </span>
    <h2 className={`${small ? 'text-lg' : 'text-2xl'} font-black text-white truncate`}>{children}</h2>
  </div>
);

// ---------- Пустое состояние (иллюстрация + текст + кнопка) ----------
const EmptyState = ({ title, hint, action, compact = false }) => (
  <div
    className={`empty-dots anim-in bg-[#111114]/90 border border-[#222227] rounded-[18px] text-center flex flex-col items-center ${
      compact ? 'p-8' : 'p-12'
    }`}
  >
    <div className="relative w-28 h-20 mb-5 anim-float">
      <div className="absolute inset-x-2 top-3 h-16 rounded-xl bg-[#15151a] border border-[#222227] -rotate-6" />
      <div className="absolute inset-x-2 top-3 h-16 rounded-xl bg-[#15151a] border border-[#222227] rotate-6" />
      <div className="absolute inset-x-0 top-0 h-16 rounded-xl bg-[#18181d] border border-[#2c2c34] p-3 space-y-2 text-left">
        <div className="h-1.5 w-3/4 rounded-full bg-zinc-600" />
        <div className="h-1.5 w-1/2 rounded-full bg-zinc-700" />
        <div className="h-4 rounded-md bg-[#222228]" />
      </div>
    </div>
    <p className="text-sm font-black text-white">{title}</p>
    {hint && <p className="text-[11px] text-zinc-500 mt-1.5 max-w-xs leading-relaxed">{hint}</p>}
    {action && (
      <button
        onClick={action.onClick}
        className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs cursor-pointer"
      >
        {action.label}
      </button>
    )}
  </div>
);

// ---------- Журнал: категории ----------
const LOG_CATS = {
  roster: 'Состав',
  reprimand: 'Выговоры',
  note: 'Заметки',
  access: 'Доступ'
};
function logCategory(l) {
  if (l.type && LOG_CATS[l.type]) return l.type;
  const a = (l.action || '').toLowerCase();
  if (a.includes('выговор')) return 'reprimand';
  if (a.includes('заметк')) return 'note';
  if (/доступ|роль|заявк|одобр|отклон/.test(a)) return 'access';
  return 'roster';
}
const UNDO_KEEP = 15;
const pad2 = (n) => String(n).padStart(2, '0');
function logTime(ts) {
  const d = new Date(ts);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// ---------- Парящие стеклянные виджеты (герой) ----------
const HeroWidgets = ({ helpers, active, ready, logs }) => {
  const bars = [30, 52, 40, 68, 48, 82, 58, 94, 72, 100, 78, 64];
  const rows = (logs || []).slice(0, 4);
  const pct = helpers > 0 ? Math.round((ready / helpers) * 100) : 0;
  return (
    <div className="w-full max-w-[480px] mx-auto grid grid-cols-2 gap-4 select-none">
      <div className="flex flex-col gap-4">
        <div className="hh-glass p-5 anim-float-slow" style={{ '--r': '-1deg' }}>
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-[10px] uppercase tracking-wider">Состав</span>
            <Icons.TeamRoster className="w-4 h-4" />
          </div>
          <div className="text-5xl font-black mt-2 tracking-tighter leading-none">{helpers}</div>
          <div className="flex items-end gap-1 h-14 mt-5">
            {bars.map((h, i) => (
              <div key={i} className="hh-bar flex-1" style={{ height: `${h}%`, opacity: 0.3 + (i / bars.length) * 0.7 }} />
            ))}
          </div>
        </div>

        <div className="hh-glass p-5 anim-float-slow" style={{ '--r': '1deg', animationDelay: '-3s' }}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-400">К повышению</div>
              <div className="text-3xl font-black mt-1 leading-none">{ready}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-zinc-400">Выговоры</div>
              <div className="text-3xl font-black mt-1 leading-none">{active}</div>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 mt-4 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-zinc-500 to-white transition-all duration-700" style={{ width: `${Math.max(pct, 6)}%` }} />
          </div>
        </div>
      </div>

      <div className="pt-10">
        <div className="hh-glass p-5 anim-float-slow h-full" style={{ '--r': '1.5deg', animationDelay: '-1.5s' }}>
          <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-4">Журнал</div>
          <div className="space-y-4">
            {rows.length === 0
              ? [0, 1, 2, 3].map((i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="h-2 rounded-full bg-white/10 w-3/5" />
                    <div className="h-1.5 rounded-full bg-white/5 w-4/5" />
                  </div>
                ))
              : rows.map((l) => (
                  <div key={l.id} className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-white truncate">{l.target}</span>
                      <span className="shrink-0 text-[10px] text-zinc-500">
                        {pad2(new Date(l.timestamp).getHours())}:{pad2(new Date(l.timestamp).getMinutes())}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate mt-0.5">{l.action}</div>
                  </div>
                ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------- Таймер плитками: 04 д · 23 ч · 59 м · 57 с ----------
const TimerTiles = ({ ms, dim = false }) => {
  const safe = Math.max(0, ms);
  const parts = [
    [Math.floor(safe / DAY_MS), 'д'],
    [Math.floor((safe % DAY_MS) / HOUR_MS), 'ч'],
    [Math.floor((safe % HOUR_MS) / MIN_MS), 'м'],
    [Math.floor((safe % MIN_MS) / 1000), 'с']
  ];
  return (
    <div className="inline-flex items-center gap-1.5">
      {parts.map(([v, l]) => (
        <div
          key={l}
          className={`min-w-[44px] px-2 py-1.5 rounded-xl border text-center leading-none ${
            dim ? 'bg-white/[0.03] border-white/5' : 'bg-white/[0.07] border-white/10'
          }`}
        >
          <div className="font-mono text-[15px] font-bold text-white tabular-nums">{String(v).padStart(2, '0')}</div>
          <div className="text-[9px] uppercase tracking-wider text-zinc-500 mt-1">{l}</div>
        </div>
      ))}
    </div>
  );
};

// ---------- API с токеном сессии ----------
let AUTH_TOKEN = '';
const api = async (url, opts = {}) => {
  const r = await fetch(url, {
    cache: 'no-store',
    ...opts,
    headers: {
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(AUTH_TOKEN ? { Authorization: `Bearer ${AUTH_TOKEN}` } : {}),
      ...(opts.headers || {})
    }
  });
  let j = null;
  try {
    j = await r.json();
  } catch {
    /* пустой ответ */
  }
  if (!r.ok) {
    const e = new Error(j?.error || `http_${r.status}`);
    e.status = r.status;
    throw e;
  }
  return j;
};

const ERROR_TEXT = {
  bad_nick: 'Ник: 2–24 символа — буквы, цифры, пробел, _ . -',
  nick_taken: 'Этот ник уже занят',
  bot_disabled: 'Вход временно недоступен: бот ещё не настроен',
  too_many_requests: 'Слишком много попыток, подождите немного',
  exists: 'Вы уже зарегистрированы — начните вход заново',
  bad_state: 'Ссылка устарела — начните вход заново',
  forbidden: 'Недостаточно прав для этого действия',
  owner_only: 'Админов может менять и забирать у них доступ только владелец',
  last_supreme: 'Нельзя убрать последнего «Следящего за происходящим»',
  self: 'Это действие нельзя применить к себе'
};
const errText = (code) => ERROR_TEXT[code] || 'Что-то пошло не так, попробуйте ещё раз';

// ---------- Длительность таймера ----------
const UNIT_MS = { min: MIN_MS, hours: HOUR_MS, days: DAY_MS };
const UNIT_LABEL = { min: 'мин', hours: 'ч', days: 'дн' };

function fmtDuration(ms) {
  if (!ms) return 'без таймера';
  const d = Math.floor(ms / DAY_MS);
  const h = Math.floor((ms % DAY_MS) / HOUR_MS);
  const m = Math.floor((ms % HOUR_MS) / MIN_MS);
  const parts = [];
  if (d) parts.push(`${d} дн.`);
  if (h) parts.push(`${h} ч`);
  if (m) parts.push(`${m} мин`);
  return parts.length ? parts.join(' ') : '< 1 мин';
}
const repDuration = (rep) => rep.durationMs ?? (rep.durationDays ? rep.durationDays * DAY_MS : null);

const DEFAULT_TIMER = { days: 5, noTimer: false, customOn: false, customValue: '', customUnit: 'hours' };

// возвращает { ok, ms } — ms = null означает «без таймера»
function resolveTimer(tm) {
  if (tm.noTimer) return { ok: true, ms: null };
  if (tm.customOn) {
    const v = Number(String(tm.customValue).replace(',', '.'));
    if (!(v > 0)) return { ok: false, ms: 0 };
    const ms = Math.round(v * UNIT_MS[tm.customUnit]);
    return { ok: ms >= MIN_MS && ms <= 3650 * DAY_MS, ms };
  }
  return { ok: true, ms: Math.max(1, Number(tm.days) || 5) * DAY_MS };
}

// ---------- Выбор времени таймера: пресеты, своё время или без таймера ----------
const TimerPicker = ({ value, onChange }) => {
  const presets = [3, 5, 7, 14];
  const res = resolveTimer(value);
  const chip = (active) =>
    `px-3.5 py-2 rounded-full text-[11px] font-extrabold border cursor-pointer inline-flex items-center gap-1.5 ${
      active ? 'bg-white text-black border-white' : 'bg-white/[0.05] text-zinc-300 border-white/10 hover:bg-white/10'
    }`;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {presets.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => onChange({ ...value, days: d, noTimer: false, customOn: false })}
            className={chip(!value.noTimer && !value.customOn && value.days === d)}
          >
            {d} дн.
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange({ ...value, noTimer: false, customOn: true })}
          className={chip(!value.noTimer && value.customOn)}
        >
          <Icons.Edit className="w-3.5 h-3.5" />
          Своё время
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...value, noTimer: true })}
          className={chip(value.noTimer)}
        >
          <Icons.Infinity className="w-3.5 h-3.5" />
          Без таймера
        </button>
      </div>

      {!value.noTimer && value.customOn && (
        <div className="anim-in flex items-center gap-2">
          <input
            type="number"
            min="1"
            step="any"
            inputMode="decimal"
            placeholder="Сколько"
            value={value.customValue}
            onChange={(e) => onChange({ ...value, customValue: e.target.value })}
            className="w-28 px-4 py-2.5 rounded-xl bg-[#09090b] border border-white/10 focus:border-zinc-400 focus:outline-none text-sm text-white font-mono"
          />
          <div className="flex p-1 rounded-xl bg-[#09090b] border border-white/10">
            {Object.keys(UNIT_LABEL).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onChange({ ...value, customUnit: u })}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  value.customUnit === u ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {UNIT_LABEL[u]}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="text-[11px] text-zinc-500 flex items-center gap-1.5">
        <Icons.ClockTimer className="w-3.5 h-3.5" />
        {res.ok ? (res.ms ? `Таймер: ${fmtDuration(res.ms)}` : 'Выговор будет бессрочным — снять его можно вручную') : 'Укажите время от 1 минуты'}
      </div>
    </div>
  );
};

// ---------- Красивое подтверждение внутри сайта ----------
const ConfirmDialog = ({ cfg, onClose }) => {
  useEffect(() => {
    if (!cfg) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cfg, onClose]);
  if (!cfg) return null;
  const danger = cfg.danger !== false;
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 anim-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hh-glass anim-pop w-full max-w-sm p-6 text-center space-y-5"
        style={{ background: '#121215' }}
      >
        <div
          className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center border ${
            danger ? 'bg-[#ef4444]/12 text-[#ef4444] border-[#ef4444]/30' : 'bg-white/10 text-white border-white/15'
          }`}
        >
          {danger ? <Icons.WarnTriangle className="w-6 h-6" /> : <Icons.CheckMark className="w-6 h-6" />}
        </div>
        <div className="space-y-1.5">
          <h3 className="text-lg font-black text-white leading-tight">{cfg.title}</h3>
          {cfg.text && <p className="text-xs text-zinc-400 leading-relaxed">{cfg.text}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="py-3 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-xs font-extrabold text-zinc-200 cursor-pointer"
          >
            {cfg.cancelLabel || 'Отмена'}
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => {
              const fn = cfg.onConfirm;
              onClose();
              fn && fn();
            }}
            className={`py-3 rounded-full text-xs font-extrabold cursor-pointer ${
              danger ? 'bg-[#ef4444] hover:bg-red-500 text-white' : 'bg-white hover:bg-zinc-200 text-black'
            }`}
          >
            {cfg.confirmLabel || 'Подтвердить'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ---------- Аватарка из Telegram (с запасным вариантом — инициалы) ----------
const AVATAR_SIZES = { xs: 'w-6 h-6 text-[10px]', sm: 'w-8 h-8 text-xs', md: 'w-11 h-11 text-sm', lg: 'w-14 h-14 text-lg', xl: 'w-24 h-24 text-3xl' };
const Avatar = ({ user, size = 'md', className = '' }) => {
  const [bad, setBad] = useState(false);
  const src = user?.avatar;
  useEffect(() => setBad(false), [src]);
  const letter = (user?.nickname || '?').trim().slice(0, 1).toUpperCase();
  return (
    <span
      className={`${AVATAR_SIZES[size]} ${className} shrink-0 rounded-full overflow-hidden inline-flex items-center justify-center border border-white/15 bg-gradient-to-br from-zinc-600 to-zinc-800 font-black text-white select-none`}
    >
      {src && !bad ? (
        <img src={src} alt="" draggable="false" onError={() => setBad(true)} className="w-full h-full object-cover" />
      ) : (
        letter
      )}
    </span>
  );
};

function createInitialState() {
  return {
    helpers: [],
    reprimands: [],
    applications: [],
    logs: []
  };
}

// ============================================================================
// 6. ГЛАВНЫЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ
// ============================================================================
export default function App() {
  const [data, setData] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...createInitialState(), ...JSON.parse(raw) };
    } catch (err) {
      console.error(err);
    }
    return createInitialState();
  });

  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.token ? parsed : null; // старые сессии без токена недействительны
    } catch (err) {
      console.error(err);
    }
    return null;
  });
  AUTH_TOKEN = session?.token || '';
  const sessionToken = session?.token || '';

  // синхронизация с сервером: 'loading' | 'saving' | 'saved' | 'offline'
  const [syncStatus, setSyncStatus] = useState('loading');
  const [hydrated, setHydrated] = useState(false);
  const [users, setUsers] = useState([]);
  const revRef = useRef(0);
  const skipSaveRef = useRef(false);
  const pendingRef = useRef(false);

  const loadUsers = async () => {
    try {
      const j = await api('/api/users');
      setUsers(j.users || []);
    } catch (e) {
      if (e.status === 401) setSession(null);
    }
  };

  const loadLoginLog = async () => {
    try {
      const j = await api('/api/logins');
      setLoginLog(j.logins || []);
    } catch {
      setLoginLog([]);
    }
  };

  const loadMe = async () => {
    try {
      const j = await api('/api/auth/me');
      setSession((prev) =>
        prev &&
        (prev.roleKey !== j.user.roleKey || prev.nickname !== j.user.nickname || prev.avatar !== j.user.avatar)
          ? { ...prev, ...j.user }
          : prev
      );
    } catch (e) {
      if (e.status === 401) setSession(null);
    }
  };

  // первая загрузка с сервера (если на сервере пусто — отправляем локальные данные)
  useEffect(() => {
    if (!sessionToken) {
      setHydrated(false);
      setUsers([]);
      return undefined;
    }
    let dead = false;
    setHydrated(false);
    setSyncStatus('loading');
    (async () => {
      try {
        const j = await api('/api/state');
        if (dead) return;
        if (j.data) {
          revRef.current = j.rev;
          skipSaveRef.current = true;
          setData({ ...createInitialState(), ...j.data });
        }
        setSyncStatus('saved');
      } catch (e) {
        if (e.status === 401) setSession(null);
        else if (!dead) setSyncStatus('offline');
      } finally {
        if (!dead) setHydrated(true);
      }
    })();
    loadUsers();
    loadMe();
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionToken]);

  // подтягиваем изменения других людей раз в 10 секунд
  useEffect(() => {
    if (!hydrated || !sessionToken) return undefined;
    const id = setInterval(async () => {
      if (document.hidden) return;
      loadUsers();
      loadMe();
      if (pendingRef.current) return;
      try {
        const j = await api('/api/state');
        if (j.data && j.rev > revRef.current && !pendingRef.current) {
          revRef.current = j.rev;
          skipSaveRef.current = true;
          setData({ ...createInitialState(), ...j.data });
        }
        setSyncStatus((st) => (st === 'offline' ? 'saved' : st));
      } catch (e) {
        if (e.status === 401) setSession(null);
        else setSyncStatus('offline');
      }
    }, 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, sessionToken]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); // локальная копия на всякий случай
    } catch (err) {
      console.error(err);
    }
    if (!hydrated || !sessionToken) return undefined;
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return undefined;
    }
    pendingRef.current = true;
    setSyncStatus('saving');
    const t = setTimeout(async () => {
      try {
        const j = await api('/api/state', { method: 'PUT', body: JSON.stringify({ data }) });
        revRef.current = j.rev;
        setSyncStatus('saved');
      } catch (e) {
        if (e.status === 401) setSession(null);
        else setSyncStatus('offline');
      } finally {
        pendingRef.current = false;
      }
    }, 500);
    return () => clearTimeout(t);
  }, [data, hydrated, sessionToken]);

  useEffect(() => {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch (err) {
      console.error(err);
    }
  }, [session]);

  const [nowTs, setNowTs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  // Экран входа через Telegram
  // фазы: idle | starting | wait | need_nick | pending | rejected
  const [loginNick, setLoginNick] = useState('');
  const [loginPhase, setLoginPhase] = useState('idle');
  const [loginToken, setLoginToken] = useState('');
  const [loginLink, setLoginLink] = useState('');
  const [loginAvatar, setLoginAvatar] = useState(null);
  const [loginName, setLoginName] = useState('');
  const [loginError, setLoginError] = useState('');
  const [nickBusy, setNickBusy] = useState(false);

  // подтверждения, таймеры и прочее
  const [confirmCfg, setConfirmCfg] = useState(null);
  const ask = (cfg) => setConfirmCfg(cfg);
  const [customDays, setCustomDays] = useState('');
  const [timerEdit, setTimerEdit] = useState(null); // { rep, tm }

  // Досье / Модалки
  const [selectedHelperId, setSelectedHelperId] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [noteTag, setNoteTag] = useState('info');

  const [showAddHelperModal, setShowAddHelperModal] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [loginLog, setLoginLog] = useState(null);
  const [bulkText, setBulkText] = useState('');
  const [newHelper, setNewHelper] = useState({
    nickname: '',
    rank: 'Хелпер',
    appointedDate: toYmd(new Date()),
    initialNote: ''
  });

  const [showAddRepModal, setShowAddRepModal] = useState(false);
  const [newRep, setNewRep] = useState({
    helperId: '',
    customNick: '',
    type: 'Строгий',
    reason: '',
    timer: { ...DEFAULT_TIMER }
  });

  const [showCloudflareModal, setShowCloudflareModal] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState('');
  const fileInputRef = useRef(null);

  const showToast = (text, variant = 'success') => {
    setToast({ text, variant });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const appendLog = (prev, action, target) => {
    const item = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: session?.nickname || 'Система',
      action,
      target,
      timestamp: Date.now()
    };
    // снимок «до» нужен для отката; хранится только у последних записей, чтобы база не пухла
    if (logCategory({ action }) !== 'access') {
      item.before = { helpers: prev.helpers, reprimands: prev.reprimands };
    }
    const older = (prev.logs || []).map((l, i) => (i >= UNDO_KEEP - 1 && l.before ? { ...l, before: undefined } : l));
    return [item, ...older].slice(0, 2000);
  };

  const activeReprimands = useMemo(
    () => data.reprimands.filter((r) => r.status === 'active'),
    [data.reprimands]
  );

  const expiredReprimands = useMemo(
    () => activeReprimands.filter((r) => r.expiresAt && r.expiresAt <= nowTs),
    [activeReprimands, nowTs]
  );

  const readyToPromote = useMemo(
    () => data.helpers.filter((h) => !isMaxRank(h.rank) && nowTs - h.lastPromotedAt >= 7 * DAY_MS),
    [data.helpers, nowTs]
  );

  const serverAdmins = useMemo(() => data.helpers.filter((h) => isMaxRank(h.rank)), [data.helpers]);

  const rankStats = useMemo(
    () => HELPER_RANKS.map((r) => ({ rank: r, count: data.helpers.filter((h) => h.rank === r).length })),
    [data.helpers]
  );

  const upcomingPromos = useMemo(
    () =>
      data.helpers
        .filter((h) => !isMaxRank(h.rank))
        .map((h) => ({ h, left: Math.max(0, 7 * DAY_MS - (nowTs - h.lastPromotedAt)) }))
        .sort((a, b) => a.left - b.left)
        .slice(0, 5),
    [data.helpers, nowTs]
  );

  const soonReprimands = useMemo(
    () =>
      activeReprimands
        .filter((r) => r.expiresAt)
        .sort((a, b) => a.expiresAt - b.expiresAt)
        .slice(0, 5),
    [activeReprimands]
  );

  const pendingApps = useMemo(() => users.filter((u) => u.status === 'pending'), [users]);

  const approvedWatchers = useMemo(() => users.filter((u) => u.status === 'approved'), [users]);

  // В «Заявках и ролях» не-владелец видит только обычных следящих: админов у админов забирать нельзя, это может только владелец
  const manageableStaff = useMemo(
    () =>
      approvedWatchers.filter((u) =>
        session?.roleKey === 'supreme' ? true : u.roleKey === 'watcher'
      ),
    [approvedWatchers, session?.roleKey]
  );

  const selectedHelper = useMemo(
    () => data.helpers.find((h) => h.id === selectedHelperId) || null,
    [data.helpers, selectedHelperId]
  );

  const currentRoleDef = session
    ? ROLE_DEFINITIONS[session.roleKey] || ROLE_DEFINITIONS.watcher
    : null;

  const isSupreme = session?.roleKey === 'supreme';
  const isHeadOrAbove = session?.roleKey === 'supreme' || session?.roleKey === 'head';

  // --- Авторизация через Telegram-бота ---
  const LOGIN_LS = 'helper_hub_login_attempt';

  const resetLogin = (keepNick = true) => {
    try {
      localStorage.removeItem(LOGIN_LS);
    } catch {
      /* ничего */
    }
    setLoginToken('');
    setLoginLink('');
    setLoginAvatar(null);
    setLoginPhase('idle');
    if (!keepNick) setLoginNick('');
  };

  // после перехода в Telegram и возврата на вкладку — продолжаем ту же попытку входа
  useEffect(() => {
    if (session) return;
    try {
      const raw = JSON.parse(localStorage.getItem(LOGIN_LS) || 'null');
      if (raw?.token && Date.now() - raw.ts < 9 * 60 * 1000) {
        setLoginToken(raw.token);
        setLoginLink(raw.link);
        setLoginPhase('wait');
      }
    } catch {
      /* ничего */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startTelegramLogin = async (e) => {
    if (e) e.preventDefault();
    if (loginPhase === 'starting') return;
    setLoginError('');
    setLoginPhase('starting');
    try {
      const j = await api('/api/auth/start', {
        method: 'POST',
        body: JSON.stringify({ nick: loginNick.trim() || undefined })
      });
      setLoginToken(j.token);
      setLoginLink(j.link);
      setLoginPhase('wait');
      try {
        localStorage.setItem(LOGIN_LS, JSON.stringify({ token: j.token, link: j.link, ts: Date.now() }));
      } catch {
        /* ничего */
      }
      // переходим в Telegram; если браузер заблокировал новую вкладку — открываем в этой же
      const w = window.open(j.link, '_blank');
      if (!w) window.location.assign(j.link);
    } catch (err) {
      setLoginPhase('idle');
      setLoginError(errText(err.message));
    }
  };

  const submitLoginNick = async (e) => {
    e.preventDefault();
    if (nickBusy) return;
    setLoginError('');
    setNickBusy(true);
    try {
      await api('/api/auth/nick', {
        method: 'POST',
        body: JSON.stringify({ token: loginToken, nick: loginNick.trim() })
      });
      setLoginPhase('wait'); // дальше опрос сам получит результат
      try {
        window.open(loginLink.split('?')[0], '_blank'); // после ника — переход в Telegram
      } catch {
        /* ничего */
      }
    } catch (err) {
      setLoginError(errText(err.message));
    } finally {
      setNickBusy(false);
    }
  };

  // опрос сервера, пока ждём подтверждения в Telegram
  useEffect(() => {
    if (session || !loginToken || !['wait', 'need_nick', 'pending'].includes(loginPhase)) return undefined;
    let dead = false;
    const tick = async () => {
      try {
        const j = await api(`/api/auth/check?token=${encodeURIComponent(loginToken)}`);
        if (dead) return;
        if (j.status === 'ok') {
          resetLogin();
          setSession({ token: j.session, ...j.user });
          showToast(`Добро пожаловать, ${j.user.nickname}`);
        } else if (j.status === 'need_nick') {
          setLoginAvatar(j.avatar || null);
          setLoginName(j.firstName || '');
          setLoginPhase((ph) => (ph === 'wait' ? 'need_nick' : ph));
        } else if (j.status === 'pending') {
          setLoginAvatar(j.user?.avatar || null);
          setLoginName(j.user?.nickname || '');
          setLoginPhase('pending');
        } else if (j.status === 'rejected') {
          setLoginName(j.user?.nickname || '');
          resetLogin();
          setLoginPhase('rejected');
        } else if (j.status === 'expired') {
          resetLogin();
          setLoginError('Ссылка устарела — нажмите «Войти через Telegram» ещё раз');
        }
      } catch {
        /* сеть моргнула — попробуем в следующий раз */
      }
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => {
      dead = true;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, loginToken, loginPhase]);

  const doLogout = () => {
    api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setSession(null);
    resetLogin(false);
  };
  const requestLogout = () =>
    ask({
      title: 'Выйти из аккаунта?',
      text: 'Чтобы войти снова, понадобится подтверждение через Telegram.',
      confirmLabel: 'Выйти',
      danger: false,
      onConfirm: doLogout
    });

  // --- Действия по составу, выговорам, повышениям и ролям ---
  const handleAddHelper = (e) => {
    e.preventDefault();
    const appointedTs = parseYmdToTimestamp(newHelper.appointedDate);
    const now = Date.now();

    if (bulkMode) {
      const { nicks, skipped } = parseNickList(bulkText, data.helpers);
      if (nicks.length === 0) {
        showToast('Нет новых ников для добавления', 'error');
        return;
      }
      const note = newHelper.initialNote.trim();
      const items = nicks.map((n, i) => ({
        id: `h-${now}-${i}`,
        nickname: n,
        rank: newHelper.rank,
        hiredAt: appointedTs,
        lastPromotedAt: appointedTs,
        notes: note
          ? [
              {
                id: `note-${now}-${i}`,
                tag: 'info',
                text: note,
                author: session?.nickname || 'Следящий',
                authorRole: session?.roleKey || 'head',
                createdAt: now
              }
            ]
          : []
      }));
      setData((prev) => ({
        ...prev,
        helpers: [...items, ...prev.helpers],
        logs: appendLog(
          prev,
          `Добавил хелперов списком (${items.length}, ${newHelper.rank})`,
          items.slice(0, 3).map((x) => x.nickname).join(', ') + (items.length > 3 ? '…' : '')
        )
      }));
      setBulkText('');
      setBulkMode(false);
      setNewHelper({ nickname: '', rank: 'Хелпер', appointedDate: toYmd(new Date()), initialNote: '' });
      setShowAddHelperModal(false);
      showToast(`Добавлено: ${items.length}${skipped ? `, пропущено повторов: ${skipped}` : ''}`);
      return;
    }

    if (!newHelper.nickname.trim()) return;
    const item = {
      id: `h-${now}`,
      nickname: newHelper.nickname.trim(),
      rank: newHelper.rank,
      hiredAt: appointedTs,
      lastPromotedAt: appointedTs,
      notes: newHelper.initialNote.trim()
        ? [
            {
              id: `note-${now}`,
              tag: 'info',
              text: newHelper.initialNote.trim(),
              author: session?.nickname || 'Следящий',
              authorRole: session?.roleKey || 'head',
              createdAt: now
            }
          ]
        : []
    };
    setData((prev) => ({
      ...prev,
      helpers: [item, ...prev.helpers],
      logs: appendLog(prev, `Добавил хелпера (${item.rank})`, item.nickname)
    }));
    setNewHelper({
      nickname: '',
      rank: 'Хелпер',
      appointedDate: toYmd(new Date()),
      initialNote: ''
    });
    setShowAddHelperModal(false);
    showToast(`${item.nickname} добавлен в состав`);
  };

  const handlePromoteHelper = (helper) => {
    const nextRank = nextRankOf(helper.rank);
    if (!nextRank) return;
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.map((h) =>
        h.id === helper.id ? { ...h, rank: nextRank, lastPromotedAt: Date.now() } : h
      ),
      logs: appendLog(prev, `Повысил до «${nextRank}»`, helper.nickname)
    }));
    showToast(`${helper.nickname} повышен до «${nextRank}»!`);
  };

  const handleSetHelperDays = (helperId, daysAgo) => {
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.map((h) =>
        h.id === helperId
          ? { ...h, lastPromotedAt: Date.now() - daysAgo * DAY_MS - 60000 }
          : h
      )
    }));
    showToast(`Установлено: ${daysAgo} дн. с постановления`);
  };

  const handleDeleteHelper = (helper) => {
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.filter((h) => h.id !== helper.id),
      logs: appendLog(prev, 'Удалил из состава', helper.nickname)
    }));
    if (selectedHelperId === helper.id) setSelectedHelperId(null);
    showToast(`${helper.nickname} удалён`);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!selectedHelper || !noteText.trim()) return;
    const noteObj = {
      id: `n-${Date.now()}`,
      tag: noteTag,
      text: noteText.trim(),
      author: session?.nickname || 'Следящий',
      authorRole: session?.roleKey || 'watcher',
      createdAt: Date.now()
    };
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.map((h) =>
        h.id === selectedHelper.id ? { ...h, notes: [noteObj, ...(h.notes || [])] } : h
      ),
      logs: appendLog(prev, `Добавил заметку (${NOTE_TAGS[noteTag].label})`, selectedHelper.nickname)
    }));
    setNoteText('');
    showToast('Заметка добавлена');
  };

  const handleDeleteNote = (helperId, noteId) => {
    setData((prev) => ({
      ...prev,
      helpers: prev.helpers.map((h) =>
        h.id === helperId ? { ...h, notes: (h.notes || []).filter((n) => n.id !== noteId) } : h
      )
    }));
    showToast('Заметка удалена');
  };

  const handleIssueReprimand = (e) => {
    e.preventDefault();
    const target = data.helpers.find((h) => h.id === newRep.helperId);
    const nick = target ? target.nickname : newRep.customNick.trim();
    if (!nick || !newRep.reason.trim()) return;
    const t = resolveTimer(newRep.timer);
    if (!t.ok) {
      showToast('Укажите корректное время таймера', 'error');
      return;
    }
    const now = Date.now();
    const repObj = {
      id: `rep-${now}`,
      helperId: target?.id || null,
      helperNickname: nick,
      type: newRep.type,
      reason: newRep.reason.trim(),
      issuedAt: now,
      expiresAt: t.ms ? now + t.ms : null, // null = бессрочный, без таймера
      durationMs: t.ms,
      issuedBy: session?.nickname || 'Главный следящий за хелперами',
      status: 'active'
    };
    setData((prev) => ({
      ...prev,
      reprimands: [repObj, ...prev.reprimands],
      logs: appendLog(prev, `Выдал ${repObj.type.toLowerCase()} выговор (${t.ms ? fmtDuration(t.ms) : 'без таймера'})`, nick)
    }));
    setNewRep({ helperId: '', customNick: '', type: 'Строгий', reason: '', timer: { ...DEFAULT_TIMER } });
    setShowAddRepModal(false);
    showToast(t.ms ? `Выговор выдан: ${fmtDuration(t.ms)}` : 'Бессрочный выговор выдан');
  };

  const handleApplyTimerEdit = () => {
    if (!timerEdit) return;
    const t = resolveTimer(timerEdit.tm);
    if (!t.ok) {
      showToast('Укажите корректное время таймера', 'error');
      return;
    }
    const rep = timerEdit.rep;
    const now = Date.now();
    setData((prev) => ({
      ...prev,
      reprimands: prev.reprimands.map((r) =>
        r.id === rep.id
          ? { ...r, issuedAt: t.ms ? now : r.issuedAt, expiresAt: t.ms ? now + t.ms : null, durationMs: t.ms }
          : r
      ),
      logs: appendLog(prev, t.ms ? `Изменил таймер выговора (${fmtDuration(t.ms)})` : 'Убрал таймер выговора', rep.helperNickname)
    }));
    setTimerEdit(null);
    showToast(t.ms ? `Таймер обновлён: ${fmtDuration(t.ms)}` : 'Таймер убран');
  };

  const handleRemoveReprimand = (rep) => {
    setData((prev) => ({
      ...prev,
      reprimands: prev.reprimands.map((r) =>
        r.id === rep.id ? { ...r, status: 'removed', removedAt: Date.now() } : r
      ),
      logs: appendLog(prev, `Снял ${rep.type.toLowerCase()} выговор`, rep.helperNickname)
    }));
    showToast(`Выговор снят с ${rep.helperNickname}`);
  };

  const handleSimulateExpire = (repId) => {
    setData((prev) => ({
      ...prev,
      reprimands: prev.reprimands.map((r) =>
        r.id === repId ? { ...r, expiresAt: Date.now() - 3000 } : r
      )
    }));
    showToast('Срок выговора переведён в истёкший');
  };

  const handleAppDecision = async (appItem, status, roleKey = 'watcher') => {
    try {
      await api(`/api/users/${appItem.id}/decision`, {
        method: 'POST',
        body: JSON.stringify({ status, roleKey })
      });
      await loadUsers();
      setData((prev) => ({
        ...prev,
        logs: appendLog(
          prev,
          status === 'approved'
            ? `Одобрил доступ (${ROLE_DEFINITIONS[roleKey]?.shortLabel})`
            : 'Отклонил заявку на доступ',
          appItem.nickname
        )
      }));
      showToast(
        status === 'approved'
          ? `Одобрено: ${appItem.nickname} (${ROLE_DEFINITIONS[roleKey]?.shortLabel})`
          : `Заявка ${appItem.nickname} отклонена`
      );
    } catch (err) {
      showToast(errText(err.message), 'error');
    }
  };

  const handleChangeStaffRole = async (userId, newRoleKey) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.roleKey === newRoleKey) return;
    try {
      await api(`/api/users/${userId}/role`, { method: 'POST', body: JSON.stringify({ roleKey: newRoleKey }) });
      await loadUsers();
      setData((prev) => ({
        ...prev,
        logs: appendLog(prev, `Изменил роль на «${ROLE_DEFINITIONS[newRoleKey]?.label}»`, target.nickname)
      }));
      showToast(`Роль для ${target.nickname} обновлена`);
    } catch (err) {
      showToast(errText(err.message), 'error');
    }
  };

  const handleRevokeStaff = async (appItem) => {
    try {
      await api(`/api/users/${appItem.id}`, { method: 'DELETE' });
      await loadUsers();
      setData((prev) => ({ ...prev, logs: appendLog(prev, 'Забрал доступ в портал', appItem.nickname) }));
      showToast(`Доступ для ${appItem.nickname} закрыт`);
    } catch (err) {
      showToast(errText(err.message), 'error');
    }
  };

  // ---- запросы подтверждения для опасных действий ----
  const requestDeleteHelper = (helper) =>
    ask({
      title: `Удалить ${helper.nickname}?`,
      text: 'Хелпер исчезнет из состава вместе с досье и заметками. Вернуть можно через «Откатить» в журнале (вкладка «Логи»).',
      confirmLabel: 'Удалить',
      onConfirm: () => handleDeleteHelper(helper)
    });
  const requestDeleteNote = (helperId, noteId) =>
    ask({
      title: 'Удалить заметку?',
      text: 'Заметка пропадёт из досье навсегда.',
      confirmLabel: 'Удалить',
      onConfirm: () => handleDeleteNote(helperId, noteId)
    });
  const requestRemoveReprimand = (rep) =>
    ask({
      title: `Снять выговор с ${rep.helperNickname}?`,
      text: 'Выговор уйдёт из активных, запись останется в журнале.',
      confirmLabel: 'Снять выговор',
      danger: false,
      onConfirm: () => handleRemoveReprimand(rep)
    });
  const requestExpireReprimand = (rep) =>
    ask({
      title: 'Завершить срок выговора?',
      text: `Таймер ${rep.helperNickname} сразу станет истёкшим.`,
      confirmLabel: 'Завершить',
      danger: false,
      onConfirm: () => handleSimulateExpire(rep.id)
    });
  const requestPromote = (helper) =>
    ask({
      title: `Повысить ${helper.nickname}?`,
      text: nextRankOf(helper.rank)
        ? `Ранг станет «${nextRankOf(helper.rank)}», таймер начнётся заново.`
        : 'Это высший ранг.',
      confirmLabel: 'Повысить',
      danger: false,
      onConfirm: () => handlePromoteHelper(helper)
    });
  const requestRevokeStaff = (staff) =>
    ask({
      title: `Забрать доступ у ${staff.nickname}?`,
      text: 'Человек потеряет доступ к порталу. Войти снова он сможет только по новой заявке.',
      confirmLabel: 'Забрать доступ',
      onConfirm: () => handleRevokeStaff(staff)
    });
  const requestRejectApp = (appItem) =>
    ask({
      title: `Отклонить заявку ${appItem.nickname}?`,
      text: 'Человек получит сообщение в Telegram.',
      confirmLabel: 'Отклонить',
      onConfirm: () => handleAppDecision(appItem, 'rejected')
    });

  const handleExportXlsx = async () => {
    try {
      const r = await fetch(`/api/export.xlsx?tz=${new Date().getTimezoneOffset()}`, {
        cache: 'no-store',
        headers: AUTH_TOKEN ? { Authorization: `Bearer ${AUTH_TOKEN}` } : {}
      });
      if (!r.ok) throw new Error(String(r.status));
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = `helper-hub-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast('Excel-таблица скачана');
    } catch {
      showToast('Не удалось собрать Excel — попробуйте ещё раз', 'error');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `helper-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON-бэкап скачан');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.helpers && parsed.reprimands) {
          ask({
            title: 'Заменить текущую базу?',
            text: `Все данные на сайте будут заменены содержимым файла (хелперов: ${parsed.helpers.length}). Лучше сначала сделать экспорт.`,
            confirmLabel: 'Заменить',
            onConfirm: () => {
              setData({ ...createInitialState(), ...parsed });
              showToast('База успешно импортирована');
            }
          });
        } else {
          showToast('Некорректный файл', 'error');
        }
      } catch {
        showToast('Ошибка чтения JSON', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const [logFilter, setLogFilter] = useState('all');
  const logCounts = useMemo(() => {
    const c = { all: (data.logs || []).length };
    Object.keys(LOG_CATS).forEach((k) => (c[k] = 0));
    (data.logs || []).forEach((l) => {
      c[logCategory(l)] += 1;
    });
    return c;
  }, [data.logs]);
  const visibleLogs = useMemo(
    () => (data.logs || []).filter((l) => logFilter === 'all' || logCategory(l) === logFilter),
    [data.logs, logFilter]
  );

  useEffect(() => {
    if (activeTab === 'notes_logs' && session && (session.roleKey === 'head' || session.roleKey === 'supreme')) {
      loadLoginLog();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, session?.id]);

  // откатить можно только самое последнее действие со снимком (иначе потеряются более поздние)
  const undoableId = useMemo(() => (data.logs || []).find((l) => l.before && !l.undone)?.id || null, [data.logs]);

  const handleUndo = (log) => {
    if (!log?.before) return;
    setData((prev) => {
      const logs = appendLog(prev, `Откатил действие «${log.action}»`, log.target).map((l) =>
        l.id === log.id ? { ...l, before: undefined, undone: true } : l
      );
      return { ...prev, helpers: log.before.helpers, reprimands: log.before.reprimands, logs };
    });
    showToast('Действие отменено');
  };
  const requestUndo = (log) =>
    ask({
      title: 'Откатить действие?',
      text: `«${log.action}: ${log.target}» будет отменено, состав и выговоры вернутся к состоянию до него. Откат сам попадёт в журнал, его можно отменить так же.`,
      confirmLabel: 'Откатить',
      danger: false,
      onConfirm: () => handleUndo(log)
    });

  const handleDownloadLogs = () => {
    const text = visibleLogs
      .map((l) => `[${logTime(l.timestamp)}] [${LOG_CATS[logCategory(l)]}] ${l.actor} ${l.action}: ${l.target}`)
      .join('\n');
    const blob = new Blob([text || 'Журнал пуст'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `helper-hub-log-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Журнал скачан');
  };

  const handleClearLogs = () =>
    ask({
      title: 'Очистить весь журнал?',
      text: 'Все записи будут удалены без возможности восстановления.',
      confirmLabel: 'Очистить',
      onConfirm: () => {
        setData((prev) => ({ ...prev, logs: [] }));
        setLogFilter('all');
        showToast('Журнал очищен');
      }
    });

  const copyCommand = (cmd) => {
    navigator.clipboard?.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(''), 2000);
  };

  // ==========================================================================
  // 7. ЭКРАН ВХОДА (ЧИСТЫЙ, БЕЗ ЛИШНИХ ПОДТЕКСТОВ)
  // ==========================================================================
  if (!session) {
    const botUrl = loginLink ? loginLink.split('?')[0] : 'https://t.me/helperhubregion_bot';
    const steps = [
      { n: 1, title: 'Введите ник', text: 'Panic, Lana, Temich — как вас знают в администрации.', icon: Icons.Edit },
      { n: 2, title: 'Откройте Telegram', text: 'Бот узнает вас по ссылке и заберёт аватарку.', icon: Icons.Telegram },
      { n: 3, title: 'Готово', text: 'Сайт откроется сам, как только вход подтверждён.', icon: Icons.CheckMark }
    ];
    const inputCls =
      'w-full px-5 py-3.5 rounded-full bg-black/40 border border-white/10 focus:border-white/40 focus:outline-none text-sm text-white placeholder:text-zinc-600 transition';
    const pillBtn =
      'w-full py-3.5 rounded-full bg-white hover:bg-zinc-200 text-black font-black text-xs sm:text-sm tracking-wide transition-all cursor-pointer inline-flex items-center justify-center gap-2.5 disabled:opacity-60 disabled:cursor-wait';
    const ghostBtn =
      'w-full py-3 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-extrabold text-xs transition cursor-pointer inline-flex items-center justify-center gap-2';

    return (
      <div className="min-h-screen text-white relative flex flex-col p-4 sm:p-8 font-sans selection:bg-white selection:text-black">
        <header className="relative z-10 max-w-6xl w-full mx-auto">
          <div className="hh-pill inline-flex items-center gap-3 rounded-full pl-2 pr-5 h-12">
            <span className="w-8 h-8 rounded-full bg-white/[0.07] border border-white/10 flex items-center justify-center overflow-hidden">
              <Icons.LogoMark />
            </span>
            <span className="font-black tracking-wider text-sm uppercase">HELPER HUB</span>
          </div>
        </header>

        <div className="relative z-10 max-w-6xl w-full mx-auto my-auto py-10 grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-center">
          <section className="hidden lg:block space-y-9 anim-in">
            <div className="grid gap-3.5">
              {steps.map((st) => (
                <div key={st.n} className="hh-step flex items-center gap-4 p-4 pr-6">
                  <span className="hh-step-num">{st.n}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Шаг {st.n}</div>
                    <div className="text-base font-black text-white leading-tight mt-0.5">{st.title}</div>
                    <div className="text-xs text-zinc-400 mt-1 leading-relaxed">{st.text}</div>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-zinc-200 shrink-0">
                    <st.icon className="w-5 h-5" />
                  </span>
                </div>
              ))}
            </div>
          </section>

          <main className="w-full max-w-md mx-auto lg:mx-0 lg:ml-auto">
            <div className="hh-glass hh-login-card p-6 sm:p-8 anim-pop">
              {/* ---- вход: ник + кнопка Telegram ---- */}
              {(loginPhase === 'idle' || loginPhase === 'starting') && (
                <form onSubmit={startTelegramLogin} className="space-y-5">
                  <div className="text-center space-y-3">
                    <span className="mx-auto w-16 h-16 rounded-3xl bg-white/[0.07] border border-white/12 flex items-center justify-center text-white">
                      <Icons.Telegram className="w-8 h-8" />
                    </span>
                    <h2 className="text-xl font-black">Вход через Telegram</h2>
                  </div>

                  <div className="space-y-2">
                    <input
                      type="text"
                      maxLength={24}
                      placeholder="Ваш ник, например Panic"
                      value={loginNick}
                      onChange={(e) => {
                        setLoginNick(e.target.value);
                        setLoginError('');
                      }}
                      className={inputCls}
                    />
                    <p className="text-[11px] text-zinc-500 px-3 leading-relaxed">
                      Впервые на сайте — введите ник. Уже входили раньше — оставьте поле пустым.
                    </p>
                    {loginError && <p className="text-xs text-[#ef4444] px-3 font-bold">{loginError}</p>}
                  </div>

                  <button type="submit" disabled={loginPhase === 'starting'} className={pillBtn}>
                    {loginPhase === 'starting' ? (
                      <Icons.Spinner className="w-4 h-4" />
                    ) : (
                      <Icons.Telegram className="w-4 h-4" />
                    )}
                    Войти через Telegram
                  </button>
                </form>
              )}

              {/* ---- ждём подтверждения в боте ---- */}
              {loginPhase === 'wait' && (
                <div className="space-y-5 text-center">
                  <span className="mx-auto w-16 h-16 rounded-3xl bg-white/[0.07] border border-white/12 flex items-center justify-center text-white">
                    <Icons.Spinner className="w-7 h-7" />
                  </span>
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-black">Ждём Telegram</h2>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Нажмите «Start» в боте — сайт откроется автоматически.
                    </p>
                  </div>
                  <a href={loginLink} target="_blank" rel="noreferrer" className={pillBtn}>
                    <Icons.Telegram className="w-4 h-4" />
                    Открыть Telegram
                  </a>
                  <button type="button" onClick={() => resetLogin()} className={ghostBtn}>
                    Отмена
                  </button>
                  {loginError && <p className="text-xs text-[#ef4444] font-bold">{loginError}</p>}
                </div>
              )}

              {/* ---- бот узнал человека: просим ник ---- */}
              {loginPhase === 'need_nick' && (
                <form onSubmit={submitLoginNick} className="space-y-5 text-center">
                  <Avatar user={{ avatar: loginAvatar, nickname: loginName || loginNick }} size="xl" className="mx-auto" />
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-black">{loginName ? `Привет, ${loginName}!` : 'Привет!'}</h2>
                    <p className="text-xs text-zinc-400">Аватарка получена. Осталось выбрать ник на сайте.</p>
                  </div>
                  <div className="space-y-2 text-left">
                    <input
                      autoFocus
                      type="text"
                      required
                      maxLength={24}
                      placeholder="Panic, Lana, Temich…"
                      value={loginNick}
                      onChange={(e) => {
                        setLoginNick(e.target.value);
                        setLoginError('');
                      }}
                      className={inputCls}
                    />
                    {loginError && <p className="text-xs text-[#ef4444] px-3 font-bold">{loginError}</p>}
                  </div>
                  <button type="submit" disabled={nickBusy || loginNick.trim().length < 2} className={pillBtn}>
                    {nickBusy ? <Icons.Spinner className="w-4 h-4" /> : <Icons.ArrowRight className="w-4 h-4" />}
                    Продолжить
                  </button>
                </form>
              )}

              {/* ---- заявка ждёт одобрения ---- */}
              {loginPhase === 'pending' && (
                <div className="space-y-5 text-center">
                  <Avatar user={{ avatar: loginAvatar, nickname: loginName }} size="xl" className="mx-auto" />
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-black">Заявка отправлена</h2>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      <strong className="text-white">{loginName}</strong>, ждём одобрения. Окно обновится само, а бот
                      напишет вам в Telegram.
                    </p>
                  </div>
                  <a href={botUrl} target="_blank" rel="noreferrer" className={pillBtn}>
                    <Icons.Telegram className="w-4 h-4" />
                    Перейти в Telegram
                  </a>
                  <button type="button" onClick={() => resetLogin()} className={ghostBtn}>
                    Назад
                  </button>
                </div>
              )}

              {/* ---- заявка отклонена ---- */}
              {loginPhase === 'rejected' && (
                <div className="space-y-5 text-center">
                  <span className="mx-auto w-16 h-16 rounded-3xl bg-[#ef4444]/12 border border-[#ef4444]/30 text-[#ef4444] flex items-center justify-center">
                    <Icons.CloseCross className="w-7 h-7" />
                  </span>
                  <div className="space-y-1.5">
                    <h2 className="text-xl font-black">Заявка отклонена</h2>
                    <p className="text-xs text-zinc-400">Обратитесь к главному следящему за хелперами.</p>
                  </div>
                  <button type="button" onClick={() => resetLogin(false)} className={ghostBtn}>
                    Назад
                  </button>
                </div>
              )}
            </div>
          </main>
        </div>

        {toast && (
          <div className="anim-toast fixed bottom-5 right-5 z-50 hh-pill text-white px-5 py-3 rounded-full flex items-center gap-2.5 text-xs">
            <span className={`w-2 h-2 rounded-full ${toast.variant === 'error' ? 'bg-[#ef4444]' : 'bg-emerald-400'}`} />
            {toast.text}
          </div>
        )}
      </div>
    );
  }

  // ==========================================================================
  // 8. ОСНОВНОЙ ПОРТАЛ (БЕЗ ПОДТЕКСТОВ, С КАЛЕНДАРЁМ И УДАЛЕНИЕМ)
  // ==========================================================================
  const navGroups = [
    {
      heading: 'ОСНОВНОЕ',
      items: [
        { id: 'dashboard', label: 'Главная', icon: Icons.HomeGrid },
        { id: 'roster', label: 'Состав хелперов', icon: Icons.TeamRoster },
        {
          id: 'reprimands',
          label: 'Сроки выговоров',
          icon: Icons.ReprimandShield,
          badge: expiredReprimands.length > 0 ? expiredReprimands.length : null,
          alert: true
        },
        {
          id: 'promotions',
          label: 'Повышения',
          icon: Icons.PromoUp,
          badge: readyToPromote.length > 0 ? readyToPromote.length : null,
          alert: false
        }
      ]
    },
    {
      heading: 'УПРАВЛЕНИЕ',
      items: [
        { id: 'admins', label: 'Состав администрации', icon: Icons.AdminTeam },
        {
          id: 'access',
          label: 'Заявки и роли',
          icon: Icons.AccessGate,
          badge: pendingApps.length > 0 ? pendingApps.length : null,
          alert: true
        },
        { id: 'notes_logs', label: 'Заметки и логи', icon: Icons.NotesFeed }
      ]
    }
  ];

  const activeTitle =
    navGroups.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label || 'Главная';

  const filteredHelpers = data.helpers.filter(
    (h) =>
      h.nickname.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.rank.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Только Хелпер и Мл. Адм с кастомными иконками
  const helperRankOptions = [
    { value: 'Хелпер', label: 'Хелпер', icon: Icons.HelperBadge },
    { value: 'Мл. Адм', label: 'Мл. Адм', icon: Icons.JuniorAdmin },
    { value: 'Администратор', label: 'Администратор', icon: Icons.AdminShield }
  ];

  const reprimandHelperOptions = [
    { value: '', label: 'Выбрать из состава или указать ник ниже', icon: Icons.TeamRoster },
    ...data.helpers.map((h) => ({
      value: h.id,
      label: `${h.nickname} (${h.rank})`,
      icon: rankIcon(h.rank)
    }))
  ];

  const reprimandTypeOptions = [
    { value: 'Строгий', label: 'Строгий выговор', icon: Icons.ReprimandShield },
    { value: 'Устный', label: 'Устный выговор', icon: Icons.BellAlert }
  ];

  const staffRoleOptions = [
    { value: 'watcher', label: 'Следящий за хелперами', icon: Icons.TeamRoster },
    { value: 'head', label: 'Главный следящий за хелперами', icon: Icons.CrownWatcher },
    ...(isSupreme
      ? [{ value: 'supreme', label: 'Следящий за происходящим', icon: Icons.EyeSupreme }]
      : [])
  ];

  return (
    <div className="min-h-screen text-white flex relative font-sans selection:bg-[#ef4444] selection:text-white">

      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-xs z-30 xl:hidden"
        />
      )}

      {/* ЛЕВЫЙ САЙДБАР */}
      <aside
        className={`fixed xl:hidden top-0 left-0 h-screen w-[268px] bg-[#0c0c0f]/95 backdrop-blur-md border-r border-[#222227] z-40 flex flex-col justify-between transition-transform duration-300 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 overflow-y-auto">
          <div className="flex items-center justify-between mb-8 px-1.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#141418] border border-[#222227] flex items-center justify-center">
                <Icons.LogoMark />
              </div>
              <span className="font-black tracking-wider text-[15px] uppercase text-white">
                HELPER HUB
              </span>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-zinc-400 hover:text-white p-1 cursor-pointer"
            >
              <Icons.CloseCross className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-5">
            {navGroups.map((group, gi) => (
              <div key={group.heading}>
                {gi > 0 && <div className="h-px bg-[#222227] mx-2 mb-5" />}
                <nav className="space-y-1">
                  {group.items.map((item) => {
                    const IconComp = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                          isActive
                            ? 'bg-white text-black font-extrabold shadow-[0_0_20px_rgba(255,255,255,0.16)]'
                            : 'text-zinc-400 hover:text-white hover:bg-white/[0.04] font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <IconComp className="w-4 h-4" />
                          {item.label}
                        </span>

                        {item.badge && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              isActive
                                ? 'bg-black text-white'
                                : item.alert
                                ? 'bg-[#ef4444] text-white'
                                : 'bg-emerald-500 text-black'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* Нижняя карточка профиля */}
        <div className="p-4 border-t border-[#222227] bg-[#09090b]/90 space-y-3">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-white/[0.05] border border-white/10">
            <span className="flex items-center gap-2.5 min-w-0">
              <Avatar user={session} size="sm" />
              <span className="text-xs font-extrabold text-zinc-200 truncate">{session.nickname}</span>
            </span>
            <button
              onClick={requestLogout}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-[#ef4444] hover:bg-white/[0.05] transition cursor-pointer shrink-0"
            >
              <Icons.LogoutDoor className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ПРАВАЯ РАБОЧАЯ ОБЛАСТЬ */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Верхняя шапка — без дублирования "HELPER HUB •" */}
        <header className="sticky top-0 z-20 px-3 sm:px-6 pt-3">
          <div className="hh-pill max-w-6xl mx-auto h-14 rounded-full pl-3 pr-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="xl:hidden p-2 rounded-full bg-white/[0.06] hover:bg-white/10 text-zinc-200 cursor-pointer"
              >
                <Icons.HomeGrid className="w-4 h-4" />
              </button>
              <span className="w-8 h-8 rounded-full bg-white/[0.07] border border-white/10 flex items-center justify-center shrink-0">
                <Icons.LogoMark />
              </span>
              <span className="xl:hidden text-xs font-black uppercase tracking-wider truncate">{activeTitle}</span>
              <span className="hidden xl:block font-black tracking-wider text-sm uppercase">HELPER HUB</span>
            </div>

            <nav className="hidden xl:flex items-center gap-1">
              {navGroups.flatMap((g) => g.items).map((item) => {
                const isActive = activeTab === item.id;
                const short = { dashboard: 'Главная', roster: 'Состав', reprimands: 'Выговоры', promotions: 'Повышения', access: 'Заявки', notes_logs: 'Логи', admins: 'Администрация' }[item.id] || item.label;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3.5 py-2 rounded-full text-[12px] font-extrabold flex items-center gap-2 cursor-pointer ${
                      isActive ? 'bg-white text-black' : 'text-zinc-400 hover:text-white hover:bg-white/[0.07]'
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {short}
                    {item.badge && (
                      <span className={`px-1.5 rounded-full text-[10px] font-black ${isActive ? 'bg-black text-white' : item.alert ? 'bg-[#ef4444] text-white' : 'bg-emerald-500 text-black'}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 pl-1 pr-3.5 py-1 rounded-full bg-white/[0.06] border border-white/10">
                <Avatar user={session} size="sm" />
                <span className="text-xs font-extrabold max-w-[110px] truncate">{session.nickname}</span>
              </div>
              <span
                className="flex items-center px-1.5"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    syncStatus === 'saved' ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : syncStatus === 'offline' ? 'bg-[#ef4444] shadow-[0_0_10px_#ef4444]' : 'bg-amber-400 animate-pulse'
                  }`}
                />
              </span>
              <button
                onClick={() => setShowCloudflareModal(true)}
                className="p-2.5 rounded-full bg-white/[0.06] hover:bg-white/10 text-zinc-200 cursor-pointer"
              >
                <Icons.CloudDeploy className="w-4 h-4" />
              </button>
              <div className="flex items-center rounded-full bg-white/[0.06] border border-white/10">
                <button
                  onClick={requestLogout}
                  className="p-2.5 rounded-full hover:bg-white/10 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <Icons.LogoutDoor className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </header>

        <main key={activeTab} className="anim-in flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 space-y-6">
          {/* ============================================================== */}
          {/* ВКЛАДКА: ГЛАВНАЯ (БЕЗ ПОДТЕКСТОВ В КАРТОЧКАХ)                  */}
          {/* ============================================================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <section className="hh-hero relative overflow-hidden rounded-[22px] grid lg:grid-cols-2 gap-10 items-center px-6 sm:px-12 py-12 sm:py-14">
                <div className="relative z-10">
                  <h1 className="hh-wordmark">
                    HELPER<br />
                    <em>HUB</em>
                  </h1>
                  <div className="flex flex-wrap gap-3 mt-9">
                    <button
                      onClick={() => {
                        setActiveTab('reprimands');
                        setShowAddRepModal(true);
                      }}
                      className="px-6 py-3.5 inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-black font-black text-xs cursor-pointer"
                    >
                      <Icons.ReprimandShield className="w-4 h-4" />
                      Выдать выговор
                    </button>
                    <button
                      onClick={() => setActiveTab('roster')}
                      className="px-6 py-3.5 rounded-full inline-flex items-center gap-2 bg-white/[0.06] hover:bg-white/10 border border-white/15 text-white font-black text-xs cursor-pointer"
                    >
                      <Icons.TeamRoster className="w-4 h-4" />
                      Состав
                    </button>
                  </div>
                </div>
                <HeroWidgets helpers={data.helpers.length} active={activeReprimands.length} ready={readyToPromote.length} logs={data.logs} />
              </section>

              {/* Статистика в 4 карточки */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  onClick={() => setActiveTab('roster')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Всего хелперов
                    </span>
                    <Icons.TeamRoster className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="text-3xl font-black text-white mt-2">{data.helpers.length}</div>
                </div>

                <div
                  onClick={() => setActiveTab('reprimands')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Активные выговоры
                    </span>
                    <Icons.ReprimandShield className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="text-3xl font-black text-white mt-2">
                    {activeReprimands.length}
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('promotions')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Готовы к повышению
                    </span>
                    <Icons.PromoUp className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-3xl font-black text-white mt-2">
                    {readyToPromote.length}
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('access')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                      Заявки на доступ
                    </span>
                    <Icons.AccessGate className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="text-3xl font-black text-white mt-2">{pendingApps.length}</div>
                </div>
              </section>

              {/* Срочные напоминания по таймерам */}
              {(expiredReprimands.length > 0 || readyToPromote.length > 0) && (
                <section className="rounded-[18px] bg-[#111114]/95 border border-[#ef4444]/45 p-5 space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#ef4444]">
                    <Icons.BellAlert className="w-4 h-4" />
                    Срочные напоминания ({expiredReprimands.length + readyToPromote.length})
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {expiredReprimands.map((rep) => (
                      <div
                        key={rep.id}
                        className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#181113] border border-[#ef4444]/40"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-wider text-[#ef4444]">
                            СРОК ИСТЁК — СНЯТЬ ВЫГОВОР
                          </div>
                          <div className="text-sm font-extrabold text-white truncate mt-0.5">
                            {rep.helperNickname}{' '}
                            <span className="text-xs font-normal text-zinc-400">({rep.type})</span>
                          </div>
                        </div>
                        <button
                          onClick={() => requestRemoveReprimand(rep)}
                          className="shrink-0 px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 bg-[#ef4444] hover:bg-red-500 text-white text-xs font-extrabold transition cursor-pointer"
                        >
                          <Icons.CheckMark className="w-3.5 h-3.5" />
                          Снять
                        </button>
                      </div>
                    ))}

                    {readyToPromote.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#101914] border border-emerald-500/40"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                            ПОРА ПОВЫШАТЬ
                          </div>
                          <div className="text-sm font-extrabold text-white truncate mt-0.5">
                            {h.nickname}{' '}
                            <span className="text-xs font-normal text-zinc-400">({h.rank})</span>
                          </div>
                        </div>
                        <button
                          onClick={() => requestPromote(h)}
                          className="shrink-0 px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold transition cursor-pointer"
                        >
                          <Icons.PromoUp className="w-3.5 h-3.5" />
                          Повысить
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Основные карточки разделов (без лишних подтекстов) */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div
                  onClick={() => setActiveTab('reprimands')}
                  className="group bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-6 flex flex-col justify-between min-h-[155px] transition cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#18181d] border border-[#222227] flex items-center justify-center text-zinc-300 group-hover:text-white transition">
                      <Icons.ReprimandShield className="w-5 h-5" />
                    </div>
                    {expiredReprimands.length > 0 && (
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-[#ef4444] text-white animate-pulse">
                        СНЯТЬ: {expiredReprimands.length}
                      </span>
                    )}
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">Сроки выговоров</h3>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('promotions')}
                  className="group bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-6 flex flex-col justify-between min-h-[155px] transition cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#18181d] border border-[#222227] flex items-center justify-center text-zinc-300 group-hover:text-white transition">
                      <Icons.PromoUp className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">Система повышения</h3>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('roster')}
                  className="group bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-6 flex flex-col justify-between min-h-[155px] transition cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#18181d] border border-[#222227] flex items-center justify-center text-zinc-300 group-hover:text-white transition">
                      <Icons.TeamRoster className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">Состав и заметки</h3>
                  </div>
                </div>
              </section>

              {/* Нижний ряд быстрых действий (без подтекстов) */}
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div
                  onClick={() => {
                    setActiveTab('reprimands');
                    setShowAddRepModal(true);
                  }}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex items-center gap-3.5 transition cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-white text-black flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.2)] shrink-0">
                    <Icons.PlusBolt className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-extrabold text-white">Выдать выговор</h4>
                </div>

                <div
                  onClick={() => setActiveTab('access')}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#18181d] border border-[#222227] text-zinc-300 flex items-center justify-center shrink-0">
                      <Icons.AccessGate className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-extrabold text-white">Заявки и роли</h4>
                  </div>
                  {pendingApps.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#ef4444] text-white text-[10px] font-black">
                      +{pendingApps.length}
                    </span>
                  )}
                </div>

                <div
                  onClick={() => {
                    setActiveTab('roster');
                    setShowAddHelperModal(true);
                  }}
                  className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex items-center gap-3.5 transition cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#18181d] border border-[#222227] text-zinc-300 flex items-center justify-center shrink-0">
                    <Icons.CrownWatcher className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-extrabold text-white">Добавить хелпера</h4>
                </div>
              </section>

              {/* Живые панели: ранги, ближайшие повышения, выговоры */}
              <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">Ступени рангов</h3>
                    <Icons.PromoUp className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="space-y-3.5">
                    {rankStats.map(({ rank, count }) => {
                      const RIcon = rankIcon(rank);
                      const share = data.helpers.length ? Math.round((count / data.helpers.length) * 100) : 0;
                      return (
                        <div key={rank} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-2 font-bold text-zinc-200">
                              <RIcon className="w-4 h-4 text-[#ef4444]" />
                              {rank}
                            </span>
                            <span className="font-black text-white">{count}</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#09090b] overflow-hidden">
                            <div className="h-full rounded-full bg-white transition-all duration-700" style={{ width: `${Math.max(share, count ? 6 : 0)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    Хелпер → Мл. Адм → Администратор. Повышения — на вкладке «Повышения».
                  </p>
                </div>

                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">Ближайшие повышения</h3>
                    <Icons.ClockTimer className="w-4 h-4 text-zinc-500" />
                  </div>
                  {upcomingPromos.length === 0 ? (
                    <p className="text-xs text-zinc-500 leading-relaxed py-4">
                      Добавьте хелперов в состав — здесь появятся те, кому скоро пора расти в ранге.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {upcomingPromos.map(({ h, left }) => (
                        <div
                          key={h.id}
                          onClick={() => setSelectedHelperId(h.id)}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[#09090b] hover:bg-[#15151a] border border-[#222227] cursor-pointer transition"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">{h.nickname}</div>
                            <div className="text-[10px] text-zinc-500">{h.rank}</div>
                          </div>
                          <span className={`shrink-0 font-mono text-[11px] font-bold ${left === 0 ? 'text-emerald-400' : 'text-zinc-300'}`}>
                            {left === 0 ? 'пора' : fmtShort(left)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">Выговоры по срокам</h3>
                    <Icons.ReprimandShield className="w-4 h-4 text-zinc-500" />
                  </div>
                  {soonReprimands.length === 0 ? (
                    <p className="text-xs text-zinc-500 leading-relaxed py-4">
                      Активных выговоров с таймером нет — всё спокойно. Когда появится, увидите, сколько ему осталось.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {soonReprimands.map((r) => {
                        const left = r.expiresAt - nowTs;
                        return (
                          <div key={r.id} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-[#09090b] border border-[#222227]">
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-white truncate">{r.helperNickname}</div>
                              <div className="text-[10px] text-zinc-500">{r.type}</div>
                            </div>
                            <span className={`shrink-0 font-mono text-[11px] font-bold ${left <= 0 ? 'text-[#ef4444]' : 'text-zinc-300'}`}>
                              {left <= 0 ? 'снять' : fmtShort(left)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              {/* Команда и последние действия */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">Команда портала · {approvedWatchers.length}</h3>
                    <button onClick={() => setActiveTab('admins')} className="text-[11px] font-bold text-zinc-400 hover:text-white cursor-pointer">
                      Все
                    </button>
                  </div>
                  {approvedWatchers.length === 0 ? (
                    <p className="text-xs text-zinc-500 py-4">Здесь появятся следящие после входа через Telegram.</p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {approvedWatchers.slice(0, 6).map((u) => {
                        const rd = ROLE_DEFINITIONS[u.roleKey] || ROLE_DEFINITIONS.watcher;
                        return (
                          <div key={u.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#09090b] border border-[#222227] min-w-0">
                            <Avatar user={u} size="md" />
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-white truncate">{u.nickname}</div>
                              <div className="text-[10px] text-zinc-500 truncate">{rd.shortLabel}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">Последние действия</h3>
                    <button onClick={() => setActiveTab('notes_logs')} className="text-[11px] font-bold text-zinc-400 hover:text-white cursor-pointer">
                      Весь журнал
                    </button>
                  </div>
                  {(data.logs || []).length === 0 ? (
                    <p className="text-xs text-zinc-500 py-4">Журнал пока пуст — любое действие следящих будет записано сюда.</p>
                  ) : (
                    <div className="divide-y divide-[#222227]">
                      {data.logs.slice(0, 6).map((l) => (
                        <div key={l.id} className="py-2 flex items-center gap-3 text-xs">
                          <span className="text-[10px] text-zinc-500 shrink-0 w-20">{logTime(l.timestamp)}</span>
                          <div className="min-w-0 truncate">
                            <span className="font-black text-white">{l.actor}</span>{' '}
                            <span className="text-zinc-400">{l.action}:</span>{' '}
                            <span className="font-bold text-zinc-200">{l.target}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: СОСТАВ ХЕЛПЕРОВ (С КНОПКОЙ УДАЛЕНИЯ НА КАРТОЧКЕ)      */}
          {/* ============================================================== */}
          {activeTab === 'roster' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <PageTitle icon={Icons.TeamRoster}>Состав хелперов</PageTitle>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Icons.SearchLens className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Поиск по нику или рангу..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-xs text-white placeholder-zinc-600"
                    />
                  </div>
                  {isHeadOrAbove && (
                    <button
                      onClick={handleExportXlsx}
                      className="px-4 py-2.5 rounded-xl bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-white font-extrabold text-xs flex items-center gap-2 transition cursor-pointer"
                    >
                      <Icons.Download className="w-4 h-4" />
                      Excel
                    </button>
                  )}
                  <button
                    onClick={() => setShowAddHelperModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs flex items-center gap-2 transition cursor-pointer"
                  >
                    <Icons.PlusBolt className="w-4 h-4" />
                    Добавить хелпера
                  </button>
                </div>
              </div>

              {filteredHelpers.length === 0 ? (
                <EmptyState
                  title={searchQuery ? 'Ничего не найдено' : 'В составе пока никого нет'}
                  hint={searchQuery ? 'Попробуйте изменить запрос поиска.' : 'Добавьте первого хелпера, и он появится здесь.'}
                  action={searchQuery ? null : { label: '+ Добавить хелпера', onClick: () => setShowAddHelperModal(true) }}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredHelpers.map((helper) => {
                    const daysOnPost = Math.max(0, Math.floor((nowTs - helper.hiredAt) / DAY_MS));
                    const msSincePromo = Math.max(0, nowTs - helper.lastPromotedAt);
                    const isMax = isMaxRank(helper.rank);
                    const isPromoReady = !isMax && msSincePromo >= 7 * DAY_MS;
                    const pct = Math.min(100, Math.round((msSincePromo / (7 * DAY_MS)) * 100));
                    const helperReps = activeReprimands.filter(
                      (r) =>
                        r.helperId === helper.id ||
                        r.helperNickname.toLowerCase() === helper.nickname.toLowerCase()
                    );
                    const latestNote = helper.notes?.[0];
                    const RankIcon = rankIcon(helper.rank);

                    return (
                      <div
                        key={helper.id}
                        onClick={() => setSelectedHelperId(helper.id)}
                        className="group bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex flex-col justify-between gap-4 transition cursor-pointer"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-extrabold text-white group-hover:text-[#ef4444] transition">
                                  {helper.nickname}
                                </h3>
                              </div>
                              <div className="mt-1.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#18181d] border border-[#222227] text-[11px] font-bold text-zinc-300">
                                  <RankIcon className="w-3.5 h-3.5 text-[#ef4444]" />
                                  {helper.rank}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-2">
                                <Icons.CalendarEvent className="w-3.5 h-3.5 text-zinc-500" />
                                <span>
                                  Постановлен: {formatDateShort(helper.hiredAt)} ({daysOnPost} дн.)
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {isPromoReady && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-extrabold uppercase">
                                  Готов
                                </span>
                              )}
                              {helperReps.length > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-[#ef4444]/15 border border-[#ef4444]/30 text-[#ef4444] text-[10px] font-extrabold uppercase">
                                  Выг: {helperReps.length}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  requestDeleteHelper(helper);
                                }}
                                className="p-1.5 rounded-lg bg-[#18181d] hover:bg-[#ef4444]/20 border border-[#222227] text-zinc-400 hover:text-[#ef4444] transition cursor-pointer"
                              >
                                <Icons.TrashBin className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {!isMax && (
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-zinc-400">С последнего повышения:</span>
                              <span
                                className={`font-mono font-bold ${
                                  isPromoReady ? 'text-emerald-400' : 'text-white'
                                }`}
                              >
                                {formatLiveTimer(msSincePromo)}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#09090b] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isPromoReady ? 'bg-emerald-400' : 'bg-white'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                          )}

                          {latestNote && (
                            <div className="p-3 rounded-xl bg-[#09090b] border border-[#222227]">
                              <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-1">
                                <span className="font-bold uppercase tracking-wider">
                                  Заметки ({helper.notes?.length || 0})
                                </span>
                                <span className={NOTE_TAGS[latestNote.tag]?.text || 'text-zinc-400'}>
                                  {NOTE_TAGS[latestNote.tag]?.label}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-300 line-clamp-2">{latestNote.text}</p>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#222227] text-xs">
                          <span className="inline-flex items-center gap-1.5 text-zinc-400">
                            <Icons.FileDossier className="w-3.5 h-3.5" />
                            Заметки ({helper.notes?.length || 0})
                          </span>
                          <span className="text-white font-bold inline-flex items-center gap-1.5">
                            Открыть досье
                            <Icons.ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: СРОКИ ВЫГОВОРОВ                                       */}
          {/* ============================================================== */}
          {activeTab === 'reprimands' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <PageTitle icon={Icons.ReprimandShield}>Сроки выговоров</PageTitle>
                <button
                  onClick={() => setShowAddRepModal(true)}
                  className="px-5 py-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs flex items-center gap-2 transition cursor-pointer shrink-0"
                >
                  <Icons.PlusBolt className="w-4 h-4" />
                  Выдать выговор
                </button>
              </div>

              <div className="space-y-3.5">
                {activeReprimands.length === 0 ? (
                  <EmptyState title="Активных выговоров нет" hint="Выданные выговоры и их таймеры появятся здесь." />
                ) : (
                  activeReprimands.map((rep) => {
                    const permanent = !rep.expiresAt; // выговор без таймера
                    const msLeft = permanent ? 0 : rep.expiresAt - nowTs;
                    const isExpired = !permanent && msLeft <= 0;
                    const total = permanent ? 1 : Math.max(1, rep.expiresAt - rep.issuedAt);
                    const elapsed = Math.min(total, Math.max(0, nowTs - rep.issuedAt));
                    const percent = permanent ? 0 : Math.round((elapsed / total) * 100);

                    return (
                      <div
                        key={rep.id}
                        className={`rounded-[18px] p-5 border transition ${
                          isExpired ? 'border-[#ef4444]/50' : 'border-[#222227]'
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-extrabold text-white">
                                {rep.helperNickname}
                              </span>
                              <span
                                className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                                  rep.type === 'Строгий'
                                    ? 'bg-white text-black'
                                    : 'bg-white/[0.07] text-zinc-200 border border-white/15'
                                }`}
                              >
                                {rep.type} ({fmtDuration(repDuration(rep))})
                              </span>

                              {permanent ? (
                                <span className="px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/12 text-zinc-200 text-[10px] font-black uppercase inline-flex items-center gap-1.5">
                                  <Icons.Infinity className="w-3.5 h-3.5" />
                                  Без таймера
                                </span>
                              ) : isExpired ? (
                                <span className="px-3 py-1 rounded-full bg-[#ef4444] text-white text-[10px] font-black uppercase animate-pulse">
                                  СРОК ИСТЁК — СНЯТЬ
                                </span>
                              ) : (
                                <TimerTiles ms={msLeft} />
                              )}
                            </div>

                            <p className="text-xs sm:text-sm text-zinc-300">{rep.reason}</p>

                            <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-400 pt-1">
                              <span>Выдан: {formatDateTime(rep.issuedAt)}</span>
                              <span>Снятие: {permanent ? 'вручную' : formatDateTime(rep.expiresAt)}</span>
                              <span>Выдал: {rep.issuedBy}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {isHeadOrAbove && (
                              <button
                                onClick={() =>
                                  setTimerEdit({
                                    rep,
                                    tm: permanent
                                      ? { ...DEFAULT_TIMER }
                                      : { ...DEFAULT_TIMER, noTimer: false, customOn: true, customValue: String(Math.max(1, Math.round((repDuration(rep) || DAY_MS) / HOUR_MS))), customUnit: 'hours' }
                                  })
                                }
                                className="px-3 py-2.5 rounded-xl bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-[11px] font-semibold text-zinc-400 hover:text-white transition cursor-pointer inline-flex items-center gap-1.5"
                              >
                                <Icons.ClockTimer className="w-3.5 h-3.5" />
                                Таймер
                              </button>
                            )}
                            {!permanent && !isExpired && isHeadOrAbove && (
                              <button
                                onClick={() => requestExpireReprimand(rep)}
                                className="px-3 py-2.5 rounded-xl bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-[11px] font-semibold text-zinc-400 hover:text-white transition cursor-pointer"
                              >
                                Завершить срок
                              </button>
                            )}
                            <button
                              onClick={() => requestRemoveReprimand(rep)}
                              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                                isExpired
                                  ? 'bg-[#ef4444] hover:bg-red-500 text-white'
                                  : 'bg-white hover:bg-zinc-200 text-black'
                              }`}
                            >
                              <Icons.CheckMark className="w-4 h-4" />
                              Снять выговор
                            </button>
                          </div>
                        </div>

                        {!permanent && (
                          <div className="mt-4 h-1.5 w-full rounded-full bg-[#09090b] overflow-hidden">
                            <div
                              className={`h-full transition-all duration-500 ${
                                isExpired ? 'bg-[#ef4444]' : 'bg-white'
                              }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: ПОВЫШЕНИЯ С КНОПКОЙ УДАЛЕНИЯ НА КАРТОЧКЕ              */}
          {/* ============================================================== */}
          {activeTab === 'promotions' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <PageTitle icon={Icons.PromoUp}>Повышения</PageTitle>
                <button
                  onClick={() => setShowAddHelperModal(true)}
                  className="px-5 py-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs flex items-center gap-2 transition cursor-pointer shrink-0"
                >
                  <Icons.PlusBolt className="w-4 h-4" />
                  Добавить хелпера
                </button>
              </div>

              {data.helpers.length === 0 ? (
                <EmptyState title="Некого повышать" hint="Когда в составе появятся хелперы, здесь пойдут их таймеры до повышения." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {data.helpers.map((helper) => {
                    const msElapsed = Math.max(0, nowTs - helper.lastPromotedAt);
                    const msRemaining = Math.max(0, 7 * DAY_MS - msElapsed);
                    const isMax = isMaxRank(helper.rank);
                    const isReady = !isMax && msElapsed >= 7 * DAY_MS;
                    const daysDecimal = Math.min(7, +(msElapsed / DAY_MS).toFixed(1));
                    const pct = Math.min(100, Math.round((msElapsed / (7 * DAY_MS)) * 100));
                    const RankIcon = rankIcon(helper.rank);

                    return (
                      <div
                        key={helper.id}
                        className={`rounded-[18px] p-5 border flex flex-col justify-between gap-4 transition ${
                          isReady
                            ? 'bg-[#101914]/95 border-emerald-500/45 shadow-[0_0_25px_rgba(16,185,129,0.14)]'
                            : 'bg-[#111114]/90 border-[#222227]'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-extrabold text-white">
                                  {helper.nickname}
                                </h3>
                              </div>
                              <div className="mt-1.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#18181d] border border-[#222227] text-[11px] font-bold text-zinc-300">
                                  <RankIcon className="w-3.5 h-3.5 text-[#ef4444]" />
                                  {helper.rank}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-2">
                                <Icons.CalendarEvent className="w-3.5 h-3.5 text-zinc-500" />
                                <span>Постановлен: {formatDateShort(helper.hiredAt)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {isMax ? (
                                <span className="px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/15 text-zinc-200 text-[10px] font-black uppercase">
                                  Максимально допустимая должность
                                </span>
                              ) : isReady ? (
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-black text-[10px] font-black uppercase">
                                  ПОРА ПОВЫШАТЬ
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#18181d] border border-[#222227] font-mono text-[11px] font-bold text-zinc-300">
                                  <Icons.ClockTimer className="w-3.5 h-3.5 text-zinc-400" />
                                  {formatLiveTimer(msRemaining)}
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => requestDeleteHelper(helper)}
                                className="p-1.5 rounded-lg bg-[#18181d] hover:bg-[#ef4444]/20 border border-[#222227] text-zinc-400 hover:text-[#ef4444] transition cursor-pointer"
                              >
                                <Icons.TrashBin className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {!isMax && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className={isReady ? 'text-emerald-400 font-bold' : 'text-zinc-400'}
                              >
                                Прошло: {daysDecimal} дн.
                              </span>
                              <span className="text-zinc-500">{pct}%</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[#09090b] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isReady ? 'bg-emerald-400' : 'bg-white'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#222227] gap-2">
                          <button
                            onClick={() => setSelectedHelperId(helper.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white underline cursor-pointer"
                          >
                            <Icons.FileDossier className="w-3.5 h-3.5" />
                            Заметки ({helper.notes?.length || 0})
                          </button>

                          {isMax ? (
                            <span className="px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 bg-white/[0.05] border border-white/10 text-zinc-300">
                              <Icons.AdminShield className="w-3.5 h-3.5 text-[#ef4444]" />
                              Администратор
                            </span>
                          ) : (
                            <button
                              onClick={() => requestPromote(helper)}
                              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                                isReady
                                  ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                                  : 'bg-[#18181d] hover:bg-[#222228] text-white border border-[#222227]'
                              }`}
                            >
                              <Icons.PromoUp className="w-3.5 h-3.5" />
                              {`Повысить до ${nextRankOf(helper.rank) === MAX_RANK ? 'Администратора' : nextRankOf(helper.rank)}`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: СОСТАВ АДМИНИСТРАЦИИ                                  */}
          {/* ============================================================== */}
          {activeTab === 'admins' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <span className="w-12 h-12 rounded-2xl bg-white/[0.07] border border-white/12 flex items-center justify-center">
                    <Icons.AdminTeam className="w-6 h-6" />
                  </span>
                  <h2 className="text-2xl font-black text-white">Состав администрации</h2>
                </div>
                <span className="px-4 py-2 rounded-full bg-white/[0.07] border border-white/10 text-xs font-extrabold text-zinc-200 self-start sm:self-auto">
                  Всего: {approvedWatchers.length}
                </span>
              </div>

              {approvedWatchers.length === 0 ? (
                <EmptyState title="Пока никого нет" hint="Люди появятся здесь после входа через Telegram и одобрения заявки." />
              ) : (
                ['supreme', 'head', 'watcher'].map((roleKey) => {
                  const group = approvedWatchers.filter((u) => u.roleKey === roleKey);
                  if (group.length === 0) return null;
                  const rDef = ROLE_DEFINITIONS[roleKey];
                  const RoleIcon = roleKey === 'supreme' ? Icons.EyeSupreme : roleKey === 'head' ? Icons.CrownWatcher : Icons.TeamRoster;
                  return (
                    <section key={roleKey} className="space-y-3">
                      <h3 className="px-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-zinc-500">
                        <RoleIcon className="w-3.5 h-3.5" />
                        {rDef.label} · {group.length}
                      </h3>
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {group.map((u) => (
                          <div key={u.id} className="rounded-[18px] p-5 flex flex-col items-center text-center gap-3.5">
                            <Avatar user={u} size="xl" />
                            <div className="min-w-0 max-w-full">
                              <div className="text-lg font-black text-white truncate">{u.nickname}</div>
                              <span className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${rDef.badgeClass}`}>
                                {rDef.shortLabel}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 w-full">
                              {u.username ? (
                                <a
                                  href={`https://t.me/${u.username}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex-1 py-2.5 rounded-full bg-white hover:bg-zinc-200 text-black text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                                >
                                  <Icons.Telegram className="w-4 h-4" />
                                  Написать
                                </a>
                              ) : (
                                <span className="flex-1 py-2.5 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-bold text-zinc-500 inline-flex items-center justify-center">
                                  Ник Telegram скрыт
                                </span>
                              )}
                              {u.id === session.id && (
                                <span className="px-3 py-2.5 rounded-full bg-white/[0.07] border border-white/10 text-[10px] font-black uppercase text-zinc-300">
                                  Вы
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-zinc-500">В портале с {formatDateShort(u.createdAt)}</div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })
              )}

              {/* Администраторы сервера (хелперы, повышенные до высшего ранга) — только если они есть */}
              {serverAdmins.length > 0 && (
              <section className="space-y-3">
                <h3 className="px-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-zinc-500">
                  <Icons.AdminShield className="w-3.5 h-3.5" />
                  Администраторы · {serverAdmins.length}
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {serverAdmins.map((h) => (
                    <div
                      key={h.id}
                      onClick={() => setSelectedHelperId(h.id)}
                      className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] hover:border-zinc-600 rounded-[18px] p-5 flex items-center gap-3.5 transition cursor-pointer"
                    >
                      <span className="w-11 h-11 rounded-xl bg-[#18181d] border border-[#222227] flex items-center justify-center text-white shrink-0">
                        <Icons.AdminShield className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-base font-extrabold text-white truncate">{h.nickname}</div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">
                          Администратор с {formatDateShort(h.lastPromotedAt)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: ЗАЯВКИ НА ДОСТУП И УПРАВЛЕНИЕ РОЛЯМИ                  */}
          {/* ============================================================== */}
          {activeTab === 'access' && (
            <div className="space-y-6">
              <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-6">
                <PageTitle icon={Icons.AccessGate}>Заявки на доступ и роли</PageTitle>
              </div>

              <div className="space-y-3">
                <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-500 px-1 flex items-center gap-2">
                  <Icons.InboxTray className="w-3.5 h-3.5" />
                  Ожидают решения ({pendingApps.length})
                </h3>

                {pendingApps.length === 0 ? (
                  <EmptyState compact title="Новых заявок нет" hint="Возьмите заявку из очереди, когда она появится." />
                ) : (
                  pendingApps.map((app) => (
                    <div
                      key={app.id}
                      className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <Avatar user={app} size="lg" />
                        <div>
                          <div className="text-base font-extrabold text-white">{app.nickname}</div>
                          <div className="text-[11px] text-zinc-400 mt-1">
                            {app.username ? `@${app.username} · ` : ''}
                            {formatDateTime(app.createdAt)}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleAppDecision(app, 'approved', 'watcher')}
                          className="px-3.5 py-2.5 rounded-xl inline-flex items-center gap-2 bg-[#18181d] hover:bg-emerald-500 hover:text-black border border-[#222227] text-white font-bold text-xs transition cursor-pointer"
                        >
                          <Icons.TeamRoster className="w-4 h-4" />
                          Следящий за хелперами
                        </button>

                        {isHeadOrAbove && (
                          <button
                            onClick={() => handleAppDecision(app, 'approved', 'head')}
                            className="px-3.5 py-2.5 rounded-xl inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition cursor-pointer"
                          >
                            <Icons.CrownWatcher className="w-4 h-4" />
                            Гл. следящий за хелперами
                          </button>
                        )}

                        {isSupreme && (
                          <button
                            onClick={() => handleAppDecision(app, 'approved', 'supreme')}
                            className="px-3.5 py-2.5 rounded-xl inline-flex items-center gap-2 bg-[#ef4444] hover:bg-red-500 text-white font-extrabold text-xs transition cursor-pointer"
                          >
                            <Icons.EyeSupreme className="w-4 h-4" />
                            Следящий за происходящим
                          </button>
                        )}

                        <button
                          onClick={() => requestRejectApp(app)}
                          className="px-3.5 py-2.5 rounded-xl inline-flex items-center gap-2 bg-[#09090b] hover:bg-red-950/50 border border-[#222227] text-zinc-400 hover:text-[#ef4444] font-bold text-xs transition cursor-pointer"
                        >
                          <Icons.CloseCross className="w-4 h-4" />
                          Отклонить
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-3 pt-2">
                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px]">
                  {manageableStaff.length === 0 ? (
                    <div className="p-4">
                      <EmptyState compact title="Некого настраивать" hint="Одобренные следящие появятся здесь. Администрацию видит и меняет только владелец." />
                    </div>
                  ) : (
                    <div className="divide-y divide-[#222227]">
                      {manageableStaff.map((staff) => {
                        const rDef = ROLE_DEFINITIONS[staff.roleKey] || ROLE_DEFINITIONS.watcher;
                        return (
                          <div
                            key={staff.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <Avatar user={staff} size="md" />
                              <span className="text-sm font-extrabold text-white">
                                {staff.nickname}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold ${rDef.badgeClass}`}
                              >
                                {rDef.label}
                              </span>
                            </div>

                            {isHeadOrAbove && staff.id !== session.id && (
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="w-64">
                                  <TacticalSelect
                                    value={staff.roleKey || 'watcher'}
                                    onChange={(val) => handleChangeStaffRole(staff.id, val)}
                                    options={staffRoleOptions}
                                  />
                                </div>

                                <button
                                  onClick={() => requestRevokeStaff(staff)}
                                  className="px-3 py-2.5 rounded-xl inline-flex items-center gap-2 bg-[#18181d] hover:bg-[#ef4444]/20 border border-[#222227] text-xs font-bold text-zinc-400 hover:text-[#ef4444] transition cursor-pointer"
                                >
                                  <Icons.Ban className="w-4 h-4" />
                                  Забрать доступ
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ВКЛАДКА: ЗАМЕТКИ И СИСТЕМНЫЕ ЛОГИ                              */}
          {/* ============================================================== */}
          {activeTab === 'notes_logs' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5">
                  <PageTitle small icon={Icons.FileDossier}>Заметки о составе</PageTitle>
                </div>

                {data.helpers.flatMap((h) => h.notes || []).length === 0 ? (
                  <EmptyState compact title="Заметок пока нет" hint="Заметки из досье хелперов собираются здесь." />
                ) : (
                  <div className="space-y-3">
                    {data.helpers
                      .flatMap((h) =>
                        (h.notes || []).map((n) => ({
                          ...n,
                          helperId: h.id,
                          helperNick: h.nickname
                        }))
                      )
                      .sort((a, b) => b.createdAt - a.createdAt)
                      .map((note) => {
                        const tagMeta = NOTE_TAGS[note.tag] || NOTE_TAGS.info;
                        return (
                          <div
                            key={note.id}
                            onClick={() => setSelectedHelperId(note.helperId)}
                            className="bg-[#111114]/90 hover:bg-[#15151a] border border-[#222227] rounded-[18px] p-4 space-y-2 cursor-pointer transition"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-extrabold text-white">
                                  {note.helperNick}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tagMeta.bg} ${tagMeta.text} ${tagMeta.border}`}
                                >
                                  {tagMeta.label}
                                </span>
                              </div>
                              <span className="text-[11px] text-zinc-500">
                                {formatDateTime(note.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-300 leading-relaxed">{note.text}</p>
                            <div className="text-[11px] text-zinc-500">{note.author}</div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <PageTitle small icon={Icons.NotesFeed}>Журнал действий</PageTitle>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleDownloadLogs}
                        className="px-3 py-2 rounded-xl inline-flex items-center gap-1.5 bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-white text-[11px] font-extrabold cursor-pointer"
                      >
                        <Icons.Download className="w-3.5 h-3.5" />
                        Скачать .txt
                      </button>
                      {isSupreme && (
                        <button
                          onClick={handleClearLogs}
                          className="px-3 py-2 rounded-xl inline-flex items-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-[11px] font-extrabold cursor-pointer"
                        >
                          <Icons.TrashBin className="w-3.5 h-3.5" />
                          Очистить журнал
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[['all', 'Все'], ...Object.entries(LOG_CATS)].map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => setLogFilter(key)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-2 cursor-pointer border ${
                          logFilter === key
                            ? 'bg-white text-black border-white'
                            : 'bg-[#18181d] text-zinc-300 border-[#222227] hover:border-zinc-600'
                        }`}
                      >
                        {(() => {
                          const CI = { all: Icons.HomeGrid, roster: Icons.TeamRoster, reprimand: Icons.ReprimandShield, note: Icons.FileDossier, access: Icons.AccessGate }[key];
                          return CI ? <CI className="w-3.5 h-3.5" /> : null;
                        })()}
                        {label}
                        <span
                          className={`px-1.5 rounded-md text-[10px] ${
                            logFilter === key ? 'bg-zinc-200 text-black' : 'bg-[#09090b] text-zinc-400'
                          }`}
                        >
                          {logCounts[key]}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Записей: {visibleLogs.length}
                  </div>
                </div>

                {visibleLogs.length === 0 ? (
                  <EmptyState
                    compact
                    title="Журнал пуст"
                    hint={logFilter === 'all' ? 'Действия сотрудников будут записываться сюда.' : 'В этой категории записей пока нет.'}
                  />
                ) : (
                  <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] divide-y divide-[#222227] max-h-[640px] overflow-y-auto">
                    {visibleLogs.slice(0, 300).map((log) => (
                      <div key={log.id} className="log-row p-4 flex items-center gap-3 text-xs">
                        <span className="text-[11px] text-zinc-500 shrink-0 w-24 sm:w-28">{logTime(log.timestamp)}</span>
                        <span className="shrink-0 px-2 py-1 rounded-lg bg-white text-black text-[10px] font-black uppercase">
                          {LOG_CATS[logCategory(log)]}
                        </span>
                        <div className={`min-w-0 ${log.undone ? 'opacity-50 line-through' : ''}`}>
                          <span className="font-black text-white">{log.actor}</span>{' '}
                          <span className="text-zinc-400">{log.action}:</span>{' '}
                          <span className="font-black text-zinc-200">{log.target}</span>
                        </div>
                        {log.undone && (
                          <span className="ml-auto shrink-0 text-[10px] font-bold uppercase text-zinc-500">отменено</span>
                        )}
                        {isHeadOrAbove && log.id === undoableId && (
                          <button
                            onClick={() => requestUndo(log)}
                            className="ml-auto shrink-0 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 bg-white/[0.07] hover:bg-white hover:text-black border border-white/15 text-white text-[11px] font-extrabold transition cursor-pointer"
                          >
                            <Icons.Undo className="w-3.5 h-3.5" />
                            Откатить
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {isHeadOrAbove && (
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] p-5 flex items-center justify-between gap-3 flex-wrap">
                    <PageTitle small icon={Icons.LoginKey}>Журнал входов</PageTitle>
                    <button
                      onClick={loadLoginLog}
                      className="px-3 py-2 rounded-xl inline-flex items-center gap-1.5 bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-white text-[11px] font-extrabold cursor-pointer"
                    >
                      <Icons.Spinner className="w-3.5 h-3.5" />
                      Обновить
                    </button>
                  </div>
                  {!loginLog || loginLog.length === 0 ? (
                    <EmptyState compact title="Входов пока нет" hint="Здесь будет видно, кто и когда заходил на сайт и с какого устройства." />
                  ) : (
                    <div className="bg-[#111114]/90 border border-[#222227] rounded-[18px] divide-y divide-[#222227] max-h-[420px] overflow-y-auto">
                      {loginLog.slice(0, 100).map((e) => (
                        <div key={e.id} className="p-4 flex items-center gap-3 text-xs">
                          <span className="text-[11px] text-zinc-500 shrink-0 w-24 sm:w-28">{logTime(e.at)}</span>
                          <span className="font-black text-white shrink-0">{e.nickname}</span>
                          <span className="text-zinc-400 truncate">{e.device}</span>
                          {e.ip && <span className="ml-auto shrink-0 font-mono text-[11px] text-zinc-500">{e.ip}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ==================================================================== */}
      {/* МОДАЛКА 1: ДОСЬЕ И ЗАМЕТКИ                                           */}
      {/* ==================================================================== */}
      {selectedHelper && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#111114] border border-[#222227] anim-pop rounded-[22px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#222227] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-xl font-black text-white">{selectedHelper.nickname}</h3>
                  <span className="px-2.5 py-0.5 rounded-lg bg-white text-black text-xs font-extrabold">
                    {selectedHelper.rank}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  Постановлен: {formatDateShort(selectedHelper.hiredAt)} (
                  {Math.max(0, Math.floor((nowTs - selectedHelper.hiredAt) / DAY_MS))} дн.)
                </p>
              </div>
              <button
                onClick={() => setSelectedHelperId(null)}
                className="p-1.5 rounded-xl bg-[#18181d] text-zinc-400 hover:text-white cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#09090b] border border-[#222227]">
                <div className="text-[10px] font-bold uppercase text-zinc-500">
                  С постановления
                </div>
                <div className="text-xs font-mono font-black text-white mt-1.5">
                  {formatLiveTimer(nowTs - selectedHelper.lastPromotedAt)}
                </div>
              </div>

              <button
                disabled={!nextRankOf(selectedHelper.rank)}
                onClick={() => requestPromote(selectedHelper)}
                className="p-3.5 rounded-2xl disabled:opacity-40 disabled:cursor-not-allowed bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-left transition cursor-pointer"
              >
                <div className="text-[10px] font-bold uppercase text-emerald-400">
                  Повысить ранг
                </div>
                <div className="text-xs font-bold text-white mt-1 inline-flex items-center gap-1.5">
                  {nextRankOf(selectedHelper.rank) ? `До ${nextRankOf(selectedHelper.rank)}` : 'Максимальная должность'}
                  <Icons.ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>

              <button
                onClick={() => {
                  setNewRep((prev) => ({ ...prev, helperId: selectedHelper.id }));
                  setShowAddRepModal(true);
                }}
                className="p-3.5 rounded-2xl bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border border-[#ef4444]/30 text-left transition cursor-pointer"
              >
                <div className="text-[10px] font-bold uppercase text-[#ef4444]">
                  Выдать выговор
                </div>
                <div className="text-xs font-bold text-white mt-1 inline-flex items-center gap-1.5">
                  Запустить таймер
                  <Icons.ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            </div>

            {isHeadOrAbove && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] text-[11px]">
                <span className="text-zinc-400">Корректировка дней:</span>
                <div className="flex items-center gap-1.5">
                  {[0, 3, 6, 7].map((d) => (
                    <button
                      key={d}
                      onClick={() => handleSetHelperDays(selectedHelper.id, d)}
                      className="px-2.5 py-1 rounded-lg bg-[#18181d] hover:bg-white hover:text-black text-zinc-300 font-bold transition cursor-pointer"
                    >
                      {d} дн.
                    </button>
                  ))}
                  <input
                    type="number"
                    min="0"
                    max="365"
                    placeholder="свои"
                    value={customDays}
                    onChange={(e) => setCustomDays(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && customDays !== '') {
                        handleSetHelperDays(selectedHelper.id, Math.min(365, Math.max(0, Number(customDays) || 0)));
                        setCustomDays('');
                      }
                    }}
                    className="w-16 px-2.5 py-1 rounded-lg bg-[#09090b] border border-white/10 focus:border-zinc-400 focus:outline-none text-zinc-200 font-mono text-[11px]"
                  />
                  <button
                    disabled={customDays === ''}
                    onClick={() => {
                      handleSetHelperDays(selectedHelper.id, Math.min(365, Math.max(0, Number(customDays) || 0)));
                      setCustomDays('');
                    }}
                    className="p-1.5 rounded-lg bg-white text-black disabled:opacity-30 cursor-pointer"
                  >
                    <Icons.CheckMark className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <form
              onSubmit={handleAddNote}
              className="space-y-3 bg-[#09090b] border border-[#222227] rounded-2xl p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">Новая заметка</span>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(NOTE_TAGS).map(([key, meta]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNoteTag(key)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                        noteTag === key
                          ? `${meta.bg} ${meta.text} ${meta.border}`
                          : 'bg-[#141418] text-zinc-500 border-transparent hover:text-zinc-300'
                      }`}
                    >
                      {meta.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Текст заметки..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#111114] border border-[#222227] focus:border-zinc-500 focus:outline-none text-xs text-white placeholder-zinc-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition cursor-pointer shrink-0"
                >
                  Добавить
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Заметки ({selectedHelper.notes?.length || 0})
              </div>
              {(selectedHelper.notes || []).length === 0 ? (
                <EmptyState compact title="Заметок нет" hint="Добавьте первую заметку к досье." />
              ) : (
                (selectedHelper.notes || []).map((note) => {
                  const tagMeta = NOTE_TAGS[note.tag] || NOTE_TAGS.info;
                  return (
                    <div
                      key={note.id}
                      className="p-3.5 rounded-xl bg-[#09090b] border border-[#222227] flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${tagMeta.bg} ${tagMeta.text} ${tagMeta.border}`}
                          >
                            {tagMeta.label}
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            {note.author} &bull; {formatDateTime(note.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-200 leading-relaxed">{note.text}</p>
                      </div>
                      {isHeadOrAbove && (
                        <button
                          onClick={() => requestDeleteNote(selectedHelper.id, note.id)}
                          className="text-zinc-600 hover:text-[#ef4444] p-1 transition cursor-pointer"
                        >
                          <Icons.TrashBin className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {isHeadOrAbove && (
              <div className="pt-2 border-t border-[#222227] flex justify-end">
                <button
                  onClick={() => requestDeleteHelper(selectedHelper)}
                  className="text-xs text-zinc-500 hover:text-[#ef4444] flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Icons.TrashBin className="w-3.5 h-3.5" />
                  Удалить из состава
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* МОДАЛКА 2: ДОБАВИТЬ ХЕЛПЕРА (ХЕЛПЕР / МЛ. АДМ + КАЛЕНДАРЬ)           */}
      {/* ==================================================================== */}
      {showAddHelperModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#111114] border border-[#222227] rounded-[22px] max-w-md w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl anim-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">Добавить хелпера</h3>
              <button
                onClick={() => setShowAddHelperModal(false)}
                className="text-zinc-400 hover:text-white p-1 cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddHelper} className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#09090b] border border-[#222227]">
                {[
                  [false, 'Один', Icons.UserPlus],
                  [true, 'Списком', Icons.ListBulk]
                ].map(([val, label, Ic]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setBulkMode(val)}
                    className={`py-2 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                      bulkMode === val ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Ic className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </div>

              {bulkMode ? (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    Ники (каждый с новой строки или через запятую)
                  </label>
                  <textarea
                    rows={6}
                    required
                    placeholder={'Panic\nLana\nTemich'}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white resize-none"
                  />
                  {(() => {
                    const { nicks, skipped } = parseNickList(bulkText, data.helpers);
                    return (
                      <div className="mt-1.5 text-[11px] text-zinc-500 flex items-center gap-3">
                        <span className="text-zinc-300 font-bold">Будет добавлено: {nicks.length}</span>
                        {skipped > 0 && <span>повторы/уже в составе: {skipped}</span>}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    Игровой Никнейм *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Введите никнейм..."
                    value={newHelper.nickname}
                    onChange={(e) => setNewHelper({ ...newHelper, nickname: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    Ранг
                  </label>
                  <TacticalSelect
                    value={newHelper.rank}
                    onChange={(val) => setNewHelper({ ...newHelper, rank: val })}
                    options={helperRankOptions}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    День постановления
                  </label>
                  <TacticalCalendarPicker
                    value={newHelper.appointedDate}
                    onChange={(ymd) => setNewHelper({ ...newHelper, appointedDate: ymd })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  Заметка
                </label>
                <input
                  type="text"
                  placeholder="Комментарий..."
                  value={newHelper.initialNote}
                  onChange={(e) => setNewHelper({ ...newHelper, initialNote: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddHelperModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#18181d] text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-extrabold cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Icons.PlusBolt className="w-4 h-4" />
                  {bulkMode ? 'Добавить всех' : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* МОДАЛКА 3: ВЫДАТЬ ВЫГОВОР                                            */}
      {/* ==================================================================== */}
      {showAddRepModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#111114] border border-[#222227] rounded-[22px] max-w-md w-full p-6 space-y-5 shadow-2xl anim-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">Выдать выговор</h3>
              <button
                onClick={() => setShowAddRepModal(false)}
                className="text-zinc-400 hover:text-white p-1 cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueReprimand} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  Хелпер из состава
                </label>
                <TacticalSelect
                  value={newRep.helperId}
                  onChange={(val) => setNewRep({ ...newRep, helperId: val })}
                  options={reprimandHelperOptions}
                  placeholder="Выбрать из состава"
                />
              </div>

              {!newRep.helperId && (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                    Никнейм вручную *
                  </label>
                  <input
                    type="text"
                    required={!newRep.helperId}
                    placeholder="Введите никнейм..."
                    value={newRep.customNick}
                    onChange={(e) => setNewRep({ ...newRep, customNick: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  Тип
                </label>
                <TacticalSelect
                  value={newRep.type}
                  onChange={(val) => setNewRep({ ...newRep, type: val })}
                  options={reprimandTypeOptions}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-2">
                  Таймер
                </label>
                <TimerPicker value={newRep.timer} onChange={(timer) => setNewRep({ ...newRep, timer })} />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  Причина выговора *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Укажите причину..."
                  value={newRep.reason}
                  onChange={(e) => setNewRep({ ...newRep, reason: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#09090b] border border-[#222227] focus:border-zinc-500 focus:outline-none text-sm text-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddRepModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#18181d] text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#ef4444] hover:bg-red-500 text-white text-xs font-extrabold cursor-pointer"
                >
                  Выдать выговор
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* МОДАЛКА 4: БЭКАП БАЗЫ                                               */}
      {/* ==================================================================== */}
      {showCloudflareModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="anim-pop bg-[#111114] border border-[#222227] rounded-[22px] max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Icons.CloudDeploy className="w-5 h-5 text-[#ef4444]" />
                <h3 className="text-lg font-black text-white">Экспорт и бэкап базы</h3>
              </div>
              <button
                onClick={() => setShowCloudflareModal(false)}
                className="text-zinc-400 hover:text-white p-1 cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {isHeadOrAbove && (
                <button
                  onClick={handleExportXlsx}
                  className="col-span-2 py-3 px-4 rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs transition cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Icons.Download className="w-4 h-4" />
                  Скачать всё в Excel (хелперы, выговоры, заметки, администрация, журнал)
                </button>
              )}
              <button
                onClick={handleExportJson}
                className="py-3 px-4 rounded-xl bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-white font-bold text-xs transition cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Icons.Download className="w-4 h-4" />
                Экспорт базы (JSON)
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="py-3 px-4 rounded-xl bg-[#18181d] hover:bg-[#222228] border border-[#222227] text-white font-bold text-xs transition cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Icons.Upload className="w-4 h-4" />
                Импорт базы (JSON)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>

            <div className="bg-[#09090b] border border-[#222227] rounded-2xl p-4 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Хранение данных</div>
              <div className="text-xs text-zinc-300 leading-relaxed">
                {syncStatus === 'offline'
                  ? 'Сервер недоступен: данные пока только в этом браузере. Сделайте экспорт.'
                  : 'База хранится на сервере и общая для всех. Обновления сайта её не стирают.'}
              </div>
            </div>

            {isSupreme && (
              <div className="flex items-center justify-between pt-2 border-t border-[#222227]">
                <span className="text-[11px] text-zinc-500">Очистить всю базу:</span>
                <button
                  onClick={() =>
                    ask({
                      title: 'Очистить всю базу?',
                      text: 'Хелперы, выговоры, заметки и журнал будут удалены для всех. Лучше сначала сделать экспорт.',
                      confirmLabel: 'Очистить всё',
                      onConfirm: () => {
                        setData(createInitialState());
                        showToast('База очищена');
                      }
                    })
                  }
                  className="text-xs font-bold text-[#ef4444] hover:underline cursor-pointer"
                >
                  Очистить всё
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* МОДАЛКА: ИЗМЕНИТЬ ТАЙМЕР ВЫГОВОРА                                    */}
      {/* ==================================================================== */}
      {timerEdit && (
        <div
          onClick={() => setTimerEdit(null)}
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 anim-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#111114] border border-[#222227] rounded-[22px] max-w-md w-full p-6 space-y-5 shadow-2xl anim-pop"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-white">Таймер выговора</h3>
                <p className="text-xs text-zinc-400 mt-1">{timerEdit.rep.helperNickname}</p>
              </div>
              <button
                onClick={() => setTimerEdit(null)}
                className="p-1.5 rounded-xl bg-[#18181d] text-zinc-400 hover:text-white cursor-pointer"
              >
                <Icons.CloseCross className="w-5 h-5" />
              </button>
            </div>
            <TimerPicker value={timerEdit.tm} onChange={(tm) => setTimerEdit({ ...timerEdit, tm })} />
            <p className="text-[11px] text-zinc-500">Новый таймер начнёт отсчёт с этой минуты.</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setTimerEdit(null)}
                className="flex-1 py-3 rounded-full bg-white/[0.07] border border-white/10 text-xs font-extrabold text-zinc-300 cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleApplyTimerEdit}
                className="flex-1 py-3 rounded-full bg-white hover:bg-zinc-200 text-black text-xs font-extrabold cursor-pointer"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog cfg={confirmCfg} onClose={() => setConfirmCfg(null)} />

      {toast && (
        <div className="anim-toast fixed bottom-5 right-5 z-[90] hh-pill text-white px-5 py-3 rounded-full flex items-center gap-2.5 text-xs">
          <span className={`w-2 h-2 rounded-full ${toast.variant === 'error' ? 'bg-[#ef4444]' : 'bg-emerald-400'}`} />
          {toast.text}
        </div>
      )}
    </div>
  );
}
