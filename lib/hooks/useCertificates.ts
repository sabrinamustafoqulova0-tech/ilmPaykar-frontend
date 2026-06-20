import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { certificatesApi } from '../api/certificates'

const STALE = 2 * 60 * 1000

// ============ Certificates ============

export function useMyCertificates(params?: Parameters<typeof certificatesApi.my>[0]) {
  return useQuery({
    queryKey: ['my-certificates', params],
    queryFn: () => certificatesApi.my(params),
    staleTime: STALE,
  })
}

export function useCertificates(params?: Parameters<typeof certificatesApi.listAll>[0]) {
  return useQuery({
    queryKey: ['certificates', params],
    queryFn: () => certificatesApi.listAll(params),
    staleTime: STALE,
  })
}

export function useIssueCertificate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof certificatesApi.issue>[0]) => certificatesApi.issue(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['certificates'] }),
  })
}

export function useRevokeCertificate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) => certificatesApi.revoke(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['certificates'] })
      qc.invalidateQueries({ queryKey: ['certificate-stats'] })
    },
  })
}

export function useDeleteCertificate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => certificatesApi.deleteCertificate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['certificates'] })
      qc.invalidateQueries({ queryKey: ['certificate-stats'] })
      qc.invalidateQueries({ queryKey: ['my-certificates'] })
    },
  })
}

export function useRegeneratePdf() {
  return useMutation({
    mutationFn: (id: number) => certificatesApi.regeneratePdf(id),
  })
}

// ============ Templates ============

export function useTemplates(params?: Parameters<typeof certificatesApi.listTemplates>[0]) {
  return useQuery({
    queryKey: ['certificate-templates', params],
    queryFn: () => certificatesApi.listTemplates(params),
    staleTime: STALE,
  })
}

export function useCreateTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof certificatesApi.createTemplate>[0]) => certificatesApi.createTemplate(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['certificate-templates'] }),
  })
}

export function useUpdateTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Parameters<typeof certificatesApi.updateTemplate>[1] }) =>
      certificatesApi.updateTemplate(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['certificate-templates'] }),
  })
}

export function useDeleteTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => certificatesApi.deleteTemplate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['certificate-templates'] }),
  })
}

// ============ Badges ============

export function useBadges(params?: Parameters<typeof certificatesApi.listBadges>[0]) {
  return useQuery({ queryKey: ['badges', params], queryFn: () => certificatesApi.listBadges(params), staleTime: STALE })
}

export function useMyBadges() {
  return useQuery({ queryKey: ['my-badges'], queryFn: () => certificatesApi.myBadges(), staleTime: STALE })
}

export function useCreateBadge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof certificatesApi.createBadge>[0]) => certificatesApi.createBadge(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['badges'] }),
  })
}

export function useAwardBadge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, badgeId, reason }: { userId: number; badgeId: number; reason?: string }) =>
      certificatesApi.awardBadge(userId, badgeId, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['badges'] }),
  })
}

export function useRevokeBadge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userBadgeId, reason }: { userBadgeId: number; reason?: string }) =>
      certificatesApi.revokeBadge(userBadgeId, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['badges'] }),
  })
}

// ============ Stats ============

export function useCertificateStats() {
  return useQuery({ queryKey: ['certificate-stats'], queryFn: () => certificatesApi.getStats(), staleTime: STALE })
}

// ============ Expiring ============

export function useExpiringCertificates(days?: number) {
  return useQuery({
    queryKey: ['certificates-expiring', days],
    queryFn: () => certificatesApi.getExpiring(days),
    staleTime: STALE,
  })
}
