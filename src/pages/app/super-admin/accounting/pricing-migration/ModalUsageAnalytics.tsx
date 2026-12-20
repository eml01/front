import { handleError } from '@/utils';
import { Button, message, Modal, Spin } from 'antd';
import Axios from 'axios';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';

const API = process.env.REACT_APP_API_URL + '/v3/super-admin/accounting/pricing';

function formatEurLocal(centimes: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(centimes / 100);
}

/** Indicateurs par feature (1 = utilisé, 0 = non) */
export interface UsageFeatureFlags {
  weekView: number;
  serviceView: number;
  dayView: number;
  monthView: number;
  opsView: number;
  scheduleDuplication: number;
  schedulePrint: number;
  aiAutoPlanning: number;
  scheduleModels: number;
  skillsUsed: number;
  changeRequests: number;
  leaveRequests: number;
  sectionsAccess: number;
  tasksUsed: number;
  clockingValidation: number;
  autoBreaks: number;
  clockingPos: number;
  clockingMobile: number;
  gpsClocking: number;
  clockingRules: number;
  forecastTurnover: number;
  realTurnover: number;
  templates: number;
  signatures: number;
  timesheetsReports: number;
  payReports: number;
  attendenceSheets: number;
  activityReports: number;
  aiReports: number;
  dimonaApp: number;
  api: number;
  ssa: number;
}

export type UsageAnalyticsData = {
  periodStart: string;
  periodEnd: string;
  shyfts: number;
  clockings: number;
  shiftSwap: number;
  vacationRequests: number;
  contracts: number;
  generalDocuments: number;
  sections: number;
  skills: number;
  attributesCount?: number;
  schedules: number;
  requests: number;
  dimona?: number;
  scheduleDuplications?: number;
  // A. Compte & structure
  activeUsers?: number;
  departmentsCount?: number;
  sectionsTotal?: number;
  skillsTotal?: number;
  tasksTotal?: number;
  accountTenureMonths?: number | null;
  accountType?: string | null;
  isTrial?: boolean;
  currentMrrCentimes?: number | null;
  currentBilledUsers?: number | null;
  // B. Planning & pointage
  shiftsPublished?: number;
  shiftsDraft?: number;
  recurringShifts?: number;
  clockingsPos?: number;
  clockingsMobile?: number;
  clockingsWeb?: number;
  gpsClockings?: number;
  departmentsWithClocking?: number;
  plannedHours?: number;
  clockedHours?: number;
  // C. RH & contrats
  contractsActive?: number;
  contractsSigned?: number;
  contractsByType?: Record<string, number>;
  documentSignatures?: number;
  absenceTypes?: number;
  dimonaAutoEnabled?: boolean;
  // D. Intégrations & engagement
  posTerminals?: number;
  turnoverIntegrations?: string[];
  turnoverIntegrationsCount?: number;
  hrPartnersActive?: number;
  marketplaceAppsCount?: number;
  swapRequests?: number;
  changeRequests?: number;
} & Partial<UsageFeatureFlags>;

/** Données pré-calculées (accounting_customer_suggested) depuis GET suggested-pricing */
export interface SuggestedPricingData {
  suggestedPackId: number | null;
  suggestedPackName: string | null;
  suggestedReferencePackId: number | null;
  suggestedReferencePackName: string | null;
  suggestedExtraFeatureIds: number[];
  suggestedTotalUsers: number | null;
  suggestedExplanation: string | null;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  accountId: string;
  accountName: string;
  /** Usage pré-chargé (optionnel). Sinon chargé via GET usage-analytics. La suggestion pack vient de suggested-pricing. */
  preloadedData?: UsageAnalyticsData | null;
  loadingUsageAnalytics?: boolean;
  /** Appelé quand une suggestion est regénérée en live (pour remonter la nouvelle suggestion au parent). */
  onSuggestionRegenerated?: (data: SuggestedPricingData) => void;
}

