export {
  getTenantFromRequest,
  getAppSettings,
  updateAppSettings,
  type TenantContext,
} from './resolver';

export {
  TenantProvider,
  useTenant,
  useRequiredTenant,
  useIsMainSite,
  type ClientTenantConfig,
} from './context';
