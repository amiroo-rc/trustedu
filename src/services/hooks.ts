import { useEffect, useState } from 'react';
import type { ClassInfo, InteractionEvent, LearnerSnapshot, StudentProfile } from '@/domain/types';
import { useServices } from './ServicesProvider';

export interface StudentInsights {
  loading: boolean;
  profile: StudentProfile | null;
  events: InteractionEvent[];
  snapshot: LearnerSnapshot | null;
}

/** Events + learner-model estimate for one student, kept live. */
export function useStudentInsights(studentId: string | undefined): StudentInsights {
  const { repo, learnerModel } = useServices();
  const [state, setState] = useState<StudentInsights>({ loading: true, profile: null, events: [], snapshot: null });

  useEffect(() => {
    if (!studentId) return;
    let cancelled = false;
    let version = 0;
    const load = async () => {
      const mine = ++version;
      const [profile, events] = await Promise.all([repo.getStudent(studentId), repo.listEvents(studentId)]);
      const snapshot = await learnerModel.estimate(studentId, events);
      if (!cancelled && mine === version) setState({ loading: false, profile, events, snapshot });
    };
    void load();
    const unsubscribe = repo.subscribe((id) => {
      if (id === studentId || id === '*') void load();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [studentId, repo, learnerModel]);

  return state;
}

export interface ClassRow {
  profile: StudentProfile;
  snapshot: LearnerSnapshot;
}

export interface ClassInsights {
  loading: boolean;
  classInfo: ClassInfo | null;
  rows: ClassRow[];
  /** Student ids updated in the last few seconds (for a subtle highlight). */
  justUpdated: ReadonlySet<string>;
}

/** All students of a class with their estimates; only changed students are recomputed. */
export function useClassInsights(classId: string): ClassInsights {
  const { repo, learnerModel } = useServices();
  const [state, setState] = useState<ClassInsights>({ loading: true, classInfo: null, rows: [], justUpdated: new Set() });

  useEffect(() => {
    let cancelled = false;

    const compute = async (profile: StudentProfile): Promise<ClassRow> => ({
      profile,
      snapshot: await learnerModel.estimate(profile.id, await repo.listEvents(profile.id)),
    });

    const loadAll = async () => {
      const [classInfo, students] = await Promise.all([repo.getClass(classId), repo.listStudents(classId)]);
      const rows = await Promise.all(students.map(compute));
      if (!cancelled) setState((s) => ({ ...s, loading: false, classInfo, rows }));
    };

    const refreshOne = async (studentId: string) => {
      const profile = await repo.getStudent(studentId);
      if (!profile || profile.classId !== classId) return;
      const row = await compute(profile);
      if (cancelled) return;
      setState((s) => ({
        ...s,
        rows: s.rows.map((r) => (r.profile.id === studentId ? row : r)),
        justUpdated: new Set([...s.justUpdated, studentId]),
      }));
      setTimeout(() => {
        if (cancelled) return;
        setState((s) => {
          const next = new Set(s.justUpdated);
          next.delete(studentId);
          return { ...s, justUpdated: next };
        });
      }, 2500);
    };

    void loadAll();
    const unsubscribe = repo.subscribe((id) => (id === '*' ? void loadAll() : void refreshOne(id)));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [classId, repo, learnerModel]);

  return state;
}
