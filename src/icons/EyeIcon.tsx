import React from 'react';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
}

export const EyeIcon: React.FC<IconProps> = ({ size = 24, ...props }) => {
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
      {/* Eye aperture / flashlight cone indicator */}
      <path d="M2 12C4.5 7 8.5 4 12 4C15.5 4 19.5 7 22 12C19.5 17 15.5 20 12 20C8.5 20 4.5 17 2 12Z" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 9V8.5" strokeOpacity="0.6" />
      <path d="M12 15.5V15" strokeOpacity="0.6" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </svg>
  );
};
export default EyeIcon;
