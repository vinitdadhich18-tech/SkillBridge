import { useState } from "react";
import { Link } from "react-router-dom";
import { RECRUITER_ITEMS, STUDENT_ITEMS } from "./navigationData.js";

export default function MegaMenu({
  id,
  open,
  onClose,
  onMouseEnter,
  onMouseLeave,
}) {
  const [activeItem, setActiveItem] = useState(STUDENT_ITEMS[0]);

  return (
    <div
      id={id}
      className={`mega-menu ${open ? "is-open" : ""}`}
      aria-hidden={!open}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="mega-menu-grid">
        <div className="mega-col">
          <p className="mega-heading">For students</p>
          <ul className="mega-list">
            {STUDENT_ITEMS.map((item) => (
              <li key={item.label}>
                <Link
                  to={item.to}
                  className="mega-item"
                  tabIndex={open ? undefined : -1}
                  onMouseEnter={() => setActiveItem(item)}
                  onFocus={() => setActiveItem(item)}
                  onClick={onClose}
                >
                  <span className="mega-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="3" y="4" width="18" height="16" rx="3" />
                      <path d="M7 9h10M7 13h6" />
                    </svg>
                  </span>
                  <span>
                    <span className="mega-item-title">{item.label}</span>
                    <span className="mega-item-desc">{item.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mega-col">
          <p className="mega-heading">For recruiters</p>
          <ul className="mega-list">
            {RECRUITER_ITEMS.map((item) => (
              <li key={item.label}>
                <Link
                  to={item.to}
                  className="mega-item"
                  tabIndex={open ? undefined : -1}
                  onMouseEnter={() => setActiveItem(item)}
                  onFocus={() => setActiveItem(item)}
                  onClick={onClose}
                >
                  <span className="mega-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
                    </svg>
                  </span>
                  <span>
                    <span className="mega-item-title">{item.label}</span>
                    <span className="mega-item-desc">{item.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <aside className="mega-preview" aria-label="Feature preview">
          <span className="mega-preview-eyebrow">SkillBridge workflow</span>
          <div className="mega-preview-card">
            <p className="mega-preview-title">{activeItem.previewTitle}</p>
            <p className="mega-preview-desc">{activeItem.description}</p>
            <div className="mega-preview-tags">
              {activeItem.previewTags.map((tag) => (
                <span key={tag} className="mega-preview-tag">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
