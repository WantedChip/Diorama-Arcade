import React from 'react';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
}

export const MagnetIcon: React.FC<IconProps> = ({ size = 24, ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* Horseshoe shape */}
      <path d="M4 4V13C4 17.4183 7.58172 21 12 21C16.4183 21 20 17.4183 20 13V4" />
      <path d="M8 4V13C8 15.2091 9.79086 17 12 17C14.2091 17 16 15.2091 16 13V4" />
      {/* Magnet poles */}
      <path d="M4 8H8" />
      <path d="M16 8H20" />
      <rect x="4" y="3" width="4" height="2" fill="currentColor" />
      <rect x="16" y="3" width="4" height="2" fill="currentColor" />
    </svg>
  );
};
export default MagnetIcon;
