// Libraries
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Services
import {
  confirmMfaService,
  disableMfaService,
  getMfaStatusService,
  regenerateRecoveryCodesService,
  startMfaSetupService,
} from './two-step-verification.service';

// Types
import type { ConfirmMfaDto, MfaPasswordAndCodeDto } from '../types';

export const twoStepVerificationQueryKeys = {
  status: ['two-step-verification', 'status'] as const,
};

// `data` is `null` when the backend has the feature off, and the profile renders nothing. No retry: a 404 is an answer,
// not a hiccup, and a retry would only delay the page.
export function useMfaStatusQuery() {
  return useQuery({
    queryKey: twoStepVerificationQueryKeys.status,
    queryFn: async ({ signal }) => getMfaStatusService({ signal }),
    retry: false,
  });
}

// The mutations below carry secrets (the password, the key, the recovery codes) in their answer: `gcTime: 0` drops it from the
// mutation cache as soon as nobody observes it, and nothing here writes it to the query cache, Redux or storage.
export function useSetupMfaMutation() {
  return useMutation({
    mutationFn: ({ password, idempotencyKey }: { password: string; idempotencyKey: string }) =>
      startMfaSetupService(password, idempotencyKey),
    gcTime: 0,
  });
}

export function useConfirmMfaMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: ConfirmMfaDto; idempotencyKey: string }) =>
      confirmMfaService(body, idempotencyKey),
    gcTime: 0,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: twoStepVerificationQueryKeys.status });
    },
  });
}

export function useDisableMfaMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      body,
      idempotencyKey,
    }: {
      body: MfaPasswordAndCodeDto;
      idempotencyKey: string;
    }) => disableMfaService(body, idempotencyKey),
    gcTime: 0,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: twoStepVerificationQueryKeys.status });
    },
  });
}

export function useRegenerateRecoveryCodesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      body,
      idempotencyKey,
    }: {
      body: MfaPasswordAndCodeDto;
      idempotencyKey: string;
    }) => regenerateRecoveryCodesService(body, idempotencyKey),
    gcTime: 0,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: twoStepVerificationQueryKeys.status });
    },
  });
}
