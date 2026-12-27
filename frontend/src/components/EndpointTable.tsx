import {
  Badge,
  Button,
  Card,
  Skeleton,
  SkeletonItem,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Tooltip,
} from '@fluentui/react-components';
import {
  ArrowClockwiseRegular,
  CheckmarkCircleRegular,
  ClockRegular,
  ErrorCircleRegular,
  OpenRegular,
} from '@fluentui/react-icons';
import { Link, useNavigate } from 'react-router-dom';
import type { EndpointStatus, EndpointSummary } from '../api/types';

interface EndpointTableProps {
  endpoints: EndpointSummary[];
  state: 'loading' | 'error' | 'empty' | 'data';
  error: string | null;
  onRetry: () => void;
  onCheck: (id: string) => void;
  checkingIds: string[];
}

const statusLabel: Record<EndpointStatus, string> = {
  healthy: 'Healthy',
  unhealthy: 'Unhealthy',
};

function StatusBadge({ status }: { status: EndpointStatus }) {
  const icon =
    status === 'healthy' ? <CheckmarkCircleRegular /> :
      <ErrorCircleRegular />;
  const color = status === 'healthy' ? 'success' : 'danger';
  return <Badge appearance="tint" color={color} icon={icon}>{statusLabel[status]}</Badge>;
}

function formatTime(value: string | null): string {
  if (!value) return 'Never';
  return new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value));
}

function formatLatency(value: number | null): string {
  if (value === null) return 'Timeout';
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${value} ms`;
}

export function EndpointTable({
  endpoints,
  state,
  error,
  onRetry,
  onCheck,
  checkingIds,
}: EndpointTableProps) {
  const navigate = useNavigate();

  if (state === 'loading') {
    return (
      <Card className="state-card loading-card" aria-label="Loading endpoints">
        <div className="skeleton-head"><SkeletonItem shape="circle" size={32} /><SkeletonItem shape="rectangle" size={20} /></div>
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} aria-hidden="true" className="skeleton-row">
            <SkeletonItem shape="rectangle" size={16} />
            <SkeletonItem shape="rectangle" size={16} />
            <SkeletonItem shape="rectangle" size={16} />
          </Skeleton>
        ))}
        <Text size={200} className="state-caption">Refreshing endpoint health…</Text>
      </Card>
    );
  }

  if (state === 'error') {
    return (
      <Card className="state-card error-state">
        <ErrorCircleRegular className="empty-illustration error-illustration" />
        <Text size={500} weight="semibold">Endpoint data unavailable</Text>
        <Text className="state-caption">{error ?? 'We could not reach the monitoring service. Try again in a moment.'}</Text>
        <Button appearance="primary" icon={<ArrowClockwiseRegular />} onClick={onRetry}>Retry endpoint request</Button>
      </Card>
    );
  }

  if (state === 'empty' || endpoints.length === 0) {
    return (
      <Card className="state-card empty-state">
        <div className="empty-icon-wrap"><ClockRegular className="empty-illustration" /></div>
        <Text size={500} weight="semibold">No endpoints registered yet</Text>
        <Text className="state-caption">Start monitoring by registering your first health endpoint.</Text>
        <Text size={200} className="state-caption">Use “Register endpoint” above to add a health URL.</Text>
      </Card>
    );
  }

  return (
    <div className="table-scroll">
      <Table aria-label="Endpoint health status" className="endpoint-table">
        <TableHeader>
          <TableRow>
            <TableHeaderCell>Endpoint</TableHeaderCell>
            <TableHeaderCell>Health URL</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell>Last check</TableHeaderCell>
            <TableHeaderCell>Latency</TableHeaderCell>
            <TableHeaderCell>Action</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {endpoints.map((endpoint) => (
            <TableRow key={endpoint.id}>
              <TableCell>
                <Link className="endpoint-name" to={`/endpoints/${endpoint.id}`}>{endpoint.name}</Link>
              </TableCell>
              <TableCell><Text className="endpoint-url">{endpoint.url.replace(/^https?:\/\//, '')}</Text></TableCell>
              <TableCell>
                {endpoint.status
                  ? <StatusBadge status={endpoint.status} />
                  : <Badge appearance="outline">Not checked</Badge>}
              </TableCell>
              <TableCell><Text className="table-meta">{formatTime(endpoint.last_checked_at)}</Text></TableCell>
              <TableCell>
                <Text className="latency-value">
                  {endpoint.status ? formatLatency(endpoint.latency_ms) : '—'}
                </Text>
              </TableCell>
              <TableCell>
                <div className="table-actions">
                  <Tooltip content="Run a health check" relationship="label">
                    <Button
                      appearance="subtle"
                      size="small"
                      icon={<ArrowClockwiseRegular />}
                      aria-label={`Check ${endpoint.name} now`}
                      disabled={checkingIds.includes(endpoint.id)}
                      onClick={() => onCheck(endpoint.id)}
                    >
                      {checkingIds.includes(endpoint.id) ? 'Checking…' : 'Check now'}
                    </Button>
                  </Tooltip>
                  <Tooltip content={`Open ${endpoint.name} details`} relationship="label">
                    <Button
                      appearance="subtle"
                      size="small"
                      icon={<OpenRegular />}
                      aria-label={`Open ${endpoint.name} details`}
                      onClick={() => navigate(`/endpoints/${endpoint.id}`)}
                    />
                  </Tooltip>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
