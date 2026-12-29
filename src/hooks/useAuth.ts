import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { neon } from "@/integrations/neon/client";

// Neon Auth has no sign-up trigger, so create the user's own rows here if missing.
const ensureUserRows = async (user: any) => {
  const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "";
  await Promise.all([
    neon.from("profiles").upsert(
      { user_id: user.id, email: user.email, full_name: String(name).slice(0, 100) },
      { onConflict: "user_id", ignoreDuplicates: true },
    ),
    neon.from("streaks").upsert({ user_id: user.id }, { onConflict: "user_id", ignoreDuplicates: true }),
  ]);
};

export const useAuth = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    neon.auth.getSession().then(async ({ data: { session } }) => {
      if (session) await ensureUserRows(session.user);
      if (!active) return;
      setUser(session?.user ?? null);
      setLoading(false);
      if (!session) navigate("/auth");
    });
    const { data: { subscription } } = neon.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") navigate("/auth");
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  return { user, loading };
};
