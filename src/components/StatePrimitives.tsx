import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function SkeletonCardGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-[#1E2230] bg-[#11131A] p-4 animate-pulse"
        >
          <div className="aspect-video w-full rounded-lg bg-[#1A1D29] mb-4" />
          <div className="h-4 w-2/3 rounded bg-[#1E2230] mb-2" />
          <div className="h-3 w-1/2 rounded bg-[#181B26] mb-4" />
          <div className="h-9 w-full rounded-lg bg-[#191D2A]" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#1E2230] bg-[#101219] px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#262B3D] bg-[#151824] text-[#9CA3AF]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-[#F4F5F8]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#9BA3B4]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load section',
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#7F1D1D]/60 bg-[#181014] px-6 py-8 text-center"
    >
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#991B1B]/50 bg-[#271419] text-[#F87171]">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-[#F4F5F8]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#FCA5A5]/85">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#32384D] bg-[#151822] px-4 py-2 text-sm font-medium text-[#F4F5F8] hover:bg-[#1C202E] transition-colors whitespace-nowrap"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try Again
        </button>
      )}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  isDemoNotice,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  isDemoNotice?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#1C202E] pb-5 mb-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F5F8]">
            {title}
          </h1>
          {isDemoNotice && (
            <span className="text-xs font-medium text-[#22D3EE]">
              Demo Preview Data
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-[#9BA3B4] max-w-2xl">{subtitle}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
