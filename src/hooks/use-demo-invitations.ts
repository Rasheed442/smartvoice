import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createDemoInvitation,
  getDemoInvitations,
  revokeDemoInvitation,
} from "@/api/demo-invitations";
import type { CreateDemoInvitationPayload } from "@/types/demo-invitation";

export const demoInvitationKeys = {
  all: ["demo-invitations"] as const,
  lists: () => [...demoInvitationKeys.all, "list"] as const,
  list: (tenantId?: string) => [...demoInvitationKeys.lists(), tenantId || "ALL"] as const,
};

export function useDemoInvitations(tenantId?: string) {
  return useQuery({
    queryKey: demoInvitationKeys.list(tenantId),
    queryFn: () => getDemoInvitations(tenantId),
    enabled: Boolean(tenantId),
  });
}

export function useCreateDemoInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateDemoInvitationPayload) => createDemoInvitation(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: demoInvitationKeys.list(variables.tenantId),
      });
      queryClient.invalidateQueries({
        queryKey: demoInvitationKeys.lists(),
      });
    },
  });
}

export function useRevokeDemoInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ invitationId }: { invitationId: string; tenantId?: string }) =>
      revokeDemoInvitation(invitationId),
    onSuccess: (_, variables) => {
      if (variables.tenantId) {
        queryClient.invalidateQueries({
          queryKey: demoInvitationKeys.list(variables.tenantId),
        });
      }
      queryClient.invalidateQueries({
        queryKey: demoInvitationKeys.lists(),
      });
    },
  });
}

