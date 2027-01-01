import { useEffect, useState } from 'react';
import type { LandingCopy } from '../../../lib/content/types';

type Schedule = LandingCopy['contact']['schedule'];
const eastern = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  timeZoneName: 'short',
});

export function easternZone(date: Date) {
  return eastern.formatToParts(date).find(({ type }) => type === 'timeZoneName')?.value;
}

export function CallHours({ schedule }: { schedule: Schedule }) {
  // The static page lists both seasons. Select the current one after hydration.
  const [zone, setZone] = useState<string>();
  useEffect(() => {
    const refresh = () => setZone(easternZone(new Date()));
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function row(label: string, [weekdays, saturday]: string[]) {
    return (
      <tr>
        <th scope="row">{label}</th>
        <td>{weekdays}</td>
        <td>{saturday}</td>
      </tr>
    );
  }

  return (
    <table className="call-hours">
      <thead>
        <tr>
          <th scope="col">{schedule.label}</th>
          <th scope="col">{schedule.weekdays}</th>
          <th scope="col">{schedule.saturday}</th>
        </tr>
      </thead>
      <tbody>
        {row('Santo Domingo', schedule.local)}
        {zone !== 'EDT' && row(`${schedule.eastern} (EST)`, schedule.standard)}
        {zone !== 'EST' && row(`${schedule.eastern} (EDT)`, schedule.local)}
      </tbody>
    </table>
  );
}
