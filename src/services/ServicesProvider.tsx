import { createContext, useContext, useState, type ReactNode } from 'react';
import { HttpLearnerModel, LocalLearnerModel, type LearnerModel } from './learner-model';
import { LiveLesson } from './repository/liveLesson';
import { LocalRepository } from './repository/localRepository';
import { createSeed, DEMO_CLASS, LIVE_STUDENT_ID } from './repository/seed';
import { SupabaseRepository } from './repository/supabaseRepository';
import type { InteractionRepository } from './repository/types';
import { HttpTutor, LocalTutor, type TutorService } from './tutor';

export interface Services {
  repo: InteractionRepository;
  learnerModel: LearnerModel;
  tutor: TutorService;
  /** Demo only: simulated classmates working in real time. Null with a real backend. */
  liveLesson: LiveLesson | null;
  /** Who is signed in. In production this comes from auth (Supabase Auth / school SSO). */
  session: { studentId: string; classId: string };
}

/** Composition root: the only place that decides which implementations run. */
export function createServices(env: ImportMetaEnv = import.meta.env): Services {
  const useSupabase = env.VITE_DATA_BACKEND === 'supabase' && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY;
  const repo: InteractionRepository = useSupabase
    ? new SupabaseRepository(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_ANON_KEY!)
    : new LocalRepository(createSeed());

  const learnerModel: LearnerModel = env.VITE_LEARNER_MODEL_URL
    ? new HttpLearnerModel(env.VITE_LEARNER_MODEL_URL)
    : new LocalLearnerModel();

  const tutor: TutorService = env.VITE_TUTOR_URL ? new HttpTutor(env.VITE_TUTOR_URL) : new LocalTutor();

  const liveLesson = repo instanceof LocalRepository ? new LiveLesson((e) => repo.ingest(e)) : null;

  return { repo, learnerModel, tutor, liveLesson, session: { studentId: LIVE_STUDENT_ID, classId: DEMO_CLASS.id } };
}

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ children, services }: { children: ReactNode; services?: Services }) {
  const [value] = useState(() => services ?? createServices());
  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const ctx = useContext(ServicesContext);
  if (!ctx) throw new Error('useServices must be used inside ServicesProvider');
  return ctx;
}