const STAT_LABELS: Record<string, string> = {
  shyfts: 'Shyfts',
  clockings: 'Pointages',
  vacationRequests: 'Demandes de congés',
  requests: 'Demandes de modifications',
  contracts: 'Contrats',
  generalDocuments: 'Documents',
  sections: 'Sections',
  skills: 'Compétences',
  attributesCount: 'Attributs',
  schedules: "Modèles d'horaires",
  shiftSwap: 'Shift swap',
  dimona: 'Dimona',
  scheduleDuplications: 'Duplication de plannings',
};

const STAT_KEYS_ORDER: (keyof UsageAnalyticsData)[] = [
  'shyfts',
  'clockings',
  'shiftSwap',
  'vacationRequests',
  'requests',
  'contracts',
  'generalDocuments',
  'sections',
  'skills',
  'attributesCount',
  'schedules',
  'dimona',
  'scheduleDuplications',
];

const FEATURE_FLAG_LABELS: Record<keyof UsageFeatureFlags, string> = {
  weekView: 'Vue semaine',
  serviceView: 'Vue services',
  dayView: 'Vue jour',
  monthView: 'Vue mois',
  opsView: 'Vue ops',
  scheduleDuplication: 'Duplication de plannings',
  schedulePrint: 'Impression planning',
  aiAutoPlanning: 'AI auto-planning',
  scheduleModels: "Modèles d'horaires (accès)",
  skillsUsed: 'Compétences',
  changeRequests: 'Demandes de modification',
  leaveRequests: 'Demandes de congés',
  sectionsAccess: 'Accès sections',
  tasksUsed: 'Tâches',
  clockingValidation: 'Validation pointages',
  autoBreaks: 'Pauses auto',
  clockingPos: 'Pointage POS',
  clockingMobile: 'Pointage mobile',
  gpsClocking: 'Pointage GPS',
  clockingRules: 'Règles horaires',
  forecastTurnover: 'CA prévisionnel',
  realTurnover: 'CA réel',
  templates: 'Templates',
  signatures: 'Signatures',
  timesheetsReports: 'Rapports feuilles de temps',
  payReports: 'Rapports paie (FR)',
  attendenceSheets: 'Feuilles de présence',
  activityReports: "Rapports d'activité",
  aiReports: 'Rapports AI',
  dimonaApp: 'App Dimona',
  api: 'API',
  ssa: 'SSA',
};

/** Features qui ont un compteur dans "Compteurs" : ne pas les afficher dans "Features activées" */
const FEATURE_FLAG_KEYS_WITH_COUNT: (keyof UsageFeatureFlags)[] = ['scheduleDuplication'];

/** Uniquement les features sans count (paramètre activé ou pas) pour la section "Features activées" */
const FEATURE_FLAG_KEYS_ACTIVE_ONLY = (Object.keys(FEATURE_FLAG_LABELS) as (keyof UsageFeatureFlags)[]).filter(
  (key) => !FEATURE_FLAG_KEYS_WITH_COUNT.includes(key),
);

