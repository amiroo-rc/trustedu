import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ClassInfo, InteractionEvent, LearnerSnapshot, StudentProfile } from '@/domain/types';
import type { LessonState } from './repository/liveLesson';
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
  /** Raw events, for things the snapshot cannot say (e.g. what is happening right now). */
  events: InteractionEvent[];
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

    const compute = async (profile: StudentProfile): Promise<ClassRow> => {
      const events = await repo.listEvents(profile.id);
      return { profile, events, snapshot: await learnerModel.estimate(profile.id, events) };
    };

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

export interface TeacherClass {
  classInfo: ClassInfo;
  rows: ClassRow[];
}

export interface TeacherOverview {
  loading: boolean;
  classes: TeacherClass[];
}

/** Every class of the signed-in teacher with all student estimates, kept live. */
export function useTeacherOverview(): TeacherOverview {
  const { repo, learnerModel } = useServices();
  const [state, setState] = useState<TeacherOverview>({ loading: true, classes: [] });

  useEffect(() => {
    let cancelled = false;
    let version = 0;

    const compute = async (profile: StudentProfile): Promise<ClassRow> => {
      const events = await repo.listEvents(profile.id);
      return { profile, events, snapshot: await learnerModel.estimate(profile.id, events) };
    };

    const loadAll = async () => {
      const mine = ++version;
      const infos = await repo.listClasses();
      const classes = await Promise.all(
        infos.map(async (classInfo) => ({ classInfo, rows: await Promise.all((await repo.listStudents(classInfo.id)).map(compute)) })),
      );
      if (!cancelled && mine === version) setState({ loading: false, classes });
    };

    const refreshOne = async (studentId: string) => {
      const profile = await repo.getStudent(studentId);
      if (!profile) return;
      const row = await compute(profile);
      if (cancelled) return;
      setState((s) => ({
        ...s,
        classes: s.classes.map((c) =>
          c.classInfo.id === profile.classId ? { ...c, rows: c.rows.map((r) => (r.profile.id === studentId ? row : r)) } : c,
        ),
      }));
    };

    void loadAll();
    const unsubscribe = repo.subscribe((id) => (id === '*' ? void loadAll() : void refreshOne(id)));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [repo, learnerModel]);

  return state;
}

const NO_LESSON: LessonState = { running: false, classId: null, skill: null, startedAt: null, students: 0 };
const noSubscribe = () => () => {};

/** State of the simulated live lesson (always "not running" with a real backend). */
export function useLiveLesson(): LessonState {
  const { liveLesson } = useServices();
  return useSyncExternalStore(liveLesson?.subscribe ?? noSubscribe, liveLesson?.getState ?? (() => NO_LESSON));
}
