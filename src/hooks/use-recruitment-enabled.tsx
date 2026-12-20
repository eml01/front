import { useAppState } from '@/hooks/use-app-state';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';

/**
 * useRecruitmentEnabled — whether the account holds the Recruitment module.
 *
 * The Team menu entry (desktop and mobile) and the `/app/team/recruitment` route are shown to
 * every account. This hook picks what they lead to: the module, or the PRO upsell
 * (`RecruitmentUpsell`). It also gates the "Recruitment" access box on the collaborator screen.
 *
 * The candidate-facing pages (/companies/<slug>, /careers, /capture, /portal, the interview
 * and trial links) are deliberately NOT gated: a candidate has no account and no features, so
 * asking this hook there would take every careers page off the air.
 *
 * Availability follows the `recruitment` accounting feature, which reads the same for both
 * pricing models (`SLUG_TO_LEGACY_MAP['recruitment'] = 'recruitment'`, the marketplace app
 * name the old-pricing path checks):
 *
 *   - every PRO customer holds it (V3 migration 2026_10_07_090000_release_recruitment_to_pro_pack,
 *     and the pack copies it to customers switching to PRO afterwards)
 *   - anyone else can be granted it in /super-admin/accounting/account-options: the
 *     "Recrutement" switch under Accounting features for a new-pricing account, the
 *     "recruitment" app under Marketplace for an old-pricing one
 *
 * The recruitment API applies the same rule and answers 403 `pack_required` otherwise, which
 * `AccessGate` also turns into the upsell.
 *
 * Two escape hatches on top, both for environments rather than customers:
 *   - `REACT_APP_RECRUITMENT_ENABLED`: "true" forces it on (development, staging), "false"
 *     forces it off; unset means development is on and production asks the feature.
 *   - `REACT_APP_RECRUITMENT_BETA_ACCOUNTS`: comma-separated account ids let in without a
 *     grant. The API does not know this list, so it only opens the screens.
 */

const betaAccountIds = (process.env.REACT_APP_RECRUITMENT_BETA_ACCOUNTS ?? '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);

export const useRecruitmentEnabled = (): boolean => {
  const { activeDepartment, features } = useAppState();
  const flag = process.env.REACT_APP_RECRUITMENT_ENABLED;

  if (flag === 'true') return true;
  if (flag === 'false') return false;
  if (process.env.NODE_ENV !== 'production') return true;

  const accountId = activeDepartment?.accountId;
  if (accountId && betaAccountIds.includes(String(accountId))) return true;

  return !!features && hasFeature(features, FeatureSlug.RECRUITMENT);
};
