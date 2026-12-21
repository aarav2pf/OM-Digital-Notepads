
import { ArrowLeft, Plus } from 'lucide-react';
import EditionCard from '../components/fests/EditionCard';

export default function EditionsPage({
  fest,
  editions,
  onBack,
  onOpenEdition,
  onCreateEdition,
  canManageEditions,
  onDeleteEdition,
  onEditEdition,
}) {
  return (
    <section className="content">
      <div className="edition-page-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={17} /> All Fests
        </button>

        <div className="page-heading edition-page-heading">
          <div className="recent-label">{fest.name}</div>
          <h1>Choose an Edition</h1>
          <p>Browse existing editions or create a new one.</p>
        </div>
      </div>

      <div className="edition-grid">
        {editions.map((edition) => (
          <EditionCard
            key={edition.id}
            edition={edition}
            onClick={() => onOpenEdition(edition)}
            canDelete={canManageEditions}
            onDelete={onDeleteEdition}
            onEdit={onEditEdition}
          />
        ))}

        {canManageEditions && (
          <button
            className="edition-card create-edition-card"
            onClick={onCreateEdition}
          >
            <div className="create-edition-icon">
              <Plus size={30} />
            </div>

            <div className="edition-card-info">
              <h2>Create New Edition</h2>
              <p>Add another year</p>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}
