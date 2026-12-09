import { getSupabaseConfigState } from './supabaseClient';

export interface ServiceIntegrationStatus {
  id: string;
  name: string;
  stage: string;
  configured: boolean;
  summary: string;
  requiredEnv: string[];
}

export function getIntegrationStatuses(runtimeStatus?: {
  rawgConfigured: boolean;
  igdbConfigured: boolean;
  activeProvider?: 'rawg' | 'igdb' | 'public' | null;
  geminiConfigured?: boolean;
  cloudDbConfigured?: boolean;
}): ServiceIntegrationStatus[] {
  const supabaseState = getSupabaseConfigState();
  const hasCloudAccountPersistence = Boolean(runtimeStatus?.cloudDbConfigured || supabaseState.valid);
  const hasCatalogueApi = Boolean(
    runtimeStatus?.rawgConfigured ||
      runtimeStatus?.igdbConfigured ||
      runtimeStatus?.activeProvider === 'public'
  );
  const usingPublicCatalogue =
    !runtimeStatus?.rawgConfigured &&
    !runtimeStatus?.igdbConfigured &&
    runtimeStatus?.activeProvider === 'public';
  const hasGeminiServer = Boolean(runtimeStatus?.geminiConfigured);

  return [
    {
      id: 'accounts',
      name: runtimeStatus?.cloudDbConfigured
        ? 'User Accounts & Persistence (Cloud SQL + Google Auth)'
        : 'User Accounts & Persistence',
      stage: 'Active',
      configured: hasCloudAccountPersistence,
      summary: runtimeStatus?.cloudDbConfigured
        ? 'Connected to Cloud SQL PostgreSQL and Google Sign-In.'
        : supabaseState.valid
        ? 'Connected to user authentication and persistent profile database.'
        : 'Checking cloud account persistence...',
      requiredEnv: runtimeStatus?.cloudDbConfigured
        ? ['Cloud SQL PostgreSQL + Firebase Auth']
        : ['Managed Cloud Database & Auth'],
    },
    {
      id: 'catalogue',
      name: 'Live Gaming Catalogue Proxy (Steam Store + FreeToGame / RAWG)',
      stage: 'Active',
      configured: hasCatalogueApi,
      summary: usingPublicCatalogue
        ? 'Connected via built-in zero-key Steam Store & FreeToGame live catalogue.'
        : hasCatalogueApi
        ? 'Server-side catalogue proxy connected and caching responses.'
        : 'Checking live catalogue connection...',
      requiredEnv: ['Zero-key Public Feed (Optional RAWG_API_KEY / IGDB)'],
    },
    {
      id: 'gemini',
      name: 'Google Gemini AI Lab Proxy',
      stage: 'Active',
      configured: hasGeminiServer,
      summary: hasGeminiServer
        ? 'Server-side Gemini AI proxy active using built-in platform credentials.'
        : 'Server-side Gemini AI key is managed in platform secrets.',
      requiredEnv: ['GEMINI_API_KEY (server-managed)'],
    },
  ];
}
