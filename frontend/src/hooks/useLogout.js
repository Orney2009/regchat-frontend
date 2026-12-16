import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";

/** Ferme la session Supabase, oublie la conversation en cours et revient à l'accueil. */
export const useLogout = () => {
  const { signOut } = useAuth();
  const { resetConversation } = useChat();
  const navigate = useNavigate();

  return async () => {
    await signOut();
    // La conversation appartenait à l'utilisateur : la poursuivre en anonyme
    // serait refusée par l'API.
    resetConversation();
    navigate("/", { replace: true });
  };
};
