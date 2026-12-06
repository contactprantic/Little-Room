import React from 'react';
import {
  ILLUSTRATION_STYLE_LABELS,
  type FurnitureCategory,
  type IllustrationStyle,
} from '../types/inventory';

interface FurnitureIconBadgeProps {
  category: FurnitureCategory;
  illustrationStyle?: IllustrationStyle;
  photoDataUrl?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md';
  active?: boolean;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-8 h-8 rounded-xl',
  sm: 'w-10 h-10 rounded-xl',
  md: 'w-12 h-12 rounded-2xl',
};

const SVG_SIZES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-5 h-5',
  sm: 'w-6 h-6',
  md: 'w-7 h-7',
};

const MiniatureFurnitureSvg: React.FC<{
  category: FurnitureCategory;
  illustrationStyle: IllustrationStyle;
  className?: string;
}> = ({ category, illustrationStyle, className = 'w-6 h-6' }) => {
  const palette =
    ILLUSTRATION_STYLE_LABELS[illustrationStyle] || ILLUSTRATION_STYLE_LABELS['classic-oak'];
  const { primary, secondary, trim } = palette;

  switch (category) {
    case 'desk':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          {/* Desktop surface */}
          <rect x="3" y="8" width="26" height="4" rx="1.2" fill={primary} stroke={trim} strokeWidth="1.2" />
          {/* Left leg */}
          <rect x="5" y="12" width="3" height="14" rx="0.8" fill={secondary} stroke={trim} strokeWidth="1.1" />
          {/* Right drawer pedestal */}
          <rect x="17" y="12" width="10" height="14" rx="1" fill={secondary} stroke={trim} strokeWidth="1.2" />
          <line x1="17" y1="17" x2="27" y2="17" stroke={trim} strokeWidth="1" />
          <line x1="17" y1="21.5" x2="27" y2="21.5" stroke={trim} strokeWidth="1" />
          {/* Handles */}
          <rect x="20.5" y="14" width="3" height="1.2" rx="0.6" fill="#FDE68A" />
          <rect x="20.5" y="18.7" width="3" height="1.2" rx="0.6" fill="#FDE68A" />
          <rect x="20.5" y="23.2" width="3" height="1.2" rx="0.6" fill="#FDE68A" />
        </svg>
      );

    case 'shelf':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="5" y="4" width="22" height="24" rx="1.8" fill={secondary} stroke={trim} strokeWidth="1.3" />
          <rect x="7" y="6.5" width="18" height="5.5" rx="0.7" fill="#FAF4E8" opacity="0.55" />
          <rect x="7" y="13.5" width="18" height="5.5" rx="0.7" fill="#FAF4E8" opacity="0.55" />
          <rect x="7" y="20.5" width="18" height="5" rx="0.7" fill="#FAF4E8" opacity="0.55" />
          {/* Little colorful books */}
          <rect x="8.5" y="7.5" width="2.4" height="4.3" rx="0.4" fill="#C96F5B" />
          <rect x="11.3" y="8" width="2.2" height="3.8" rx="0.4" fill="#4A7C6F" />
          <rect x="14" y="7.2" width="2.4" height="4.6" rx="0.4" fill="#E0A951" />
          <rect x="18" y="14.5" width="2.3" height="4.3" rx="0.4" fill="#5D7FA3" />
          <rect x="20.8" y="14" width="2.5" height="4.8" rx="0.4" fill="#D28166" />
          <rect x="9" y="21.2" width="4.5" height="4" rx="0.6" fill={primary} stroke={trim} strokeWidth="0.7" />
        </svg>
      );

    case 'cupboard':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="5" y="4" width="22" height="24" rx="1.8" fill={primary} stroke={trim} strokeWidth="1.3" />
          <rect x="7.5" y="6.5" width="7.5" height="19" rx="1" fill={secondary} stroke={trim} strokeWidth="1" />
          <rect x="17" y="6.5" width="7.5" height="19" rx="1" fill={secondary} stroke={trim} strokeWidth="1" />
          <circle cx="13.5" cy="16" r="1.1" fill="#FDE68A" />
          <circle cx="18.5" cy="16" r="1.1" fill="#FDE68A" />
        </svg>
      );

    case 'cabinet':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="5" y="6" width="22" height="21" rx="1.8" fill={primary} stroke={trim} strokeWidth="1.3" />
          <rect x="7.5" y="8.5" width="17" height="4.8" rx="0.9" fill={secondary} stroke={trim} strokeWidth="1" />
          <rect x="7.5" y="14.5" width="17" height="4.8" rx="0.9" fill={secondary} stroke={trim} strokeWidth="1" />
          <rect x="7.5" y="20.5" width="17" height="4.5" rx="0.9" fill={secondary} stroke={trim} strokeWidth="1" />
          <rect x="14" y="10.3" width="4" height="1.2" rx="0.6" fill="#FDE68A" />
          <rect x="14" y="16.3" width="4" height="1.2" rx="0.6" fill="#FDE68A" />
          <rect x="14" y="22.1" width="4" height="1.2" rx="0.6" fill="#FDE68A" />
        </svg>
      );

    case 'wardrobe':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="4" y="3.5" width="24" height="25" rx="2" fill={primary} stroke={trim} strokeWidth="1.3" />
          <rect x="6.5" y="6" width="8.5" height="15" rx="0.9" fill={secondary} stroke={trim} strokeWidth="1" />
          <rect x="17" y="6" width="8.5" height="15" rx="0.9" fill={secondary} stroke={trim} strokeWidth="1" />
          <rect x="6.5" y="22.5" width="19" height="4" rx="0.9" fill={secondary} stroke={trim} strokeWidth="1" />
          <circle cx="13.4" cy="13.5" r="1" fill="#FDE68A" />
          <circle cx="18.6" cy="13.5" r="1" fill="#FDE68A" />
          <rect x="14" y="24" width="4" height="1.1" rx="0.5" fill="#FDE68A" />
        </svg>
      );

    case 'nightstand':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          {/* Tiny bedside lamp on top */}
          <path d="M12 10 L20 10 L18.5 5.5 L13.5 5.5 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
          <line x1="16" y1="10" x2="16" y2="13" stroke={trim} strokeWidth="1.4" />
          {/* Nightstand body */}
          <rect x="7" y="13" width="18" height="14" rx="1.6" fill={primary} stroke={trim} strokeWidth="1.3" />
          <rect x="9.2" y="15" width="13.6" height="4.5" rx="0.8" fill={secondary} stroke={trim} strokeWidth="1" />
          <rect x="14.2" y="16.7" width="3.6" height="1.1" rx="0.5" fill="#FDE68A" />
          <rect x="9.2" y="20.8" width="13.6" height="4.2" rx="0.8" fill="#FAF4E8" opacity="0.45" />
        </svg>
      );

    case 'pantry':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="4" width="20" height="24" rx="1.8" fill={secondary} stroke={trim} strokeWidth="1.3" />
          <line x1="6" y1="11.5" x2="26" y2="11.5" stroke={trim} strokeWidth="1.2" />
          <line x1="6" y1="19" x2="26" y2="19" stroke={trim} strokeWidth="1.2" />
          {/* Spice jars & food containers */}
          <rect x="9" y="6.5" width="3.2" height="4.2" rx="0.8" fill="#E07A5F" />
          <rect x="13.5" y="7.2" width="3.2" height="3.5" rx="0.8" fill="#81B29A" />
          <rect x="18.2" y="6.5" width="4.2" height="4.2" rx="0.8" fill="#F2CC8F" />
          <rect x="9" y="14" width="5" height="4.2" rx="0.8" fill="#F4EFE6" />
          <rect x="15.5" y="14.5" width="7" height="3.7" rx="0.8" fill={primary} />
          <rect x="9.5" y="21.5" width="13" height="4.5" rx="0.8" fill={primary} stroke={trim} strokeWidth="0.9" />
        </svg>
      );

    case 'chest':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="4.5" y="10" width="23" height="16" rx="2" fill={primary} stroke={trim} strokeWidth="1.3" />
          <path d="M4.5 14 L27.5 14" stroke={trim} strokeWidth="1.4" />
          <rect x="8.5" y="10" width="2.2" height="16" fill={secondary} opacity="0.65" />
          <rect x="21.3" y="10" width="2.2" height="16" fill={secondary} opacity="0.65" />
          <rect x="14" y="12.3" width="4" height="3.4" rx="0.8" fill="#FBBF24" stroke="#92400E" strokeWidth="0.9" />
        </svg>
      );

    case 'other':
    default:
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="5" y="5" width="22" height="22" rx="2" fill={primary} stroke={trim} strokeWidth="1.3" />
          <line x1="16" y1="5" x2="16" y2="27" stroke={trim} strokeWidth="1.1" />
          <line x1="5" y1="16" x2="27" y2="16" stroke={trim} strokeWidth="1.1" />
          <rect x="7" y="7" width="7" height="7" rx="1" fill={secondary} />
          <rect x="18" y="18" width="7" height="7" rx="1" fill={secondary} />
        </svg>
      );
  }
};

