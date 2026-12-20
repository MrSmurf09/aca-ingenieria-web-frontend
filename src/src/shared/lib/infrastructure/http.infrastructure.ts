// Constants
import { InfrastructureErrorsConst } from '@shared/lib/core/constants/infrastructure/errors/infrastructure-error.const';

// Infrastructures
import { ExternalApiInfrastructure } from './external-api.infrastructure';

// Models / DAOs
import { createErrorInternalApp } from '@shared/lib/models/aggregates/build-error-internal-app/build-error-internal-app.dao';

// Types
import type { HttpVerb, IHttpResponse, IHttpVerbRequest } from './infrastructure.type';
import type { AxiosRequestConfig } from 'axios';

// Methods
async function get<T>(request: IHttpVerbRequest) {
  return commonConfigurationVerbHttp<T>({ ...request, verbHttp: 'GET' });
}

async function post<T>({ url, body, headers, isContainFiles, signal }: IHttpVerbRequest) {
  if (isContainFiles && body && typeof body === 'object' && !(body instanceof FormData)) {
    const formData = new FormData();
    Object.entries(body).forEach(([k, v]) => formData.append(k, v as string | Blob));
    return commonConfigurationVerbHttp<T>({
      verbHttp: 'POST',
      url,
      body: formData,
      isContainFiles: true,
      ...(headers !== undefined && { headers }),
      ...(signal !== undefined && { signal }),
    });
  }
  return commonConfigurationVerbHttp<T>({
    verbHttp: 'POST',
    url,
    ...(body !== undefined && { body }),
    ...(headers !== undefined && { headers }),
    ...(signal !== undefined && { signal }),
  });
}

async function put<T>(request: IHttpVerbRequest) {
  return commonConfigurationVerbHttp<T>({ ...request, verbHttp: 'PUT' });
}

async function deleteRequest<T>(request: IHttpVerbRequest) {
  return commonConfigurationVerbHttp<T>({ ...request, verbHttp: 'DELETE' });
}

async function patch<T>(request: IHttpVerbRequest) {
  return commonConfigurationVerbHttp<T>({ ...request, verbHttp: 'PATCH' });
}

// Core config
interface CommonConfigurationVerbHttpParams extends IHttpVerbRequest {
  verbHttp: HttpVerb;
}

async function commonConfigurationVerbHttp<T>({
  verbHttp,
  url,
  body,
  headers = {},
  isContainFiles = false,
  signal,
}: CommonConfigurationVerbHttpParams): Promise<IHttpResponse<T>> {
  const config: AxiosRequestConfig = {
    headers: {
      'content-type': isContainFiles ? 'multipart/form-data' : 'application/json',
      ...headers,
    },
    method: verbHttp,
    ...(signal !== undefined && { signal }),
  };

  if (body) {
    switch (verbHttp) {
      case 'POST':
      case 'DELETE':
      case 'PUT':
      case 'PATCH':
        config.data = isContainFiles ? body : JSON.stringify(body);
        break;
      default:
        if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
          return {
            data: null,
            error: createErrorInternalApp(InfrastructureErrorsConst.requestBodyToSendIsInvalid),
          };
        }
        url += `?${new URLSearchParams(body as Record<string, string>).toString()}`;
        break;
    }
  }

  if (verbHttp === 'GET' && isContainFiles) config.responseType = 'blob';

  config.url = url;

  const { data, error } = await ExternalApiInfrastructure<T>({ config });

  return { data: data ?? null, error };
}

export const HttpInfrastructure = {
  get,
  post,
  put,
  delete: deleteRequest,
  patch,
};