const ModalUsageAnalytics: React.FC<Props> = ({
  visible,
  onClose,
  accountId,
  accountName,
  preloadedData = null,
  loadingUsageAnalytics = false,
  onSuggestionRegenerated,
}) => {
  const [usageData, setUsageData] = useState<UsageAnalyticsData | null>(null);
  const [suggestedData, setSuggestedData] = useState<SuggestedPricingData | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [loadingSuggested, setLoadingSuggested] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const handleRegenerate = () => {
    setRegenerating(true);
    Axios.post<SuggestedPricingData>(`${API}/accounts/${accountId}/suggested-pricing/regenerate`)
      .then(({ data: res }) => {
        setSuggestedData(res);
        if (onSuggestionRegenerated) onSuggestionRegenerated(res);
        message.success('Suggestion regénérée');
      })
      .catch(handleError)
      .finally(() => setRegenerating(false));
  };

  const hasPreloaded = preloadedData != null;
  const loading = loadingUsageAnalytics || loadingUsage || loadingSuggested;
  const usage: UsageAnalyticsData | null = hasPreloaded ? preloadedData : usageData;

  useEffect(() => {
    if (visible && accountId) {
      if (!hasPreloaded && !loadingUsageAnalytics) {
        setLoadingUsage(true);
        setUsageData(null);
        Axios.get<UsageAnalyticsData>(`${API}/accounts/${accountId}/usage-analytics`)
          .then(({ data: res }) => setUsageData(res))
          .catch(handleError)
          .finally(() => setLoadingUsage(false));
      }
      setLoadingSuggested(true);
      setSuggestedData(null);
      Axios.get<SuggestedPricingData>(`${API}/accounts/${accountId}/suggested-pricing`)
        .then(({ data: res }) => setSuggestedData(res))
        .catch(handleError)
        .finally(() => setLoadingSuggested(false));
    }
  }, [visible, accountId, hasPreloaded, loadingUsageAnalytics]);

  const hasSuggestion =
    suggestedData &&
    suggestedData.suggestedPackId != null &&
    suggestedData.suggestedPackName != null &&
    suggestedData.suggestedExplanation != null;

  return (
    <Modal
      title={`Usage analytics — ${accountName}`}
      visible={visible}
      onCancel={onClose}
      footer={null}
      width="92%"
      style={{ maxWidth: 1180 }}
      bodyStyle={{ maxHeight: 'calc(100vh - 160px)', overflowY: 'auto' }}
      destroyOnClose
      centered
    >
      <Spin spinning={loading}>
        {usage && (
          <>
            {hasSuggestion && (
              <SuggestionCardWrapper>
                <SuggestionCardInner>
                  <SuggestionBadge>Suggestion enregistrée</SuggestionBadge>
                  <SuggestionTitle>Pack suggéré : {suggestedData!.suggestedPackName}</SuggestionTitle>
                  {suggestedData!.suggestedReferencePackId != null &&
                    suggestedData!.suggestedReferencePackName != null && (
                      <SuggestionRef>Pack de référence : {suggestedData!.suggestedReferencePackName}</SuggestionRef>
                    )}
                  {suggestedData!.suggestedTotalUsers != null && suggestedData!.suggestedTotalUsers > 0 && (
                    <SuggestionUsers>Utilisateurs : {suggestedData!.suggestedTotalUsers}</SuggestionUsers>
                  )}
                  {Array.isArray(suggestedData!.suggestedExtraFeatureIds) &&
                    suggestedData!.suggestedExtraFeatureIds.length > 0 && (
                      <SuggestionFeatures>
                        Features : {suggestedData!.suggestedExtraFeatureIds.length} option(s)
                      </SuggestionFeatures>
                    )}
                  <SuggestionExplanation>{suggestedData!.suggestedExplanation}</SuggestionExplanation>
                  <Button size="small" loading={regenerating} onClick={handleRegenerate} style={{ marginTop: 8 }}>
                    Regénérer la suggestion (IA)
                  </Button>
                </SuggestionCardInner>
              </SuggestionCardWrapper>
            )}
            {(loadingSuggested || regenerating) && !hasSuggestion && (
              <NoSuggestionHint>Analyse IA en cours… la suggestion de pack va s'afficher.</NoSuggestionHint>
            )}
            {!hasSuggestion && suggestedData && !loadingSuggested && !regenerating && (
              <NoSuggestionHint>Aucune suggestion disponible pour ce compte.</NoSuggestionHint>
            )}
            <Period>
              Période : du {usage.periodStart.slice(0, 10)} au {usage.periodEnd.slice(0, 10)}
            </Period>

            <SectionTitle>Compte &amp; structure</SectionTitle>
            <KvList>
              <KvRow>
                <KvLabel>Utilisateurs actifs</KvLabel>
                <KvValue>{usage.activeUsers ?? '—'}</KvValue>
              </KvRow>
              <KvRow>
                <KvLabel>Users facturés</KvLabel>
                <KvValue>{usage.currentBilledUsers ?? '—'}</KvValue>
              </KvRow>
              <KvRow>
                <KvLabel>MRR actuel</KvLabel>
                <KvValue>{usage.currentMrrCentimes != null ? formatEurLocal(usage.currentMrrCentimes) : '—'}</KvValue>
              </KvRow>
              <KvRow>
                <KvLabel>Ancienneté</KvLabel>
                <KvValue>{usage.accountTenureMonths != null ? `${usage.accountTenureMonths} mois` : '—'}</KvValue>
              </KvRow>
              <KvRow>
                <KvLabel>Type de compte</KvLabel>
                <KvValue>
                  {usage.accountType ?? '—'}
                  {usage.isTrial ? ' (trial)' : ''}
                </KvValue>
              </KvRow>
              <KvRow>
                <KvLabel>Départements</KvLabel>
                <KvValue>{usage.departmentsCount ?? '—'}</KvValue>
              </KvRow>
              <KvRow>
                <KvLabel>Sections configurées</KvLabel>
                <KvValue>{usage.sectionsTotal ?? '—'}</KvValue>
              </KvRow>
              <KvRow>
                <KvLabel>Compétences configurées</KvLabel>
                <KvValue>{usage.skillsTotal ?? '—'}</KvValue>
              </KvRow>
              <KvRow>
                <KvLabel>Tâches configurées</KvLabel>
                <KvValue>{usage.tasksTotal ?? '—'}</KvValue>
              </KvRow>
            </KvList>

            <SectionTitle>Planning &amp; pointage (3 derniers mois)</SectionTitle>
            <Grid>
              {[
                ['Shifts', usage.shyfts],
                ['Shifts publiés', usage.shiftsPublished],
                ['Shifts brouillon', usage.shiftsDraft],
                ['Shifts récurrents', usage.recurringShifts],
                ['Pointages', usage.clockings],
                ['Pointages POS', usage.clockingsPos],
                ['Pointages mobile', usage.clockingsMobile],
                ['Pointages web', usage.clockingsWeb],
                ['Heures planifiées', usage.plannedHours != null ? `${usage.plannedHours} h` : '—'],
                ['Heures pointées', usage.clockedHours != null ? `${usage.clockedHours} h` : '—'],
                ['Dépts avec pointage', usage.departmentsWithClocking],
                ['Duplications planning', usage.scheduleDuplications],
                ["Modèles d'horaires", usage.schedules],
              ].map(([label, value]) => (
                <StatCard key={String(label)}>
                  <StatLabel>{label}</StatLabel>
                  <StatValue>{value ?? '—'}</StatValue>
                </StatCard>
              ))}
            </Grid>

            <SectionTitle>RH &amp; contrats</SectionTitle>
            <Grid>
              {[
                ['Contrats actifs', usage.contractsActive],
                ['Contrats créés (3m)', usage.contracts],
                ['Contrats signés', usage.contractsSigned],
                ['Signatures docs', usage.documentSignatures],
                ['Demandes de congés', usage.vacationRequests],
                ["Types d'absences", usage.absenceTypes],
                ['Dimona (3m)', usage.dimona],
              ].map(([label, value]) => (
                <StatCard key={String(label)}>
                  <StatLabel>{label}</StatLabel>
                  <StatValue>{value ?? '—'}</StatValue>
                </StatCard>
              ))}
            </Grid>
            {usage.contractsByType && Object.keys(usage.contractsByType).length > 0 && (
              <ChipRow>
                {Object.entries(usage.contractsByType).map(([type, count]) => (
                  <Chip key={type}>
                    {type}: {count}
                  </Chip>
                ))}
              </ChipRow>
            )}
            {usage.dimonaAutoEnabled && (
              <ChipRow>
                <Chip>Dimona auto activée</Chip>
              </ChipRow>
            )}

            <SectionTitle>Intégrations &amp; engagement</SectionTitle>
            <Grid>
              {[
                ['Terminaux POS', usage.posTerminals],
                ['Partenaires RH', usage.hrPartnersActive],
                ['Apps marketplace', usage.marketplaceAppsCount],
                ['Demandes swap', usage.swapRequests],
                ['Demandes modif.', usage.changeRequests],
                ['Attributs utilisés', usage.attributesCount],
              ].map(([label, value]) => (
                <StatCard key={String(label)}>
                  <StatLabel>{label}</StatLabel>
                  <StatValue>{value ?? '—'}</StatValue>
                </StatCard>
              ))}
            </Grid>
            {usage.turnoverIntegrations && usage.turnoverIntegrations.length > 0 && (
              <ChipRow>
                {usage.turnoverIntegrations.map((n) => (
                  <Chip key={n}>{n}</Chip>
                ))}
              </ChipRow>
            )}

            {FEATURE_FLAG_KEYS_ACTIVE_ONLY.some((key) => usage[key] === 1) && (
              <>
                <SectionTitle>Features utilisées</SectionTitle>
                <FeatureFlagsList>
                  {FEATURE_FLAG_KEYS_ACTIVE_ONLY.filter((key) => usage[key] === 1).map((key) => (
                    <FeatureFlagItem key={key}>{FEATURE_FLAG_LABELS[key]}</FeatureFlagItem>
                  ))}
                </FeatureFlagsList>
              </>
            )}
          </>
        )}
      </Spin>
    </Modal>
  );
};

