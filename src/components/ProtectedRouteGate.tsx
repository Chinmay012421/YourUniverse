import { Lock, LogIn, UserPlus } from 'lucide-react';
import { AuthViewMode } from '../types';

interface ProtectedRouteGateProps {
  sectionName: string;
  supabaseConfigured: boolean;
  onOpenAuth: (mode: AuthViewMode) => void;
  onEnableDemoPreview?: () => void;
}

export function ProtectedRouteGate({
  sectionName,
  supabaseConfigured,
  onOpenAuth,
  onEnableDemoPreview,
}: ProtectedRouteGateProps) {
  return (
    <div className="rounded-2xl border border-[#1E2230] bg-[#101219] px-6 py-12 max-w-2xl mx-auto text-center space-y-5">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#2D3349] bg-[#151824] text-[#8B5CF6]">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </div>
      <div>
        <p className="text-xs font-medium text-[#22D3EE]">Protected Member Route</p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#F4F5F8]">
          Sign in to access {sectionName}
        </h1>
        <p className="mt-2 text-sm text-[#9BA3B4] max-w-lg mx-auto">
          {supabaseConfigured
            ? `YourUniverse protects ${sectionName} with live authentication. Sign in with Google, Discord, or Email to continue.`
            : `Sign in with Google to access ${sectionName}, save your game library to Cloud SQL, and sync preferences across devices.`}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => onOpenAuth('login')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Sign In
        </button>
        <button
          type="button"
          onClick={() => onOpenAuth('signup')}
          className="inline-flex items-center gap-2 rounded-lg border border-[#2A3045] bg-[#151824] px-5 py-2.5 text-sm font-medium text-[#F4F5F8] hover:bg-[#1C2030] transition-colors"
        >
          <UserPlus className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
          Create Account
        </button>
      </div>

      {onEnableDemoPreview && (
        <div className="pt-4 border-t border-[#1C202E]">
          <button
            type="button"
            onClick={onEnableDemoPreview}
            className="text-xs text-[#9BA3B4] hover:text-white underline underline-offset-4 transition-colors"
          >
            Preview Stage 1 UI with clearly labelled demo data (Not authenticated)
          </button>
        </div>
      )}
    </div>
  );
}
