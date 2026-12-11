import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getJobs } from "../api/jobs.js";
import Button from "../components/Button.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import JobCard from "../components/JobCard.jsx";
import Pagination from "../components/Pagination.jsx";
import Card from "../components/ui/Card.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import { EXPERIENCE_LEVELS, JOB_TYPES } from "../utils/constants.js";
import "../styles/StudentPages.css";

export default function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const urlSearch = searchParams.get("search") || "";
  const urlLocation = searchParams.get("location") || "";
  const urlJobType = searchParams.get("jobType") || "";
  const urlExperienceLevel = searchParams.get("experienceLevel") || "";
  const urlPage = Math.max(parseInt(searchParams.get("page") || "1", 10) || 1, 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [locationInput, setLocationInput] = useState(urlLocation);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [prevUrlLocation, setPrevUrlLocation] = useState(urlLocation);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }
  if (urlLocation !== prevUrlLocation) {
    setPrevUrlLocation(urlLocation);
    setLocationInput(urlLocation);
  }

  const [result, setResult] = useState({
    key: null,
    jobs: [],
    pagination: null,
    error: "",
  });
  const [reloadKey, setReloadKey] = useState(0);

  const requestKey = `${urlSearch}|${urlLocation}|${urlJobType}|${urlExperienceLevel}|${urlPage}|${reloadKey}`;
  const loading = result.key !== requestKey;
  const { jobs, pagination, error } = result;

  const updateParams = useCallback(
    (updates, resetPage = true) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, val] of Object.entries(updates)) {
          if (val) {
            next.set(key, String(val));
          } else {
            next.delete(key);
          }
        }
        if (resetPage) {
          next.set("page", "1");
        }
        return next;
      });
    },
    [setSearchParams]
  );

  useEffect(() => {
    if (searchInput === urlSearch && locationInput === urlLocation) {
      return undefined;
    }

    const timer = setTimeout(() => {
      updateParams(
        {
          search: searchInput.trim(),
          location: locationInput.trim(),
        },
        true
      );
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, locationInput, urlSearch, urlLocation, updateParams]);

  useEffect(() => {
    let active = true;

    getJobs({
      search: urlSearch,
      location: urlLocation,
      jobType: urlJobType,
      experienceLevel: urlExperienceLevel,
      page: urlPage,
    })
      .then((data) => {
        if (!active) return;
        setResult({
          key: requestKey,
          jobs: data.jobs || [],
          pagination: data.pagination || null,
          error: "",
        });
      })
      .catch((err) => {
        if (!active) return;
        setResult({
          key: requestKey,
          jobs: [],
          pagination: null,
          error: err?.message || "Failed to load jobs.",
        });
      });

    return () => {
      active = false;
    };
  }, [
    requestKey,
    urlSearch,
    urlLocation,
    urlJobType,
    urlExperienceLevel,
    urlPage,
  ]);

  const hasActiveFilters = Boolean(
    urlSearch || urlLocation || urlJobType || urlExperienceLevel
  );

  const clearFilters = () => {
    setSearchInput("");
    setLocationInput("");
    setSearchParams({});
  };

  const totalJobsLabel =
    !loading && pagination && typeof pagination.totalJobs === "number"
      ? `${pagination.totalJobs} roles available`
      : "Search open roles by keyword, location, job type, and experience level.";

  return (
    <main className="app-shell-main">
      <PageHeader title="Browse Jobs" description={totalJobsLabel} />

      <section className="filters-card">
        <form
          className="filters-toolbar"
          onSubmit={(e) => e.preventDefault()}
          aria-label="Job filters"
        >
          <div className="filters-mobile-bar">
            <div className="form-field filters-mobile-search">
              <label htmlFor="jobs-search" className="form-label">
                Search
              </label>
              <input
                id="jobs-search"
                type="search"
                className="form-input"
                placeholder="Title, company, or keyword"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <Button
              type="button"
              variant="secondary"
              className="filters-drawer-toggle"
              aria-expanded={mobileFiltersOpen}
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
            >
              {mobileFiltersOpen ? "Hide filters" : "Filters"}
            </Button>
          </div>

          <div
            className={`filters-secondary ${mobileFiltersOpen ? "is-open" : ""}`}
          >
            <div className="form-field">
              <label htmlFor="jobs-location" className="form-label">
                Location
              </label>
              <input
                id="jobs-location"
                type="text"
                className="form-input"
                placeholder="City or Remote"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="jobs-type" className="form-label">
                Job Type
              </label>
              <select
                id="jobs-type"
                className="form-input"
                value={urlJobType}
                onChange={(e) => updateParams({ jobType: e.target.value }, true)}
              >
                <option value="">All job types</option>
                {JOB_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="jobs-experience" className="form-label">
                Experience Level
              </label>
              <select
                id="jobs-experience"
                className="form-input"
                value={urlExperienceLevel}
                onChange={(e) =>
                  updateParams({ experienceLevel: e.target.value }, true)
                }
              >
                <option value="">All experience levels</option>
                {EXPERIENCE_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>

        {hasActiveFilters && (
          <div className="active-filter-chips">
            {urlSearch && (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => {
                  setSearchInput("");
                  updateParams({ search: "" }, true);
                }}
              >
                Search: {urlSearch} &times;
              </button>
            )}
            {urlLocation && (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => {
                  setLocationInput("");
                  updateParams({ location: "" }, true);
                }}
              >
                Location: {urlLocation} &times;
              </button>
            )}
            {urlJobType && (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => updateParams({ jobType: "" }, true)}
              >
                Type: {urlJobType} &times;
              </button>
            )}
            {urlExperienceLevel && (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => updateParams({ experienceLevel: "" }, true)}
              >
                Level: {urlExperienceLevel} &times;
              </button>
            )}
            <Button type="button" variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}
      </section>

      <div className="jobs-results">
        {loading && (
          <div role="status" aria-live="polite" className="jobs-list">
            <span className="sr-only">Loading jobs...</span>
            {[0, 1, 2].map((idx) => (
              <Card key={idx} className="stack-sm">
                <Skeleton width="45%" height="1.5rem" />
                <Skeleton width="30%" height="1rem" />
                <Skeleton width="70%" height="1rem" />
              </Card>
            ))}
          </div>
        )}

        {!loading && error && (
          <ErrorMessage
            message={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        )}

        {!loading && !error && jobs.length === 0 && (
          <EmptyState
            title="No jobs match your filters."
            description={
              hasActiveFilters
                ? "Try clearing or adjusting your search filters."
                : "No job postings are available right now."
            }
            action={
              hasActiveFilters ? (
                <Button type="button" variant="secondary" onClick={clearFilters}>
                  Reset filters
                </Button>
              ) : null
            }
          />
        )}

        {!loading && !error && jobs.length > 0 && (
          <>
            <div className="jobs-list">
              {jobs.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
            <Pagination
              pagination={pagination}
              onPageChange={(nextPage) => updateParams({ page: nextPage }, false)}
            />
          </>
        )}
      </div>
    </main>
  );
}
