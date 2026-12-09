import Button from "./Button.jsx";

export default function Pagination({
  pagination,
  onPageChange,
  itemLabel = "jobs",
}) {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }

  const {
    currentPage,
    totalPages,
    totalJobs,
    totalApplications,
    hasPreviousPage,
    hasNextPage,
  } = pagination;

  const totalCount = totalJobs ?? totalApplications ?? 0;
  const canGoPrev = hasPreviousPage ?? currentPage > 1;
  const canGoNext = hasNextPage ?? currentPage < totalPages;

  return (
    <nav className="pagination-bar" aria-label="Pagination">
      <Button
        type="button"
        variant="secondary"
        disabled={!canGoPrev}
        onClick={() => onPageChange(currentPage - 1)}
      >
        Previous
      </Button>

      <span className="muted-text">
        Page {currentPage} of {totalPages} ({totalCount} {itemLabel})
      </span>

      <Button
        type="button"
        variant="secondary"
        disabled={!canGoNext}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
