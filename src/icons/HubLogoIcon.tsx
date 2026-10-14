import React from 'react';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
}

export const HubLogoIcon: React.FC<IconProps> = ({ size = 28, ...props }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* Diorama isometric glass cube */}
      {/* Top face */}
      <polygon
        points="14 3 24 8.5 14 14 4 8.5"
        fill="currentColor"
        fillOpacity="0.15"
      />
      {/* Left face */}
      <polygon
        points="4 8.5 14 14 14 24.5 4 19"
        fill="currentColor"
        fillOpacity="0.08"
      />
      {/* Right face */}
      <polygon
        points="14 14 24 8.5 24 19 14 24.5"
        fill="currentColor"
        fillOpacity="0.22"
      />
      {/* Floating internal miniature arcade jewel */}
      <circle cx="14" cy="13.5" r="2.2" fill="#67e8f9" stroke="none" />
      {/* Laser accent line */}
      <line x1="14" y1="14" x2="14" y2="24.5" strokeOpacity="0.4" />
    </svg>
  );
};
export default HubLogoIcon;
