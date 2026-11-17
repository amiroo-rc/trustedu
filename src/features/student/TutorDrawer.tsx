import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createId } from '@/domain/ids';
import { useI18n } from '@/i18n';
import { useServices } from '@/services/ServicesProvider';
import type { ChatMessage, TutorContext } from '@/services/tutor';
import { Button, Icon, MathText, cx } from '@/ui';
import s from './Tutor.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  context: TutorContext;
  onMessage: (role: 'student' | 'tutor', text: string) => void;
  onHintRevealed: () => void;
  /** A message the tutor already said outside the drawer (a nudge); the chat continues from it. */
  intro?: string | null;
}

export function TutorDrawer({ open, onClose, context, onMessage, onHintRevealed, intro }: Props) {
  const { t } = useI18n();
  const { tutor } = useServices();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [{ id: 'hello', role: 'tutor', text: t('student.tutor.hello') }]);
  const [suggestions, setSuggestions] = useState<string[]>(() => [t('student.tutor.s1'), t('student.tutor.s2'), t('student.tutor.s3')]);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!intro) return;
    setMessages((m) => {
      if (m.some((x) => x.text === intro)) return m;
      const said: ChatMessage = { id: createId('m'), role: 'tutor', text: intro };
      return m.length === 1 && m[0].id === 'hello' ? [said] : [...m, said];
    });
  }, [intro]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    const mine: ChatMessage = { id: createId('m'), role: 'student', text: clean };
    const history = [...messages, mine];
    setMessages(history);
    setDraft('');
    setSuggestions([]);
    onMessage('student', clean);
    setTyping(true);

    const started = Date.now();
    const reply = await tutor.reply(context, history, clean);
    // A short, natural pause so replies don't feel robotic.
    const wait = Math.max(0, 650 + Math.min(900, reply.text.length * 6) - (Date.now() - started));
    await new Promise((r) => setTimeout(r, wait));

    setTyping(false);
    setMessages((m) => [...m, { id: createId('m'), role: 'tutor', text: reply.text }]);
    setSuggestions(reply.suggestions ?? []);
    onMessage('tutor', reply.text);
    if (reply.revealedHint) onHintRevealed();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };

  return (
    <>
      <div className={cx(s.scrim, open && s.scrimOpen)} onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        className={cx(s.drawer, open && s.open)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutor-title"
        aria-hidden={!open}
        // Keep the drawer out of the tab order while closed.
        {...(!open ? { inert: '' as unknown as boolean } : {})}
      >
        <header className={s.head}>
          <span className={s.avatar}>
            <Icon name="sparkles" size={18} />
          </span>
          <div className="grow">
            <h2 id="tutor-title" style={{ fontSize: 16 }}>
              {t('student.tutor.title')}
            </h2>
            <p className="tiny subtle row" style={{ gap: 5 }}>
              <span className="live-dot" /> {t('student.tutor.status')}
            </p>
          </div>
          <Button variant="ghost" iconOnly size="sm" icon="x" aria-label={t('common.close')} onClick={onClose} />
        </header>

        <div className={s.context}>
          <span className="tiny subtle">{t('student.tutor.about')}</span>
          <MathText text={context.task.prompt[context.locale]} className={s.contextPrompt} />
        </div>

        <div ref={listRef} className={s.list} aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={cx(s.msg, m.role === 'student' ? s.mine : s.theirs)}>
              <MathText text={m.text} />
            </div>
          ))}
          {typing && (
            <div className={cx(s.msg, s.theirs, s.typing)} aria-label={t('student.tutor.typing')}>
              <span />
              <span />
              <span />
            </div>
          )}
        </div>

        {suggestions.length > 0 && (
          <div className={s.suggestions}>
            {suggestions.map((sug) => (
              <button key={sug} type="button" className={s.chip} onClick={() => void send(sug)}>
                {sug}
              </button>
            ))}
          </div>
        )}

        <form className={s.composer} onSubmit={onSubmit}>
          <textarea
            ref={inputRef}
            className={s.textarea}
            value={draft}
            rows={1}
            placeholder={t('student.tutor.placeholder')}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void send(draft);
              }
            }}
            aria-label={t('student.tutor.placeholder')}
          />
          <Button type="submit" variant="primary" iconOnly icon="send" aria-label={t('student.tutor.send')} disabled={!draft.trim() || typing} />
        </form>
        <p className={s.privacy}>
          <Icon name="shield" size={13} /> {t('student.tutor.privacy')}
        </p>
      </div>
    </>
  );
}
