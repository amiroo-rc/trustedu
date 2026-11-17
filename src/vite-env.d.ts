/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_BACKEND?: 'local' | 'supabase';
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_LEARNER_MODEL_URL?: string;
  readonly VITE_TUTOR_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
