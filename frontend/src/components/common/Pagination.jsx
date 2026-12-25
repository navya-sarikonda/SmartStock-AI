import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({
  page = 1,
  totalPages = 1,
  total = 0,
  limit = 10,
  onPageChange,
  onLimitChange,
}) => {
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  const pageNumbers = [];
  const windowStart = Math.max(1, page - 2);
  const windowEnd = Math.min(totalPages, page + 2);
  for (let i = windowStart; i <= windowEnd; i += 1) {
    pageNumbers.push(i);
  }

  return (
    <div className="pagination-bar">
      <div className="flex items-center gap-3 flex-wrap">
        <span>
          Showing <strong>{start}</strong>–<strong>{end}</strong> of <strong>{total}</strong> product(s)
        </span>
        <label className="flex items-center gap-2" style={{ fontSize: '0.8rem' }}>
          <span>Rows:</span>
          <select
            className="page-size-select"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            {[5, 10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="pagination-controls">
        <button
          type="button"
          className="page-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            className={`page-btn ${num === page ? 'active' : ''}`}
            onClick={() => onPageChange(num)}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          className="page-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;

