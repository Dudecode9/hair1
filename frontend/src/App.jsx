import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import UserPage from "./pages/UserPage";
import DirectorDashboard from "./pages/DirectorDashboard";
import KnowledgeBase from "./pages/KnowledgeBase";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Requisites from "./pages/Requisites";
import ProtectedRoute from "./auth/ProtectedRoute";

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin-login" element={<AdminLogin />} />
      <Route
        path="/admin-dashboard"
        element={(
          <ProtectedRoute role="admin">
            <AdminDashboard />
          </ProtectedRoute>
        )}
      />
      <Route
        path="/director-dashboard"
        element={(
          <ProtectedRoute role="director">
            <DirectorDashboard />
          </ProtectedRoute>
        )}
      />
      <Route path="/user" element={<UserPage />} />
      <Route path="/knowledge" element={<KnowledgeBase />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/requisites" element={<Requisites />} />
    </Routes>
  );
}

export default App;
