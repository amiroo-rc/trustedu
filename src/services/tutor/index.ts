import type { Locale, LocalizedText, Misconception, SkillId, SupportMode, Task } from '@/domain/types';
import { checkAnswer } from '@/lib/answers';
import { isAffectMessage } from '@/services/learner-model/estimate';

export interface ChatMessage {
  id: string;
  role: 'student' | 'tutor';
  text: string;
}

export interface TutorContext {
  task: Task;
  locale: Locale;
  hintLevel: number;
  attempts: number;
  solved: boolean;
  lastMisconception?: Misconception;
  support: SupportMode;
}

export interface TutorReply {
  text: string;
  /** Quick replies the student can tap. */
  suggestions?: string[];
  /** The tutor revealed the next hint; the UI records it as hint use. */
  revealedHint?: boolean;
}

export interface TutorService {
  readonly name: string;
  reply(ctx: TutorContext, history: ChatMessage[], message: string): Promise<TutorReply>;
}

const L = (en: string, de: string): LocalizedText => ({ en, de });

const SUGGESTIONS: Record<Locale, string[]> = {
  en: ['Give me a hint', 'Why does this work?', 'Show me an example'],
  de: ['Gib mir einen Tipp', 'Warum funktioniert das?', 'Zeig mir ein Beispiel'],
};

const EXAMPLES: Record<SkillId, LocalizedText> = {
  fractions: L(
    'Example: 1/2 + 1/4. Halves are bigger pieces, so turn them into quarters: 2/4 + 1/4 = 3/4. Same idea here: make the pieces the same size first.',
    'Beispiel: 1/2 + 1/4. Halbe sind größere Stücke, also mach Viertel daraus: 2/4 + 1/4 = 3/4. Hier genauso: Mach die Stücke zuerst gleich groß.',
  ),
  integers: L(
    'Example: −2 + 5. Start at −2 and walk 5 steps right: −1, 0, 1, 2, 3. The number line never lies!',
    'Beispiel: −2 + 5. Starte bei −2 und gehe 5 Schritte nach rechts: −1, 0, 1, 2, 3. Der Zahlenstrahl lügt nie!',
  ),
  equations: L(
    'Example: x + 3 = 10. Imagine scales: take 3 away from both sides and they stay balanced, so x = 7.',
    'Beispiel: x + 3 = 10. Stell dir eine Waage vor: Nimm auf beiden Seiten 3 weg, dann bleibt sie im Gleichgewicht, also x = 7.',
  ),
  percent: L(
    'Example: 20% of 50. 10% is 5 (one tenth), so 20% is twice that: 10.',
    'Beispiel: 20 % von 50. 10 % sind 5 (ein Zehntel), also sind 20 % doppelt so viel: 10.',
  ),
};

/* ------------------------------------------------------------------ */
/* Proactive nudges: the tutor speaks first when a student is stuck.   */
/* ------------------------------------------------------------------ */

/**
 *  idle        – nothing typed or submitted for longer than this student usually needs
 *  second_miss – two wrong answers on the same task
 *  hesitating  – the answer was rewritten several times but never submitted
 */
export type NudgeTrigger = 'idle' | 'second_miss' | 'hesitating';

export interface Nudge {
  trigger: NudgeTrigger;
  text: string;
  /** The one-tap help offered with the message. */
  offer: 'hint' | 'explainer';
}

/**
 * How long to wait before offering help. Scales with the student's own pace
 * (a slow, careful worker is not "stuck" after 30 s) and is shorter in calm
 * mode, where waiting alone with a task is what hurts.
 */
export function idleThresholdMs(medianResponseMs: number | null | undefined, support: SupportMode): number {
  const base = medianResponseMs ? Math.min(60_000, Math.max(25_000, medianResponseMs * 1.6)) : 35_000;
  return support === 'encouragement' ? Math.max(20_000, base * 0.75) : base;
}

