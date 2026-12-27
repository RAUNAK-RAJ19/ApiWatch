import axios, { type AxiosInstance } from 'axios';
import type {
  CreateEndpointRequest,
  EndpointDetail,
  EndpointResponse,
  EndpointSummary,
  HealthCheck,
  HealthResponse,
} from './types';

export interface ApiClient {
  getHealth(): Promise<HealthResponse>;
  listEndpoints(): Promise<EndpointSummary[]>;
  getEndpoint(id: string): Promise<EndpointDetail>;
  createEndpoint(payload: CreateEndpointRequest): Promise<EndpointDetail>;
  deleteEndpoint(id: string): Promise<{ deleted: boolean }>;
  checkEndpoint(id: string): Promise<HealthCheck>;
}

export class AxiosApiClient implements ApiClient {
  private readonly http: AxiosInstance;

  constructor(baseURL = import.meta.env.VITE_API_BASE_URL ?? '') {
    this.http = axios.create({
      baseURL,
      headers: { 'Content-Type': 'application/json' },
      timeout: 10000,
    });
    this.http.interceptors.response.use(
      (response) => response,
      (cause: unknown) => {
        if (axios.isAxiosError<{ error?: { message?: unknown } }>(cause)) {
          const message = cause.response?.data?.error?.message;
          if (typeof message === 'string') cause.message = message;
        }
        return Promise.reject(cause);
      },
    );
  }

  async getHealth(): Promise<HealthResponse> {
    const { data } = await this.http.get<HealthResponse>('/api/health');
    return data;
  }

  async listEndpoints(): Promise<EndpointSummary[]> {
    const { data } = await this.http.get<EndpointSummary[]>('/api/endpoints');
    return data;
  }

  async getEndpoint(id: string): Promise<EndpointDetail> {
    const { data } = await this.http.get<EndpointDetail>(`/api/endpoints/${id}`);
    return data;
  }

  async createEndpoint(payload: CreateEndpointRequest): Promise<EndpointDetail> {
    const { data } = await this.http.post<EndpointResponse>('/api/endpoints', payload);
    return { ...data, latest_check: null };
  }

  async deleteEndpoint(id: string): Promise<{ deleted: boolean }> {
    const { data } = await this.http.delete<{ deleted: boolean }>(`/api/endpoints/${id}`);
    return data;
  }

  async checkEndpoint(id: string): Promise<HealthCheck> {
    const { data } = await this.http.post<HealthCheck>(
      `/api/endpoints/${id}/check`,
      undefined,
      { validateStatus: (status) => (status >= 200 && status < 300) || status === 504 },
    );
    return data;
  }
}
