export function Stars({ rating, count }: { rating?: number; count?: number }) {
  if (rating === undefined || rating === null) {
    return <span className="stars stars--none">Aucune note</span>;
  }
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span className="stars" title={`${rating.toFixed(1)} sur 5`}>
      <span className="stars__track" aria-hidden>
        ★★★★★
        <span className="stars__fill" style={{ width: `${pct}%` }}>
          ★★★★★
        </span>
      </span>
      <span className="stars__value">{rating.toFixed(1)}</span>
      {count !== undefined && <span className="stars__count">({count} avis)</span>}
    </span>
  );
}
