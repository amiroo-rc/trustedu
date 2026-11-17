import { createId } from '@/domain/ids';
import type { ClassInfo, InteractionEvent, NewInteractionEvent, StudentProfile } from '@/domain/types';
import type { ChangeListener, InteractionRepository } from './types';
import type { SeedData } from './seed';

const STORAGE_KEY = 'trustedu.events.v1';
const CHANNEL = 'trustedu-events';

type Message = { type: 'event'; event: InteractionEvent } | { type: 'reset'; studentId: string };

function readStored(): InteractionEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as InteractionEvent[]) : [];
  } catch {
    return [];
  }
}

function writeStored(events: InteractionEvent[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch {
    /* storage may be unavailable (private mode); the session still works in memory */
  }
}

/**
 * In-browser repository for the demo and for offline development.
 * Seed data is regenerated on load; events created in this browser are
 * persisted and broadcast to other tabs, so the teacher view updates live.
 */
export class LocalRepository implements InteractionRepository {
  readonly kind = 'local' as const;
  private readonly byStudent = new Map<string, InteractionEvent[]>();
  private readonly listeners = new Set<ChangeListener>();
  private readonly channel: BroadcastChannel | null;
  private own: InteractionEvent[];

  constructor(private readonly seed: SeedData) {
    for (const e of seed.events) this.add(e);
    this.own = readStored();
    for (const e of this.own) this.add(e);

    this.channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL) : null;
    this.channel?.addEventListener('message', (msg: MessageEvent<Message>) => {
      const data = msg.data;
      if (data.type === 'event') {
        this.own.push(data.event);
        this.add(data.event);
        this.emit(data.event.studentId);
      } else if (data.type === 'reset') {
        this.clear(data.studentId);
        this.emit(data.studentId);
      }
    });
  }

  private add(e: InteractionEvent) {
    const list = this.byStudent.get(e.studentId);
    if (list) list.push(e);
    else this.byStudent.set(e.studentId, [e]);
  }

  private clear(studentId: string) {
    this.own = this.own.filter((e) => e.studentId !== studentId);
    const seeded = this.seed.events.filter((e) => e.studentId === studentId);
    this.byStudent.set(studentId, seeded);
  }

  private emit(studentId: string) {
    for (const l of this.listeners) l(studentId);
  }

  async listClasses(): Promise<ClassInfo[]> {
    return [...this.seed.classes];
  }

  async getClass(classId: string): Promise<ClassInfo | null> {
    return this.seed.classes.find((c) => c.id === classId) ?? null;
  }

  async listStudents(classId: string): Promise<StudentProfile[]> {
    return this.seed.students.filter((s) => s.classId === classId);
  }

  async getStudent(studentId: string): Promise<StudentProfile | null> {
    return this.seed.students.find((s) => s.id === studentId) ?? null;
  }

  async listEvents(studentId: string): Promise<InteractionEvent[]> {
    return [...(this.byStudent.get(studentId) ?? [])];
  }

  async record(input: NewInteractionEvent): Promise<InteractionEvent> {
    const event = { ...input, id: createId('evt'), at: input.at ?? Date.now() } as InteractionEvent;
    this.own.push(event);
    this.add(event);
    writeStored(this.own);
    this.channel?.postMessage({ type: 'event', event } satisfies Message);
    this.emit(event.studentId);
    return event;
  }

  /**
   * Adds an event that lives only in this tab's memory: not stored, not sent
   * to other tabs. Used by the live-lesson simulation.
   */
  ingest(input: NewInteractionEvent): InteractionEvent {
    const event = { ...input, id: createId('sim'), at: input.at ?? Date.now() } as InteractionEvent;
    this.add(event);
    this.emit(event.studentId);
    return event;
  }

  subscribe(listener: ChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async resetStudent(studentId: string): Promise<void> {
    this.clear(studentId);
    writeStored(this.own);
    this.channel?.postMessage({ type: 'reset', studentId } satisfies Message);
    this.emit(studentId);
  }
}
