import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Skeleton,
  SkeletonItem,
  Text,
} from '@fluentui/react-components';
import {
  ArrowLeftRegular,
  ArrowClockwiseRegular,
  CheckmarkCircleRegular,
  ClockRegular,
  ErrorCircleRegular,
  GlobeRegular,
} from '@fluentui/react-icons';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../api';
import type { EndpointDetail as Endpoint, EndpointStatus } from '../api/types';

type PageState = 'loading' | 'error' | 'empty' | 'data';

const statusLabels: Record<EndpointStatus, string> = {
  healthy: 'Healthy',
  unhealthy: 'Unhealthy',
};

export function EndpointDetail() {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const id = routeId ?? '';
  const [endpoint, setEndpoint] = useState<Endpoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadEndpoint() {
    setLoading(true);
    setError(null);
    try {
      const result = await apiClient.getEndpoint(id);
      setEndpoint(result);
    } catch (cause) {
      setEndpoint(null);
      setError(cause instanceof Error ? cause.message : 'Unable to load this endpoint.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEndpoint();
  }, [id]);

  async function runCheck() {
    setChecking(true);
    setNotice(null);
    try {
      await apiClient.checkEndpoint(id);
      await loadEndpoint();
      setNotice('Health check completed.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The health check could not be completed.');
    } finally {
      setChecking(false);
    }
  }

  const pageState: PageState = loading ? 'loading' : error ? 'error' : endpoint ? 'data' : 'empty';
  const latest = endpoint?.latest_check;
  const status = latest?.status ?? null;
  const statusColor = status === 'healthy' ? 'success' : status === 'unhealthy' ? 'danger' : 'informative';
  const statusIcon =
    status === 'healthy' ? <CheckmarkCircleRegular /> :
      status === 'unhealthy' ? <ErrorCircleRegular /> : <ClockRegular />;
  const latency = latest?.latency_ms === null || latest?.latency_ms === undefined
    ? '—'
    : latest.latency_ms >= 1000 ? `${(latest.latency_ms / 1000).toFixed(2)} s` : `${latest.latency_ms} ms`;

  return (
    <div className="page-content detail-page">
      <div className="detail-heading">
        <div className="detail-title-group">
          <Button appearance="subtle" icon={<ArrowLeftRegular />} aria-label="Back to dashboard" onClick={() => navigate('/')} />
          <div>
            <Text as="h1" size={700} weight="semibold" className="detail-title">
              {pageState === 'data' ? endpoint?.name : 'Endpoint details'}
            </Text>
            <Text className="muted-text">
              {latest?.checked_at ? `Last checked ${new Intl.DateTimeFormat('en', {
                dateStyle: 'medium',
                timeStyle: 'short',
                hour12: false,
              }).format(new Date(latest.checked_at))}` : 'Configuration and latest health result'}
            </Text>
          </div>
        </div>
        {pageState === 'data' && (
          <Badge appearance="tint" color={statusColor} icon={statusIcon}>
            {status ? statusLabels[status] : 'Not checked'}
          </Badge>
        )}
      </div>

      {pageState === 'loading' ? (
        <Card className="detail-loading state-card" aria-label="Loading endpoint details">
          <Skeleton aria-hidden="true">
            <SkeletonItem shape="rectangle" size={24} />
            <SkeletonItem shape="rectangle" className="detail-skeleton-field" />
            <SkeletonItem shape="rectangle" className="detail-skeleton-field" />
            <SkeletonItem shape="rectangle" className="detail-skeleton-field" />
          </Skeleton>
          <Text className="state-caption">Loading endpoint configuration…</Text>
        </Card>
      ) : pageState === 'error' ? (
        <Card className="state-card error-state">
          <ErrorCircleRegular className="empty-illustration error-illustration" />
          <Text size={500} weight="semibold">Endpoint details unavailable</Text>
          <Text className="state-caption">{error ?? 'The endpoint could not be loaded.'}</Text>
          <Button appearance="primary" icon={<ArrowClockwiseRegular />} onClick={() => void loadEndpoint()}>
            Retry endpoint request
          </Button>
        </Card>
      ) : pageState === 'empty' ? (
        <Card className="state-card empty-state">
          <div className="empty-icon-wrap"><GlobeRegular className="empty-illustration" /></div>
          <Text size={500} weight="semibold">No endpoint found</Text>
          <Text className="state-caption">This endpoint may have been removed or the link may be incorrect.</Text>
          <Button appearance="primary" icon={<ArrowLeftRegular />} onClick={() => navigate('/')}>Return to endpoint dashboard</Button>
        </Card>
      ) : endpoint ? (
        <>
          {notice && <MessageBar intent="success"><MessageBarBody>{notice}</MessageBarBody></MessageBar>}
          {error && <MessageBar intent="error"><MessageBarBody>{error}</MessageBarBody></MessageBar>}
          <div className="detail-columns">
            <Card className="config-card">
              <CardHeader
                header={<Text weight="semibold">Endpoint configuration</Text>}
                description={<Text size={200} className="muted-text">Registered health-check target and timeout</Text>}
              />
              <div className="config-form">
                <Field label="Endpoint name" required>
                  <Input value={endpoint.name} readOnly />
                </Field>
                <Field
                  label="Health URL"
                  validationState="warning"
                  validationMessage="HTTPS endpoints are recommended for production."
                >
                  <Input type="url" value={endpoint.url} readOnly />
                </Field>
                <Field label="Timeout (seconds)">
                  <Input
                    type="number"
                    value={String(endpoint.timeout_seconds)}
                    readOnly
                  />
                  <Text size={200} className="field-help">Maximum request duration</Text>
                </Field>
              </div>
            </Card>

            <section className="detail-metrics" aria-label="Latest health check">
              <Card className="metric-card status-metric">
                <CardHeader header={<Text weight="semibold">Latest status</Text>} />
                <div className="metric-content">
                  <span className={`metric-icon metric-${status}`}>{statusIcon}</span>
                  <Text size={500} weight="semibold">
                    {status ? statusLabels[status] : 'Not checked'}
                  </Text>
                  <Text size={200} className="muted-text">{latest?.error ?? 'Most recent health result'}</Text>
                </div>
              </Card>
              <Card className="metric-card">
                <CardHeader header={<Text weight="semibold">Response time</Text>} />
                <div className="metric-content">
                  <span className="metric-icon metric-brand"><ClockRegular /></span>
                  <Text size={600} weight="semibold">{latency}</Text>
                  <Text size={200} className="muted-text">Latest check latency</Text>
                </div>
              </Card>
              <Card className="metric-card">
                <CardHeader header={<Text weight="semibold">HTTP status</Text>} />
                <div className="metric-content">
                  <span className="metric-icon metric-brand"><GlobeRegular /></span>
                  <Text size={600} weight="semibold">{latest?.status_code ?? '—'}{latest?.status_code ? ' OK' : ''}</Text>
                  <Text size={200} className="muted-text">Latest response code</Text>
                </div>
              </Card>
              <Card className="metric-card average-metric">
                <CardHeader header={<Text weight="semibold">Average latency</Text>} />
                <div className="metric-content">
                  <span className="metric-icon metric-accent"><ArrowClockwiseRegular /></span>
                  <Text size={600} weight="semibold">{latency}</Text>
                  <Text size={200} className="muted-text">Recent response average</Text>
                </div>
              </Card>
            </section>
          </div>
          <div className="detail-action-bar">
            <Button appearance="secondary" onClick={() => navigate('/')}>Cancel</Button>
            <Button appearance="primary" icon={<ArrowClockwiseRegular />} onClick={() => void runCheck()} disabled={checking}>
              {checking ? 'Running health check…' : 'Run health check'}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
