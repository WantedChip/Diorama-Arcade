import React from 'react';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
}

export const HexIcon: React.FC<IconProps> = ({ size = 24, ...props }) => {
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
      {/* Outer Hexagon */}
      <polygon points="12 2 21 7.2 21 16.8 12 22 3 16.8 3 7.2" />
      {/* Inner Hexagon Core */}
      <polygon points="12 6.5 17 9.4 17 14.6 12 17.5 7 14.6 7 9.4" strokeOpacity="0.5" />
      {/* Center impact dot */}
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
};
export default HexIcon;