const SuggestionCardWrapper = styled.div`
  margin-bottom: 20px;
  border-radius: 12px;
  position: relative;
  overflow: hidden;
  padding: 2px;
  background: linear-gradient(90deg, #3f83f4, #d82f9a);
`;

const SuggestionCardInner = styled.div`
  position: relative;
  z-index: 1;
  padding: 14px 18px;
  background: #fff;
  border-radius: 10px;
  color: #262626;
`;

const SuggestionBadge = styled.span`
  position: absolute;
  top: 12px;
  right: 12px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #3f83f4;
`;

const SuggestionTitle = styled.div`
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #262626;
`;

const SuggestionRef = styled.div`
  font-size: 13px;
  color: #595959;
  margin-bottom: 4px;
`;

const SuggestionUsers = styled.div`
  font-size: 13px;
  color: #595959;
  margin-bottom: 4px;
`;

const SuggestionFeatures = styled.div`
  font-size: 13px;
  color: #595959;
  margin-bottom: 8px;
`;

const SuggestionExplanation = styled.p`
  font-size: 13px;
  line-height: 1.5;
  margin: 0;
  color: #595959;
`;

const NoSuggestionHint = styled.div`
  font-size: 13px;
  color: #8c8c8c;
  margin-bottom: 16px;
  font-style: italic;
`;

