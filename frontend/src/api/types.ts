export type EndpointStatus = 'healthy' | 'unhealthy';

export interface HealthCheck {
  status: EndpointStatus;
  status_code: number | null;
  latency_ms: number | null;
  checked_at: string;
  error: string | null;
}

export interface EndpointSummary {
  id: string;
  name: string;
  url: string;
  status: EndpointStatus | null;
  timeout_seconds: number;
  latency_ms: number | null;
  last_checked_at: string | null;
}

export interface EndpointDetail {
  id: string;
  name: string;
  url: string;
  timeout_seconds: number;
  latest_check: HealthCheck | null;
}

export interface CreateEndpointRequest {
  name: string;
  url: string;
  timeout_seconds: number;
}

export interface EndpointResponse extends CreateEndpointRequest {
  id: string;
}

export interface HealthResponse {
  status: string;
  database: string;
}