export function proactiveNudge(trigger: NudgeTrigger, ctx: TutorContext): Nudge {
  const { support, locale, task } = ctx;
  const offer: Nudge['offer'] = ctx.hintLevel < task.hints.length ? 'hint' : 'explainer';
  const mis = ctx.lastMisconception;
  let text: LocalizedText;

  if (trigger === 'second_miss') {
    if (mis?.kind === 'slip')
      text = L(
        'Your method looks right, the slip is in the details. Go through your last step slowly, one sign and one number at a time.',
        'Dein Weg stimmt, der Fehler steckt im Detail. Geh deinen letzten Schritt langsam durch, Vorzeichen für Vorzeichen, Zahl für Zahl.',
      );
    else if (mis)
      text = L(
        'I think I can see what is happening: the same idea tripped you up twice. Shall we look at it together before your last try?',
        'Ich glaube, ich sehe, was passiert: Dieselbe Idee hat dich zweimal erwischt. Wollen wir sie vor deinem letzten Versuch zusammen anschauen?',
      );
    else if (support === 'encouragement')
      text = L(
        'Two tries is completely fine, this is how learning looks. Let’s take one small step together before the next one.',
        'Zwei Versuche sind völlig in Ordnung, genau so sieht Lernen aus. Lass uns vor dem nächsten einen kleinen Schritt zusammen machen.',
      );
    else
      text = L(
        'Two tries and not there yet. Before the last one, take a pointer so you are not guessing.',
        'Zwei Versuche und noch nicht am Ziel. Hol dir vor dem letzten einen Hinweis, damit du nicht raten musst.',
      );
  } else if (trigger === 'hesitating') {
    text =
      support === 'encouragement'
        ? L(
            'You have changed your answer a few times. You don’t need to be sure: a wrong try costs nothing here. Want to talk it through first?',
            'Du hast deine Antwort ein paarmal geändert. Du musst nicht sicher sein: Ein falscher Versuch kostet hier nichts. Wollen wir erst darüber reden?',
          )
        : L(
            'You keep rewriting your answer. Which part are you unsure about? I can help you check it.',
            'Du schreibst deine Antwort immer wieder um. Bei welchem Teil bist du unsicher? Ich helfe dir beim Prüfen.',
          );
  } else if (support === 'encouragement') {
    text = L(
      'No rush at all. If you like, we take just the first small step together.',
      'Ganz ohne Eile. Wenn du magst, machen wir nur den ersten kleinen Schritt zusammen.',
    );
  } else if (support === 'worked_example' || support === 'visual') {
    text = L(
      'This one uses an idea that is still new for you. Want a pointer for where to start?',
      'Diese Aufgabe nutzt eine Idee, die für dich noch neu ist. Möchtest du einen Hinweis, wo du anfangen kannst?',
    );
  } else {
    text = L(
      'Stuck on this one? I can give you a small pointer without spoiling the answer.',
      'Hängst du hier fest? Ich gebe dir einen kleinen Hinweis, ohne die Lösung zu verraten.',
    );
  }

  return { trigger, text: text[locale], offer };
}

const has = (text: string, ...patterns: RegExp[]) => patterns.some((p) => p.test(text));

/**
 * Built-in Socratic tutor. It never hands out the final answer; it asks,
 * nudges and explains, and it adapts its tone to the learner state.
 */
export class LocalTutor implements TutorService {
  readonly name = 'local-socratic-v1';

