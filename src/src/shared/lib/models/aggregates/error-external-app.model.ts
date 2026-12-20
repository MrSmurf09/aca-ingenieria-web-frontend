export class ErrorExternalAppModel {
  code: string;
  message: string;
  description: string;
  // Correlation id of the failed request (the backend's `requestId` / `x-request-id`), empty when unknown.
  requestId: string;
  // HTTP status of the backend's answer; null when there was none (timeout, network down) or it is not an HTTP failure.
  status: number | null;
  constructor(
    code: string,
    message: string,
    description = '',
    requestId = '',
    status: number | null = null
  ) {
    this.code = code;
    this.message = message;
    this.description = description;
    this.requestId = requestId;
    this.status = status;
  }
}
