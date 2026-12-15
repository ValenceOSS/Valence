import { AdminAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/components/AdminAt/AdminAt';

/**
 * The app's own admin, open at the server's log.
 */
const LogsFeature = () => <AdminAt at="/admin/jobs?view=logs" />;

LogsFeature.displayName = 'LogsFeature';

export { LogsFeature };
