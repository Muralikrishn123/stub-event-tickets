/** A thin gauge that fills as seats sell, with a "seats left" caption. */
export default function SeatGauge({ seatsAvailable, totalSeats, barClass = 'bg-stamp' }) {
  const total = Math.max(totalSeats ?? seatsAvailable, seatsAvailable, 1);
  const soldPercent = Math.round(((total - seatsAvailable) / total) * 100);
  const low = seatsAvailable > 0 && seatsAvailable <= 10;

  let caption = `${seatsAvailable} seats left`;
  if (seatsAvailable === 1) caption = '1 seat left';
  if (seatsAvailable === 0) caption = 'No seats left';

  return (
    <div className="w-full">
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-current/15"
        role="meter"
        aria-label="Seats sold"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={soldPercent}
      >
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${soldPercent}%` }} />
      </div>
      <p className={`mt-1.5 font-mono text-[11px] tracking-wide ${low ? 'font-bold' : 'opacity-75'}`}>
        {low ? `Only ${caption}` : caption}
      </p>
    </div>
  );
}
