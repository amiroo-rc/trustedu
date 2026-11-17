import type { InteractionEvent, LearnerSnapshot } from '@/domain/types';
import { estimateLearnerState } from './estimate';

/**
 * The single seam between the website and the research team's learner model.
 * Swap the implementation via VITE_LEARNER_MODEL_URL; nothing else changes.
 */
export interface LearnerModel {
  readonly name: string;
  estimate(studentId: string, events: InteractionEvent[]): Promise<LearnerSnapshot>;
}

/** Runs in the browser. Instant, private, works offline. */
export class LocalLearnerModel implements LearnerModel {
  readonly name = 'local-bkt-v1';
  async estimate(studentId: string, events: InteractionEvent[]): Promise<LearnerSnapshot> {
    return estimateLearnerState(studentId, events);
  }
}

/**
 * Calls a remote model service:
 *   POST {url}/estimate  { studentId, events }  ->  LearnerSnapshot
 * Falls back to the local model if the service is unreachable, so students
 * are never blocked by a model outage.
 */
export class HttpLearnerModel implements LearnerModel {
  readonly name: string;
  private readonly fallback = new LocalLearnerModel();

  constructor(
    private readonly baseUrl: string,
    private readonly getToken?: () => Promise<string | null>,
  ) {
    this.name = `remote:${new URL(baseUrl).host}`;
  }

  async estimate(studentId: string, events: InteractionEvent[]): Promise<LearnerSnapshot> {
    try {
      const token = await this.getToken?.();
      const res = await fetch(`${this.baseUrl.replace(/\/$/, '')}/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ studentId, events }),
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) throw new Error(`Learner model responded ${res.status}`);
      return (await res.json()) as LearnerSnapshot;
    } catch (err) {
      console.warn('[learner-model] remote unavailable, using local model', err);
      return this.fallback.estimate(studentId, events);
    }
  }
}

export { estimateLearnerState } from './estimate';
export { selectNextTask, targetDifficulty, type TaskChoice } from './policy';
