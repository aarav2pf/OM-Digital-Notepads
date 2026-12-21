export default function FestCard({ fest, onClick }) {
  return (
    <button
      className="fest-card"
      onClick={onClick}
    >
      <div className="fest-card-image">
        {fest.cover_image ? (
          <img src={fest.cover_image} alt={fest.name} />
        ) : (
          <div className={`fest-placeholder ${fest.slug}`}>
            {fest.name}
          </div>
        )}
      </div>

      <div className="fest-card-info">
        <h2>{fest.name}</h2>
        <p>{fest.edition_count} editions</p>
      </div>
    </button>
  );
}