import type { ClassInfo, EventPayload, InteractionEvent, NewInteractionEvent, SkillId, StudentProfile } from '@/domain/types';
import type { ChangeListener, InteractionRepository } from './types';

/**
 * Supabase (PostgreSQL + Row Level Security) backend, via its REST API.
 * Schema: supabase/migrations/0001_init.sql
 *
 * Kept dependency-free on purpose; switching to @supabase/supabase-js for
 * auth and realtime is a drop-in change inside this file only.
 */

interface EventRow {
  id: string;
  student_id: string;
  session_id: string;
  task_id: string;
  skill_id: SkillId;
  type: EventPayload['type'];
  payload: Record<string, unknown>;
  occurred_at: string;
}

interface ProfileRow {
  id: string;
  display_name: string;
  avatar_hue: number;
}

function toEvent(row: EventRow): InteractionEvent {
  return {
    ...(row.payload as object),
    id: row.id,
    type: row.type,
    studentId: row.student_id,
    sessionId: row.session_id,
    taskId: row.task_id,
    skill: row.skill_id,
    at: new Date(row.occurred_at).getTime(),
  } as InteractionEvent;
}

function toRow(e: NewInteractionEvent): Omit<EventRow, 'id'> {
  const { studentId, sessionId, taskId, skill, type, at, ...payload } = e;
  return {
    student_id: studentId,
    session_id: sessionId,
    task_id: taskId,
    skill_id: skill,
    type,
    payload,
    occurred_at: new Date(at ?? Date.now()).toISOString(),
  };
}

export class SupabaseRepository implements InteractionRepository {
  readonly kind = 'supabase' as const;
  private readonly listeners = new Set<ChangeListener>();
  private poll: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly url: string,
    private readonly anonKey: string,
    private readonly getAccessToken: () => Promise<string | null> = async () => null,
  ) {}

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = (await this.getAccessToken()) ?? this.anonKey;
    const res = await fetch(`${this.url}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: this.anonKey,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...init.headers,
      },
    });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    return (await res.json()) as T;
  }

  async listClasses(): Promise<ClassInfo[]> {
    // Row-level security limits this to classes the signed-in user is a member of.
    const rows = await this.request<Array<{ id: string; name: string; subject_en: string; subject_de: string }>>(
      'classes?select=id,name,subject_en,subject_de&order=name',
    );
    return rows.map((r) => ({ id: r.id, name: r.name, subject: { en: r.subject_en, de: r.subject_de } }));
  }

  async getClass(classId: string): Promise<ClassInfo | null> {
    const rows = await this.request<Array<{ id: string; name: string; subject_en: string; subject_de: string }>>(
      `classes?id=eq.${encodeURIComponent(classId)}&select=id,name,subject_en,subject_de`,
    );
    const r = rows[0];
    return r ? { id: r.id, name: r.name, subject: { en: r.subject_en, de: r.subject_de } } : null;
  }

  async listStudents(classId: string): Promise<StudentProfile[]> {
    const rows = await this.request<Array<{ student: ProfileRow }>>(
      `class_members?class_id=eq.${encodeURIComponent(classId)}&role=eq.student&select=student:profiles(id,display_name,avatar_hue)`,
    );
    return rows.map(({ student }) => ({ id: student.id, displayName: student.display_name, avatarHue: student.avatar_hue, classId }));
  }

  async getStudent(studentId: string): Promise<StudentProfile | null> {
    const rows = await this.request<Array<ProfileRow & { class_members: Array<{ class_id: string }> }>>(
      `profiles?id=eq.${encodeURIComponent(studentId)}&select=id,display_name,avatar_hue,class_members(class_id)`,
    );
    const r = rows[0];
    return r ? { id: r.id, displayName: r.display_name, avatarHue: r.avatar_hue, classId: r.class_members[0]?.class_id ?? '' } : null;
  }

  async listEvents(studentId: string): Promise<InteractionEvent[]> {
    const rows = await this.request<EventRow[]>(
      `interaction_events?student_id=eq.${encodeURIComponent(studentId)}&order=occurred_at.asc&limit=5000`,
    );
    return rows.map(toEvent);
  }

  async record(event: NewInteractionEvent): Promise<InteractionEvent> {
    const rows = await this.request<EventRow[]>('interaction_events', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(toRow(event)),
    });
    const saved = toEvent(rows[0]);
    for (const l of this.listeners) l(saved.studentId);
    return saved;
  }

  subscribe(listener: ChangeListener): () => void {
    this.listeners.add(listener);
    // Simple polling keeps teacher dashboards fresh; replace with Supabase Realtime when needed.
    if (!this.poll) this.poll = setInterval(() => this.listeners.forEach((l) => l('*')), 15_000);
    return () => {
      this.listeners.delete(listener);
      if (!this.listeners.size && this.poll) {
        clearInterval(this.poll);
        this.poll = null;
      }
    };
  }

  async resetStudent(): Promise<void> {
    throw new Error('Resetting student data is not available on the production backend.');
  }
}
