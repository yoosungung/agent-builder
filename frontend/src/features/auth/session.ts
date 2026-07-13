import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiJson } from "../../lib/api";

export interface MeSession {
  user_id: number;
  username: string;
  tenant: string;
  role: string;
  must_change_password: boolean;
}

export function useSession() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => apiJson<MeSession>("/api/me"),
    retry: false,
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return async () => {
    await apiJson("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    qc.clear();
    window.location.href = "/login";
  };
}