  async reply(ctx: TutorContext, _history: ChatMessage[], message: string): Promise<TutorReply> {
    const { task, locale } = ctx;
    const m = message.toLowerCase();
    const tr = (t: LocalizedText) => t[locale];
    const nextHint = task.hints[Math.min(ctx.hintLevel, task.hints.length - 1)];

    if (isAffectMessage(message)) {
      return {
        text: tr(
          L(
            `That feeling is completely normal, and it does not mean you are bad at maths. Mistakes are how the brain learns. Let's take one tiny step together: ${nextHint.en}`,
            `Dieses Gefühl ist völlig normal und heißt nicht, dass du schlecht in Mathe bist. Fehler sind genau das, womit dein Gehirn lernt. Lass uns einen ganz kleinen Schritt zusammen machen: ${nextHint.de}`,
          ),
        ),
        suggestions: SUGGESTIONS[locale].slice(1),
        revealedHint: ctx.hintLevel < task.hints.length,
      };
    }

    if (ctx.solved) {
      return {
        text: tr(
          L(
            'You already solved this one. Want to understand it even better? Try explaining the steps in your own words.',
            'Diese Aufgabe hast du schon gelöst. Willst du sie noch besser verstehen? Versuch, die Schritte in eigenen Worten zu erklären.',
          ),
        ),
      };
    }

    const numberInMessage = message.match(/-?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?/);
    if (numberInMessage && has(m, /\b(is it|ist es|stimmt|richtig|correct|right)\b/, /\?$/)) {
      const check = checkAnswer(task, numberInMessage[0]);
      if (check.status === 'correct') {
        return {
          text: tr(L('Looks great! Type it into the answer box and check it.', 'Sieht super aus! Gib es ins Antwortfeld ein und prüfe es.')),
        };
      }
      return {
        text: check.misconception
          ? tr(check.misconception.feedback)
          : tr(L(`Not quite yet. Let's look again: ${nextHint.en}`, `Noch nicht ganz. Schauen wir nochmal: ${nextHint.de}`)),
        revealedHint: !check.misconception,
      };
    }

    if (has(m, /(answer|solution|lösung|ergebnis|tell me|sag (mir|es))/)) {
      return {
        text: tr(
          L(
            `I won't spoil it, because you'll remember it much better if you find it yourself. Here is a push in the right direction: ${nextHint.en}`,
            `Ich verrate es nicht, denn du merkst es dir viel besser, wenn du selbst drauf kommst. Hier ein Schubs in die richtige Richtung: ${nextHint.de}`,
          ),
        ),
        revealedHint: ctx.hintLevel < task.hints.length,
      };
    }

    if (has(m, /(hint|tipp|help|hilfe|stuck|weiß nicht|weiss nicht|don'?t know)/)) {
      return {
        text: tr(nextHint),
        suggestions: SUGGESTIONS[locale].slice(1),
        revealedHint: ctx.hintLevel < task.hints.length,
      };
    }

    if (has(m, /(why|warum|wieso|weshalb|how come)/)) {
      return {
        text: tr(
          L(
            `Good question! Here's the idea behind the first step: ${task.steps[0].en}`,
            `Gute Frage! Das ist die Idee hinter dem ersten Schritt: ${task.steps[0].de}`,
          ),
        ),
        suggestions: [SUGGESTIONS[locale][2]],
      };
    }

    if (has(m, /(example|beispiel|similar|ähnlich)/)) {
      return { text: tr(EXAMPLES[task.skill]), suggestions: [SUGGESTIONS[locale][0]] };
    }

    if (ctx.lastMisconception) {
      return {
        text: tr(
          L(
            `Let's look at your last answer together. ${ctx.lastMisconception.feedback.en} What would you change?`,
            `Schauen wir uns deine letzte Antwort zusammen an. ${ctx.lastMisconception.feedback.de} Was würdest du ändern?`,
          ),
        ),
        suggestions: SUGGESTIONS[locale].slice(0, 2),
      };
    }

    return {
      text: tr(
        L(
          `Let's think it through together. What do you notice first about this task? Tip: ${task.hints[0].en}`,
          `Lass uns das gemeinsam durchdenken. Was fällt dir an der Aufgabe als Erstes auf? Tipp: ${task.hints[0].de}`,
        ),
      ),
      suggestions: SUGGESTIONS[locale],
    };
  }
}

/**
 * Calls a backend that wraps an LLM (keys stay on the server):
 *   POST {url}/reply { context, history, message } -> TutorReply
 */
export class HttpTutor implements TutorService {
  readonly name = 'remote-llm';
  private readonly fallback = new LocalTutor();
  constructor(private readonly baseUrl: string) {}

  async reply(ctx: TutorContext, history: ChatMessage[], message: string): Promise<TutorReply> {
    try {
      const res = await fetch(`${this.baseUrl.replace(/\/$/, '')}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: { taskId: ctx.task.id, locale: ctx.locale, hintLevel: ctx.hintLevel, attempts: ctx.attempts, support: ctx.support },
          history,
          message,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`Tutor responded ${res.status}`);
      return (await res.json()) as TutorReply;
    } catch (err) {
      console.warn('[tutor] remote unavailable, using local tutor', err);
      return this.fallback.reply(ctx, history, message);
    }
  }
}
