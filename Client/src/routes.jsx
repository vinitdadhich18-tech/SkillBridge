import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import RoleRoute from "./auth/RoleRoute.jsx";
import JobDetail from "./pages/JobDetail.jsx";
import Jobs from "./pages/Jobs.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import NotFound from "./pages/NotFound.jsx";
import Signup from "./pages/Signup.jsx";
import StudentDashboard from "./pages/student/Dashboard.jsx";
import StudentProfile from "./pages/student/Profile.jsx";

function PlaceholderPage({ title }) {
  return (
    <main className="container">
      <h1>{title}</h1>
    </main>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/jobs" element={<Jobs />} />
      <Route path="/jobs/:id" element={<JobDetail />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute role="student" />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/jobs" element={<Jobs />} />
          <Route path="/student/jobs/:id" element={<JobDetail />} />
          <Route
            path="/student/recommended"
            element={<PlaceholderPage title="Recommended Jobs" />}
          />
          <Route
            path="/student/applications"
            element={<PlaceholderPage title="My Applications" />}
          />
          <Route path="/student/profile" element={<StudentProfile />} />
        </Route>

        <Route element={<RoleRoute role="recruiter" />}>
          <Route
            path="/recruiter"
            element={<PlaceholderPage title="Recruiter Area" />}
          />
          <Route
            path="/recruiter/jobs/new"
            element={<PlaceholderPage title="Post a Job" />}
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
