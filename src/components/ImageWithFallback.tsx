import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  accentTone?: 'purple' | 'cyan' | 'indigo' | 'slate';
}

const TONE_GRADIENTS: Record<NonNullable<ImageWithFallbackProps['accentTone']>, string> = {
  purple: 'from-[#1B1333] via-[#12131E] to-[#0B0C12]',
  cyan: 'from-[#0D222D] via-[#101521] to-[#0B0C12]',
  indigo: 'from-[#161936] via-[#11131E] to-[#0B0C12]',
  slate: 'from-[#1B1E29] via-[#12141C] to-[#0B0C12]',
};

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle,
  accentTone = 'purple',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br ${TONE_GRADIENTS[accentTone]} border border-[#232736] text-center p-4 ${className}`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 25%, rgba(139, 92, 246, 0.35), transparent 55%), radial-gradient(circle at 80% 75%, rgba(6, 182, 212, 0.25), transparent 55%)',
          }}
        />
        <Gamepad2 className="relative h-7 w-7 text-[#8B5CF6] mb-2" aria-hidden="true" />
        {fallbackTitle && (
          <span className="relative font-display text-sm font-semibold text-[#F4F5F8] tracking-tight max-w-[18ch] truncate">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
