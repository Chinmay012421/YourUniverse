export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#141724" stroke="#7C3AED" strokeWidth="1.5" />
        <path
          d="M7.5 8.5L12 13L16.5 8.5M12 13V17.5"
          stroke="#22D3EE"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-[#F4F5F8]">
          YourUniverse
        </span>
      )}
    </span>
  );
}
