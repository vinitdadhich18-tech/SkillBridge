import Button from "./Button.jsx";

export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }

  const { currentPage, totalPages, totalJobs, hasPreviousPage, hasNextPage } =
    pagination;

  return (
    <nav className="pagination-bar" aria-label="Pagination">
      <Button
        type="button"
        variant="secondary"
        disabled={!hasPreviousPage}
        onClick={() => onPageChange(currentPage - 1)}
      >
        Previous
      </Button>

      <span className="muted-text">
        Page {currentPage} of {totalPages} ({totalJobs} jobs)
      </span>

      <Button
        type="button"
        variant="secondary"
        disabled={!hasNextPage}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