const Period = styled.div`
  color: #595959;
  font-size: 13px;
  margin-bottom: 16px;
`;

const SectionTitle = styled.h4`
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  margin: 0 0 12px 0;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 24px;
`;

const KvList = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px 32px;
  margin-bottom: 24px;
`;

const KvRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 13px;
  border-bottom: 1px dashed #f0f0f0;
  padding-bottom: 4px;
`;

const KvLabel = styled.span`
  color: #8c8c8c;
`;

const KvValue = styled.span`
  font-weight: 600;
  color: #262626;
`;

const ChipRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: -12px 0 24px 0;
`;

const Chip = styled.span`
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
  background: #f0f5ff;
  color: #2f54eb;
  border: 1px solid #adc6ff;
`;

const FeatureFlagsList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const FeatureFlagItem = styled.li`
  font-size: 12px;
  color: #262626;
  padding: 6px 12px;
  background: #e6f7ff;
  border: 1px solid #91d5ff;
  border-radius: 6px;
`;

const StatCard = styled.div`
  padding: 12px 16px;
  background: #fafafa;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
`;

const StatLabel = styled.div`
  font-size: 12px;
  color: #8c8c8c;
  margin-bottom: 4px;
`;

const StatValue = styled.div`
  font-size: 20px;
  font-weight: 600;
  color: #262626;
`;

export default ModalUsageAnalytics;
