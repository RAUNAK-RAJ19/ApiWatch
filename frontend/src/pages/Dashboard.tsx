import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Text,
  Title1,
} from '@fluentui/react-components';
import {
  ArrowClockwiseRegular,
  CheckmarkCircleRegular,
  CloudRegular,
  ClockRegular,
  ErrorCircleRegular,
  HeartPulseRegular,
} from '@fluentui/react-icons';
import { apiClient } from '../api';
import type { CreateEndpointRequest, EndpointSummary } from '../api/types';
import { EndpointForm } from '../components/EndpointForm';
import { EndpointTable } from '../components/EndpointTable';

type PageState = 'loading' | 'error' | 'empty' | 'data';

function formatLatency(value: number | null): string {
  if (value === null) return 'Timeout';
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${value} ms`;
}

export function Dashboard() {
  const [endpoints, setEndpoints] = useState<EndpointSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingIds, setCheckingIds] = useState<string[]>([]);
  const [checkAllLoading, setCheckAllLoading] = useState(false);

  const loadEndpoints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEndpoints(await apiClient.listEndpoints());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load endpoints.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEndpoints();
  }, [loadEndpoints]);

  const pageState: PageState = loading ? 'loading' : error ? 'error' : endpoints.length === 0 ? 'empty' : 'data';
  const totals = useMemo(() => ({
    total: endpoints.length,
    healthy: endpoints.filter((item) => item.status === 'healthy').length,
    unhealthy: endpoints.filter((item) => item.status === 'unhealthy').length,
    notChecked: endpoints.filter((item) => item.status === null).length,
  }), [endpoints]);

  async function checkEndpoint(id: string) {
    setCheckingIds((current) => [...current, id]);
    try {
      await apiClient.checkEndpoint(id);
      await loadEndpoints();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Health check failed.');
    } finally {
      setCheckingIds((current) => current.filter((checkingId) => checkingId !== id));
    }
  }

  async function checkAll() {
    setCheckAllLoading(true);
    await Promise.all(endpoints.map((endpoint) => checkEndpoint(endpoint.id)));
    setCheckAllLoading(false);
  }

  async function createEndpoint(payload: CreateEndpointRequest) {
    await apiClient.createEndpoint(payload);
    await loadEndpoints();
  }

  const failedEndpoint = endpoints.find((endpoint) => endpoint.status === 'unhealthy');

  return (
    <div className="page-content dashboard-page">
      <section className="hero-panel" aria-labelledby="dashboard-title">
        <svg className="hero-mesh" aria-hidden="true" viewBox="0 0 800 400" preserveAspectRatio="none">
          <defs>
            <radialGradient id="mesh-accent" cx="0%" cy="0%" r="80%">
              <stop offset="0%" stopColor="var(--brand-accent)" stopOpacity=".55" />
              <stop offset="100%" stopColor="var(--brand-accent)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="mesh-primary" cx="100%" cy="100%" r="80%">
              <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity=".55" />
              <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="400" fill="url(#mesh-accent)" />
          <rect width="800" height="400" fill="url(#mesh-primary)" />
        </svg>
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> API health operations</div>
          <Title1 id="dashboard-title" className="hero-title">Your endpoints, at a glance</Title1>
          <Text className="hero-subtitle">
            Monitor availability and latency across {totals.total} production endpoints.
          </Text>
          <div className="hero-actions">
            <EndpointForm onCreate={createEndpoint} />
            <Button
              appearance="secondary"
              icon={<ArrowClockwiseRegular />}
              onClick={() => void checkAll()}
              disabled={checkAllLoading || endpoints.length === 0}
            >
              {checkAllLoading ? 'Checking endpoints…' : 'Check all endpoints'}
            </Button>
          </div>
        </div>
        <div className="hero-health">
          <div className="pulse-orbit"><HeartPulseRegular /></div>
          <div>
            <span className="hero-health-label">MONITORING</span>
            <strong>{totals.healthy} of {totals.total} healthy</strong>
            <span className="hero-health-caption">Live endpoint status</span>
          </div>
        </div>
      </section>

      <section className="kpi-grid" aria-label="Endpoint health summary">
        <KpiCard label="Total endpoints" value={totals.total} icon={<CloudRegular />} tone="brand" />
        <KpiCard label="Healthy" value={totals.healthy} icon={<CheckmarkCircleRegular />} tone="success" />
        <KpiCard label="Not checked" value={totals.notChecked} icon={<ClockRegular />} tone="warning" />
        <KpiCard label="Unhealthy" value={totals.unhealthy} icon={<ErrorCircleRegular />} tone="danger" />
      </section>

      {failedEndpoint && pageState === 'data' && (
        <MessageBar intent="error" className="health-alert">
          <MessageBarBody>
            <MessageBarTitle>{failedEndpoint.name} needs attention</MessageBarTitle>
            {failedEndpoint.latency_ms === null
              ? 'The latest health check timed out after 5 seconds.'
              : `Latest response time: ${formatLatency(failedEndpoint.latency_ms)}.`}
          </MessageBarBody>
          <MessageBarActions>
            <Button appearance="secondary" size="small" onClick={() => void checkEndpoint(failedEndpoint.id)}>
              Retry health check
            </Button>
          </MessageBarActions>
        </MessageBar>
      )}

      <section className="endpoint-section" aria-labelledby="endpoint-status-title">
        <div className="section-heading">
          <div className="section-title-wrap">
            <div className="section-title-icon"><HeartPulseRegular /></div>
            <div>
              <Text as="h2" id="endpoint-status-title" size={500} weight="semibold">Endpoint status</Text>
              <Text className="section-subtitle">A live view of your registered health checks</Text>
            </div>
          </div>
          <Badge appearance="tint" color="brand">{totals.total} registered</Badge>
        </div>
        <Card className="table-card">
          <CardHeader
            header={<Text weight="semibold">All endpoints</Text>}
            description={<Text size={200} className="muted-text">Health, response time, and latest check</Text>}
            action={
              <Button
                appearance="subtle"
                icon={<ArrowClockwiseRegular />}
                onClick={() => void loadEndpoints()}
                disabled={loading}
              >
                Refresh
              </Button>
            }
          />
          <EndpointTable
            endpoints={endpoints}
            state={pageState}
            error={error}
            onRetry={() => void loadEndpoints()}
            onCheck={(id) => void checkEndpoint(id)}
            checkingIds={checkingIds}
          />
        </Card>
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: 'brand' | 'success' | 'warning' | 'danger';
}) {
  return (
    <Card className={`kpi-card kpi-${tone}`}>
      <div className="kpi-topline">
        <span className="kpi-icon">{icon}</span>
        <span className="kpi-label">{label}</span>
      </div>
      <strong className="kpi-value">{value}</strong>
      <span className="kpi-footnote">{label === 'Total endpoints' ? 'Monitored services' : 'Current status'}</span>
    </Card>
  );
}
