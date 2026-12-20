export class BuildErrorInternalAppModel {
  code: string;
  stringTranslate: string;

  constructor(code: string, stringTranslate: string) {
    this.code = code;
    this.stringTranslate = stringTranslate;
  }
}
