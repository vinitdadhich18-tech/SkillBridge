import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const ROUTE_TITLES = [
  { match: /^\/$/, title: "SkillBridge" },
  { match: /^\/login$/, title: "Log in | SkillBridge" },
  { match: /^\/signup$/, title: "Sign up | SkillBridge" },
  { match: /^\/jobs$/, title: "Browse Jobs | SkillBridge" },
  { match: /^\/jobs\/[^/]+$/, title: "Job Details | SkillBridge" },
  { match: /^\/student$/, title: "Student Dashboard | SkillBridge" },
  { match: /^\/student\/jobs$/, title: "Browse Jobs | SkillBridge" },
  { match: /^\/student\/jobs\/[^/]+$/, title: "Job Details | SkillBridge" },
  { match: /^\/student\/recommended$/, title: "Recommended Jobs | SkillBridge" },
  { match: /^\/student\/applications$/, title: "My Applications | SkillBridge" },
  { match: /^\/student\/profile$/, title: "Student Profile | SkillBridge" },
  { match: /^\/recruiter$/, title: "Recruiter Dashboard | SkillBridge" },
  { match: /^\/recruiter\/jobs\/new$/, title: "Post a Job | SkillBridge" },
  { match: /^\/recruiter\/jobs\/[^/]+\/edit$/, title: "Edit Job | SkillBridge" },
  {
    match: /^\/recruiter\/jobs\/[^/]+\/applicants$/,
    title: "Job Applicants | SkillBridge",
  },
];

export default function RouteManager({ contentRef }) {
  const { pathname } = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    const matched = ROUTE_TITLES.find((entry) => entry.match.test(pathname));
    document.title = matched ? matched.title : "Page Not Found | SkillBridge";

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    contentRef?.current?.focus();
  }, [pathname, contentRef]);

  return null;
}
