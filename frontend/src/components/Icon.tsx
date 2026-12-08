import React from 'react';

export type IconName =
  | 'scissors'
  | 'crop'
  | 'sliders'
  | 'file'
  | 'sparkles'
  | 'chevron-left'
  | 'chevron-right'
  | 'panel'
  | 'video'
  | 'upload'
  | 'play'
  | 'pause'
  | 'trim-in'
  | 'trim-out'
  | 'zoom-out'
  | 'zoom-in'
  | 'eye'
  | 'volume'
  | 'volume-off'
  | 'settings'
  | 'minimize'
  | 'maximize'
  | 'restore'
  | 'close';

interface IconProps {
  name: IconName;
  className?: string;
}

const paths: Record<IconName, React.ReactNode> = {
  scissors: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <path d="m8 7.5 12 10.5M8 16.5 14 11" />
      <path d="m16 9 4-4" />
    </>
  ),
  crop: (
    <>
      <path d="M7 3v14a2 2 0 0 0 2 2h12" />
      <path d="M17 21V7a2 2 0 0 0-2-2H3" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 6h8m4 0h4M4 12h3m4 0h9M4 18h10m4 0h2" />
      <circle cx="14" cy="6" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="16" cy="18" r="2" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <path d="M14 3v6h6M8 13h8m-8 4h8" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8zM5 2l.7 2.3L8 5l-2.3.7L5 8l-.7-2.3L2 5l2.3-.7z" />
    </>
  ),
  'chevron-left': <path d="m15 18-6-6 6-6" />,
  'chevron-right': <path d="m9 18 6-6-6-6" />,
  panel: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10 5-3v10l-5-3z" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4m-5 5 5-5 5 5" />
      <path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
    </>
  ),
  play: <path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <path d="M8 5h3v14H8zM15 5h3v14h-3z" fill="currentColor" stroke="none" />
    </>
  ),
  'trim-in': (
    <>
      <path d="M6 4v16M19 7h-6a5 5 0 0 0 0 10h6" />
      <path d="m16 14 3 3-3 3" />
    </>
  ),
  'trim-out': (
    <>
      <path d="M18 4v16M5 7h6a5 5 0 0 1 0 10H5" />
      <path d="m8 14-3 3 3 3" />
    </>
  ),
  'zoom-out': (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5M7.5 10.5h6" />
    </>
  ),
  'zoom-in': (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5M7.5 10.5h6m-3-3v6" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  volume: (
    <>
      <path d="M4 10v4h4l5 4V6l-5 4z" />
      <path d="M16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12" />
    </>
  ),
  'volume-off': (
    <>
      <path d="M4 10v4h4l5 4V6l-5 4z" />
      <path d="m17 9 5 6m0-6-5 6" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2z" />
    </>
  ),
  minimize: <path d="M5 12h14" />,
  maximize: <rect x="5" y="5" width="14" height="14" rx="1" />,
  restore: (
    <>
      <path d="M8 8V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3" />
      <rect x="4" y="8" width="12" height="12" rx="1" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
};

export const Icon: React.FC<IconProps> = ({ name, className = '' }) => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 24 24"
    className={`app-icon ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {paths[name]}
  </svg>
);
