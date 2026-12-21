import FestCard from '../components/fests/FestCard';

export default function HomePage({ fests, onOpenFest }) {
  return (
    <section className="content">
      <div className="recent-label">FESTS</div>

      <div className="recent-subtitle">
        Select a fest to explore its editions and notepads.
      </div>

      <div className="fest-grid fest-grid-home">
        {fests.map((fest) => (
          <FestCard
            key={fest.id}
            fest={fest}
            onClick={() => onOpenFest(fest)}
          />
        ))}
      </div>
    </section>
  );
}