export const FurnitureIconBadge: React.FC<FurnitureIconBadgeProps> = ({
  category,
  illustrationStyle = 'classic-oak',
  photoDataUrl,
  name,
  size = 'sm',
  active = false,
}) => {
  const sizeClass = SIZE_CLASSES[size];
  const svgClass = SVG_SIZES[size];

  if (photoDataUrl) {
    return (
      <img
        src={photoDataUrl}
        alt={name || category}
        referrerPolicy="no-referrer"
        className={`${sizeClass} object-cover shrink-0 border ${
          active
            ? 'border-[#2E6B5E] dark:border-amber-400 ring-2 ring-[#2E6B5E]/35 dark:ring-amber-400/35'
            : 'border-[#DDD3C3] dark:border-[#343F5E]'
        }`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} shrink-0 flex items-center justify-center border transition-colors ${
        active
          ? 'bg-[#E6F1ED] dark:bg-[#273842] border-[#2E6B5E] dark:border-amber-400 ring-2 ring-[#2E6B5E]/30 dark:ring-amber-400/30'
          : 'bg-[#F5EFE4] dark:bg-[#232B40] border-[#E1D7C6] dark:border-[#343F5E]'
      }`}
    >
      <MiniatureFurnitureSvg
        category={category}
        illustrationStyle={illustrationStyle}
        className={svgClass}
      />
    </span>
  );
};
