import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getJobs } from "../api/jobs.js";
import Button from "../components/Button.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import JobCard from "../components/JobCard.jsx";
import Pagination from "../components/Pagination.jsx";
import Spinner from "../components/Spinner.jsx";
import { EXPERIENCE_LEVELS, JOB_TYPES } from "../utils/constants.js";

export default function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get("search") || "";
  const urlLocation = searchParams.get("location") || "";
  const urlJobType = searchParams.get("jobType") || "";
  const urlExperienceLevel = searchParams.get("experienceLevel") || "";
  const urlPage = Math.max(parseInt(searchParams.get("page") || "1", 10) || 1, 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [locationInput, setLocationInput] = useState(urlLocation);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [prevUrlLocation, setPrevUrlLocation] = useState(urlLocation);

  // Keep controlled inputs synchronized when URL changes via browser navigation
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

  // Debounce text inputs (~400ms)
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

  return (
    <main className="container">
      <section className="page-card">
        <h1>Browse Jobs</h1>
        <p className="muted-text">
          Search open roles by keyword, location, job type, and experience level.
        </p>

        <form
          className="filters-grid"
          onSubmit={(e) => e.preventDefault()}
          aria-label="Job filters"
        >
          <div className="form-field">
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
        </form>

        {hasActiveFilters && (
          <div className="filter-actions">
            <Button type="button" variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}
      </section>

      <div className="jobs-results">
        {loading && <Spinner label="Loading jobs..." />}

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
