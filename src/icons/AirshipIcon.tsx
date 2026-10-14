import React from 'react';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
}

export const AirshipIcon: React.FC<IconProps> = ({ size = 24, ...props }) => {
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
      {/* Zeppelin envelope */}
      <path d="M3 12C3 7.5 7.5 5 13 5C18.5 5 21 8.5 21 12C21 15.5 18.5 19 13 19C7.5 19 3 16.5 3 12Z" />
      {/* Fin upper & lower */}
      <path d="M3 8.5L1 7V17L3 15.5" />
      {/* Gondola below */}
      <rect x="9" y="19" width="6" height="2.5" rx="1" fill="currentColor" fillOpacity="0.2" />
      {/* Envelope rib lines */}
      <path d="M12 5V19" strokeOpacity="0.4" strokeDasharray="1 1" />
      <path d="M17 7C16 9 16 15 17 17" strokeOpacity="0.4" />
    </svg>
  );
};
export default AirshipIcon;
