import React from 'react';
import clsx from 'clsx';

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function ChartCard({ title, subtitle, action, className, children }: ChartCardProps) {
  return (
    <section
      className={clsx(
        'rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.18)] backdrop-blur',
        className
      )}
    >
      <header className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        {action}
      </header>
      <div className="min-h-[180px]">{children}</div>
    </section>
  );
}
