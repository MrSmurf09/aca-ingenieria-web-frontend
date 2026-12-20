// Dictionary
import { i18n } from '@/shared/translations/i18n';

// Models
import { ErrorInternalAppModel } from '../error-internal-app.model';

// Observability
import { logError } from '@shared/lib/observability/logger';

// Types
import type { BuildErrorInternalAppModel } from './build-error-internal-app.model';

export const createErrorInternalApp = (errorInternalModel: BuildErrorInternalAppModel) => {
  let description = i18n.t(`${errorInternalModel.stringTranslate}.description`);
  let message = i18n.t(`${errorInternalModel.stringTranslate}.message`);

  if (!message) {
    message = '';
  }

  if (!description) {
    description = '';
  }

  const error = new ErrorInternalAppModel(errorInternalModel.code, message, description);
  logError(error, { code: errorInternalModel.code });

  return error;
};
