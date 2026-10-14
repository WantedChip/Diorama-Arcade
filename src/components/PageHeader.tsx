import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  badge?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  description,
  badge,
  icon,
  action,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6 mb-8">
      <div>
        {(subtitle || badge) && (
          <div className="flex items-center gap-2 mb-1.5">
            {icon && <span className="text-cyan-400">{icon}</span>}
            {subtitle && (
              <span className="text-xs uppercase font-mono tracking-wider text-cyan-400">
                {subtitle}
              </span>
            )}
            {badge && (
              <span className="badge badge-playable text-[10px] py-0 px-1.5">
                {badge}
              </span>
            )}
          </div>
        )}
        <h1 className="text-3xl font-black text-white tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">{description}</p>
        )}
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
export default PageHeader;
