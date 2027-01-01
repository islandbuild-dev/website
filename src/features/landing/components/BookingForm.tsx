import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { LandingCopy, Locale } from '../../../lib/content/types';
import { Turnstile } from './Turnstile';

type Copy = LandingCopy['booking'];

function dateKey(date: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(date));
  const value = (type: string) => parts.find((part) => part.type === type)?.value;
  return [value('year'), value('month'), value('day')].join('-');
}

function calendarDays(month: string) {
  const first = new Date(month + '-01T00:00:00Z');
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  return [...Array<null>(offset).fill(null), ...Array.from({ length }, (_, index) =>
    month + '-' + String(index + 1).padStart(2, '0'))];
}

export function BookingForm({ text, lang, siteKey, emailDraft }: {
  text: Copy;
  lang: Locale;
  siteKey: string;
  emailDraft: string;
}) {
  const [slots, setSlots] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState('');
  const [pickedDate, setPickedDate] = useState('');
  const [pickedMonth, setPickedMonth] = useState('');
  const [selected, setSelected] = useState('');
  const [step, setStep] = useState<'time' | 'details' | 'complete' | 'uncertain'>('time');
  const [proof, setProof] = useState('');
  const [challenge, setChallenge] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [timeZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const time = new Intl.DateTimeFormat(lang, { timeZone, hour: 'numeric', minute: '2-digit' });
  const date = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' });
  const dateAndTime = new Intl.DateTimeFormat(lang, { timeZone, dateStyle: 'full', timeStyle: 'short' });
  const monthLabel = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const weekday = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', weekday: 'short' });
  const weekdays = Array.from({ length: 7 }, (_, index) => (
    <span key={index} aria-hidden="true">{weekday.format(Date.UTC(2024, 0, index + 1))}</span>
  ));

  useEffect(() => {
    if (previousStep.current !== step) heading.current?.focus();
    previousStep.current = step;
  }, [step]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/availability', { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error('Availability failed');
      const data = await response.json() as { slots: string[] };
      if (!Array.isArray(data.slots)) throw new Error('Invalid availability response');
      if (!controller.signal.aborted) setSlots(data.slots);
    }).catch(() => {
      if (!controller.signal.aborted) setNotice(text.unavailable);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [refresh, text.unavailable]);

  function reload(message = '') {
    setSlots([]);
    setNotice(message);
    setSelected('');
    setPickedDate('');
    setPickedMonth('');
    setStep('time');
    setLoading(true);
    setRefresh((count) => count + 1);
  }

  const verificationError = useCallback(() => {
    setProof('');
    setNotice(text.verification);
  }, [text.verification]);

  function resetProof() {
    setProof('');
    setChallenge((count) => count + 1);
  }

  async function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proof || submitting) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setNotice('');
    try {
      const response = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start: selected, name: form.get('name'), email: form.get('email'), proof }),
      });
      if (response.status === 201) {
        setStep('complete');
        return;
      }
      const { error } = await response.json() as { error: string };
      if (error === 'slot_taken') reload(text.slotTaken);
      else if (error === 'unconfirmed') setStep('uncertain');
      else setNotice(error === 'verification' ? text.verification : text.unavailable);
    } catch {
      setStep('uncertain');
    } finally {
      setSubmitting(false);
      resetProof();
    }
  }

  const groups = new Map<string, string[]>();
  for (const slot of slots) {
    const key = dateKey(slot, timeZone);
    const group = groups.get(key) ?? [];
    group.push(slot);
    groups.set(key, group);
  }
  const months = [...new Set([...groups.keys()].map((key) => key.slice(0, 7)))];
  const month = months.includes(pickedMonth) ? pickedMonth : months[0];
  const day = pickedDate.startsWith(month + '-') && groups.has(pickedDate)
    ? pickedDate
    : [...groups.keys()].find((key) => key.startsWith(month + '-'));
  const monthIndex = months.indexOf(month);

  return (
    <div className="booking-layout">
      <div className="booking-about">
        <p>{text.intro}</p>
        <p>{text.meeting}</p>
        <a href={emailDraft}>{text.email}</a>
      </div>
      <div className="booking-panel">
        {step === 'time' && (
          <>
            <h3 tabIndex={-1} ref={heading}>{text.choose}</h3>
            {notice && <p role="status">{notice}</p>}
            {loading && (
              <div className="booking-picker">
                <div aria-hidden="true">
                  <div className="booking-month booking-loading-month">
                    <span />
                    <div><span /><span /></div>
                  </div>
                  <div className="booking-days">
                    {weekdays}
                    {Array.from({ length: 35 }, (_, index) => (
                      <span key={index + 7} className="booking-loading-day" />
                    ))}
                  </div>
                </div>
                <div className="booking-times">
                  <p className="booking-loading-status" role="status">{text.loading}</p>
                  <div className="booking-times-list booking-loading-times" aria-hidden="true">
                    {Array.from({ length: 6 }, (_, index) => <span key={index} />)}
                  </div>
                </div>
              </div>
            )}
            {!loading && !day && (
              <>
                {!notice && <p>{text.empty}</p>}
                <button type="button" onClick={() => reload()}>{text.retry}</button>
              </>
            )}
            {day && (
              <>
                <div className="booking-picker">
                  <div>
                    <div className="booking-month">
                      <strong>{monthLabel.format(new Date(month + '-01T00:00:00Z'))}</strong>
                      <div>
                        <button type="button" aria-label={text.previousMonth} disabled={monthIndex <= 0}
                          onClick={() => { setPickedMonth(months[monthIndex - 1]); setSelected(''); }}>‹</button>
                        <button type="button" aria-label={text.nextMonth} disabled={monthIndex >= months.length - 1}
                          onClick={() => { setPickedMonth(months[monthIndex + 1]); setSelected(''); }}>›</button>
                      </div>
                    </div>
                    <div className="booking-days">
                      {weekdays}
                      {calendarDays(month).map((key, index) => key && groups.has(key) ? (
                        <button type="button" key={key} aria-label={date.format(new Date(key + 'T00:00:00Z'))}
                          aria-pressed={day === key}
                          onClick={() => { setPickedDate(key); setSelected(''); }}>{Number(key.slice(-2))}</button>
                      ) : <span key={key ?? index} aria-hidden="true">{key && Number(key.slice(-2))}</span>)}
                    </div>
                  </div>
                  <div className="booking-times">
                    <strong>{date.format(new Date(day + 'T00:00:00Z'))}</strong>
                    <div className="booking-times-list">
                      {groups.get(day)?.map((slot) => (
                        <button type="button" key={slot} aria-pressed={selected === slot}
                          onClick={() => setSelected(slot)}>{time.format(new Date(slot))}</button>
                      ))}
                    </div>
                    <button type="button" className="primary" disabled={!selected}
                      onClick={() => { setNotice(''); setStep('details'); }}>{text.continue}</button>
                  </div>
                </div>
              </>
            )}
            {(loading || day) && <p className="booking-zone">{text.zone} {timeZone.replaceAll('_', ' ')}</p>}
          </>
        )}
        {step === 'details' && (
          <>
            <h3 tabIndex={-1} ref={heading}>{text.details}</h3>
            <p>{dateAndTime.format(new Date(selected))}</p>
            {notice && <p role="alert">{notice}</p>}
            <form onSubmit={book}>
              <label>{text.name}<input name="name" autoComplete="name" required maxLength={100} /></label>
              <label>{text.address}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
              <Turnstile key={challenge} siteKey={siteKey} lang={lang} onToken={setProof} onError={verificationError} />
              <button type="submit" className="primary" disabled={submitting || !proof}>
                {submitting ? text.submitting : text.confirm}
              </button>
              <button type="button" disabled={submitting}
                onClick={() => { resetProof(); setNotice(''); setStep('time'); }}>{text.change}</button>
            </form>
          </>
        )}
        {step === 'complete' && (
          <div role="status">
            <h3 tabIndex={-1} ref={heading}>{text.complete}</h3>
            <p>{dateAndTime.format(new Date(selected))}</p>
            <p>{text.invite}</p>
          </div>
        )}
        {step === 'uncertain' && <h3 role="alert" tabIndex={-1} ref={heading}>{text.uncertain}</h3>}
      </div>
    </div>
  );
}
