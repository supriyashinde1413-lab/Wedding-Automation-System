export type SupportedLanguage = "en" | "mr";

export type WeddingStatusKey =
  | "DRAFT"
  | "PLANNING"
  | "INVITATIONS_STARTED"
  | "RSVP_IN_PROGRESS"
  | "WEDDING_IN_PROGRESS"
  | "COMPLETED"
  | "ARCHIVED";

export type RoleKey = "SUPER_ADMIN" | "OWNER" | "COORDINATOR";

export interface CommonTranslations {
  languageLabel: string;
  englishOption: string;
  marathiOption: string;
  closeNotification: string;
  delete: string;
  cancel: string;
  saveChanges: string;
  saving: string;
  tbd: string;
  brideFallback: string;
  groomFallback: string;
  systemOperator: string;
  weddingOrgFallback: string;
  weddingStatus: Record<WeddingStatusKey, string>;
  roles: Record<RoleKey, string>;
}

export interface AuthTranslations {
  brandTitle: string;
  brandSubtitle: string;
  heroPill: string;
  heroHeadingPrefix: string;
  heroHeadingHighlight: string;
  heroHeadingSuffix: string;
  heroDescription: string;
  heroQuote: string;
  heroQuoteAuthor: string;
  heroMetricCelebrations: string;
  heroMetricUptime: string;
  portalBadge: string;
  registerTitle: string;
  loginTitle: string;
  registerSubtitle: string;
  loginSubtitle: string;
  tabSignIn: string;
  tabRegisterTenant: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  tenantNameLabel: string;
  tenantNamePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  showPassword: string;
  hidePassword: string;
  rememberDevice: string;
  forgotPassword: string;
  forgotPasswordNotice: string;
  registerSubmit: string;
  loginSubmit: string;
  alreadyActiveTenant: string;
  needWorkspace: string;
  switchToLogin: string;
  switchToRegister: string;
  securityBadge: string;
  copyright: string;
  authFailedFallback: string;
  authSuccessFallback: string;
  authErrorFallback: string;
}

export interface NavTranslations {
  brandTitle: string;
  brandSubtitle: string;
  closeSidebarLabel: string;
  toggleMenuLabel: string;
  navSectionTitle: string;
  dashboard: string;
  weddings: string;
  guests: string;
  events: string;
  invitations: string;
  rsvp: string;
  settings: string;
  superAdmin: string;
  tenantSelectorLabel: string;
  logout: string;
  logoutTitle: string;
  pageTitles: {
    dashboard: string;
    dashboardBreadcrumb: string;
  };
}

export interface DashboardTranslations {
  kpiTotalWeddings: string;
  kpiActivePortfoliosBadge: string;
  kpiActivePortfoliosSuffix: string;
  kpiEstimatedGuests: string;
  kpiEstimatedGuestsSub: string;
  kpiUpcomingEvents: string;
  kpiUpcomingEventsSub: string;
  kpiRsvpRate: string;
  kpiRsvpRateSub: string;
  addWeddingTitle: string;
  addWeddingDesc: string;
  weddingTitleLabel: string;
  weddingTitlePlaceholder: string;
  brideNameLabel: string;
  brideNamePlaceholder: string;
  groomNameLabel: string;
  groomNamePlaceholder: string;
  weddingDateLabel: string;
  addWeddingButton: string;
  coordinatorWorkspaceTitle: string;
  coordinatorWorkspaceDesc: string;
  directoryTitle: string;
  searchPlaceholder: string;
  manageAll: string;
  noWeddingsTitle: string;
  noWeddingsSearchDesc: string;
  noWeddingsOwnerEmptyDesc: string;
  noWeddingsCoordinatorEmptyDesc: string;
  colCoupleCelebration: string;
  colWeddingDate: string;
  colStatus: string;
  colActions: string;
  changeStatusTitle: string;
  deleteWeddingTitle: string;
  assignedAccess: string;
  assignedAccessTitle: string;
  recentActivityTitle: string;
  noActivityText: string;
  activityByPrefix: string;
  weddingCreatedFallback: string;
  weddingCreateFailedFallback: string;
  weddingStatusUpdatedFallback: string;
  weddingUpdateFailedFallback: string;
  weddingDeletedFallback: string;
  weddingDeleteFailedFallback: string;
}

export interface AppTranslations {
  common: CommonTranslations;
  auth: AuthTranslations;
  nav: NavTranslations;
  dashboard: DashboardTranslations;
}
