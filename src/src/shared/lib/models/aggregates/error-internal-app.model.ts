export class ErrorInternalAppModel {
  code: string;
  message: string;
  description: string;
  constructor(code: string, message: string, description = '') {
    this.code = code;
    this.message = message;
    this.description = description;
  }
}
