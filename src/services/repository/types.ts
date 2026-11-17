import type { ClassInfo, InteractionEvent, NewInteractionEvent, StudentProfile } from '@/domain/types';

/** Fired when a student's data changes (locally, in another tab, or remotely). */
export type ChangeListener = (studentId: string) => void;

/**
 * Storage boundary. The UI only talks to this interface, so the demo's
 * in-browser store and the Supabase/PostgreSQL backend are interchangeable.
 */
export interface InteractionRepository {
  readonly kind: 'local' | 'supabase';
  /** Classes the signed-in teacher belongs to. */
  listClasses(): Promise<ClassInfo[]>;
  getClass(classId: string): Promise<ClassInfo | null>;
  listStudents(classId: string): Promise<StudentProfile[]>;
  getStudent(studentId: string): Promise<StudentProfile | null>;
  listEvents(studentId: string): Promise<InteractionEvent[]>;
  record(event: NewInteractionEvent): Promise<InteractionEvent>;
  subscribe(listener: ChangeListener): () => void;
  resetStudent(studentId: string): Promise<void>;
}
