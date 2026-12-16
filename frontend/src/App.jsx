import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { takeRecoveryRedirect } from "./config/passwordRecovery";
import ChatPage from "./pages/ChatPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import NewPasswordPage from "./pages/NewPasswordPage";
import RegulationsPage from "./pages/RegulationsPage";
import SignupPage from "./pages/SignupPage";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/useAuth";
import { ChatProvider } from "./context/ChatContext";

const NEW_PASSWORD_PATH = "/nouveau-mot-de-passe";

const PasswordRecoveryRedirect = () => {
  const { passwordRecoveryStatus } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (passwordRecoveryStatus === "active" && takeRecoveryRedirect() && pathname !== NEW_PASSWORD_PATH) {
      navigate(NEW_PASSWORD_PATH, { replace: true });
    }
  }, [passwordRecoveryStatus, pathname, navigate]);

  return null;
};

function App() {
  return (
    <AuthProvider>
      <ChatProvider>
        <PasswordRecoveryRedirect />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
          <Route path={NEW_PASSWORD_PATH} element={<NewPasswordPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/regulations" element={<RegulationsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ChatProvider>
    </AuthProvider>
  );
}

export default App;
