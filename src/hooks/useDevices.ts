import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import type { Device } from "@/lib/devices";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

/** Aparelhos com a conta aberta. `every`: confere sozinho de tempos em tempos. */
export const useDevices = ({ enabled = true, every }: { enabled?: boolean; every?: number | false } = {}) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["devices", user?.id], enabled: enabled && !!user, refetchInterval: every,
    queryFn: async (): Promise<Device[]> => {
      const { data, error } = await db.rpc("my_devices");
      if (error) throw error;
      return data ?? [];
    },
  });
  /** Sem `id`, desconecta todos menos este. */
  const drop = async (id?: string) => {
    const { error } = await db.rpc("drop_devices", id ? { _id: id } : {});
    if (error) throw error;
    await Promise.all([query.refetch(), qc.invalidateQueries({ queryKey: ["couple-where"] })]);
  };
  return { ...query, devices: query.data ?? [], drop };
};
