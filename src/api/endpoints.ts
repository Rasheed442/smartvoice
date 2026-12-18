export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

export const ENDPOINTS = {
  auth: {
    login: "/admin/auth/login",
  },
  tenants: {
    base: "/tenants",
    byId: (id: string) => `/tenants/${id}`,
    status: (id: string) => `/tenants/${id}/status`,
    operators: (tenantId: string) => `/tenants/${tenantId}/operators`,
    operatorCapabilities: (tenantId: string, tenantOperatorId: string) =>
      `/tenants/${tenantId}/operators/${tenantOperatorId}/capabilities`,
    operatorCapability: (tenantId: string, tenantOperatorId: string, capability: string = "USSD") =>
      `/tenants/${tenantId}/operators/${tenantOperatorId}/capabilities/${capability}`,
    operatorProducts: (tenantId: string, tenantOperatorId: string) =>
      `/tenants/${tenantId}/operators/${tenantOperatorId}/products`,
    operatorAvailableProducts: (tenantId: string, operatorId: string) =>
      `/tenants/${tenantId}/operators/${operatorId}/products/available`,
    subscriptionPlans: (tenantId: string, tenantOperatorId: string, productId: string) =>
      `/tenants/${tenantId}/operators/${tenantOperatorId}/products/${productId}/subscription-plans`,
    subscriptionPlanById: (
      tenantId: string,
      tenantOperatorId: string,
      productId: string,
      planId: string
    ) =>
      `/tenants/${tenantId}/operators/${tenantOperatorId}/products/${productId}/subscription-plans/${planId}`,
    subscriptionPlanEnable: (
      tenantId: string,
      tenantOperatorId: string,
      productId: string,
      planId: string
    ) =>
      `/tenants/${tenantId}/operators/${tenantOperatorId}/products/${productId}/subscription-plans/${planId}/enable`,
    subscribers: (tenantId: string) => `/tenants/${tenantId}/subscribers`,
    subscriberById: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}`,
    subscriberProfile: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/profile`,
    subscriberMsisdns: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/msisdns`,
    subscriberMsisdnPrimary: (tenantId: string, subscriberId: string, msisdnId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/msisdns/${msisdnId}/primary`,
    subscriberMsisdnById: (tenantId: string, subscriberId: string, msisdnId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/msisdns/${msisdnId}`,
    subscriberConsents: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/consents`,
    subscriberOtpRequest: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/verification/otp`,
    subscriberOtpVerify: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/verification/otp/verify`,
    subscriberSuspend: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/suspend`,
    subscriberReactivate: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/reactivate`,
    subscriberDeactivate: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/deactivate`,
    subscriberStatusHistory: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/status-history`,
    subscriberSubscriptions: (tenantId: string, subscriberId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/subscriptions`,
    subscriberSubscriptionById: (tenantId: string, subscriberId: string, subscriptionId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/subscriptions/${subscriptionId}`,
    subscriberSubscriptionActivate: (tenantId: string, subscriberId: string, subscriptionId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/subscriptions/${subscriptionId}/activate`,
    subscriberSubscriptionContentSubmissions: (tenantId: string, subscriberId: string, subscriptionId: string) =>
      `/tenants/${tenantId}/subscribers/${subscriberId}/subscriptions/${subscriptionId}/content-submissions`,
  },
  operators: {
    base: "/operators",
    byId: (id: string) => `/operators/${id}`,
    capability: (tenantId: string, operatorTenantId: string, capability: string = "USSD") =>
      `/tenants/${tenantId}/operators/${operatorTenantId}/capabilities/${capability}`,
  },
  products: {
    base: "/products",
    capabilityRequirements: (productId: string) =>
      `/products/${productId}/capability-requirements`,
  },
  musicCatalogue: {
    styles: "/admin/music-catalogue/styles",
    styleById: (id: string) => `/admin/music-catalogue/styles/${id}`,
    styleActivate: (id: string) => `/admin/music-catalogue/styles/${id}/activate`,
    styleDeactivate: (id: string) => `/admin/music-catalogue/styles/${id}/deactivate`,
    tracks: "/admin/music-catalogue/tracks",
    trackById: (id: string) => `/admin/music-catalogue/tracks/${id}`,
    trackActivate: (id: string) => `/admin/music-catalogue/tracks/${id}/activate`,
    trackDeactivate: (id: string) => `/admin/music-catalogue/tracks/${id}/deactivate`,
    trackPrepare: (id: string) => `/admin/music-catalogue/tracks/${id}/prepare`,
    trackMetadata: (id: string) => `/admin/music-catalogue/tracks/${id}/metadata`,
    trackLicence: (id: string) => `/admin/music-catalogue/tracks/${id}/licence`,
    trackLicenceVerify: (id: string) => `/admin/music-catalogue/tracks/${id}/licence/verify`,
    trackLicenceRevoke: (id: string) => `/admin/music-catalogue/tracks/${id}/licence/revoke`,
    summary: "/admin/music-catalogue/summary",
  },
  platformAudio: {
    voices: "/audio/voices",
    languages: "/audio/voices/languages",
  },
  audioComposition: {
    summary: "/admin/audio-composition/summary",
    profiles: "/admin/audio-composition/profiles",
    jobs: "/admin/audio-composition/jobs",
    jobById: (id: string) => `/admin/audio-composition/jobs/${id}`,
    jobOutput: (id: string) => `/admin/audio-composition/jobs/${id}/output`,
    recoverArtifact: "/admin/audio-composition/source-artifacts/recover",
  },
  demoInvitations: {
    base: "/admin/demo-invitations",
    byTenant: (tenantId: string) => `/admin/demo-invitations?tenantId=${encodeURIComponent(tenantId)}`,
    revoke: (invitationId: string) => `/admin/demo-invitations/${invitationId}/revoke`,
  },
} as const;
