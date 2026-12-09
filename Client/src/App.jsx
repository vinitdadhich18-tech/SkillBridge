import { AuthProvider } from "./auth/AuthContext.jsx";
import Navbar from "./components/Navbar.jsx";
import AppRoutes from "./routes.jsx";

export default function App() {
  return (
    <AuthProvider>
      <Navbar />
      <AppRoutes />
    </AuthProvider>
  );
}
