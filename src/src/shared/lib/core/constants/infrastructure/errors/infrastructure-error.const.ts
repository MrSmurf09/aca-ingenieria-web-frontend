// Constants
import { InfrastructureErrorCodesConst } from './infrastructure-error-codes.const';

// Models
import { BuildErrorInternalAppModel } from '@shared/lib/models/aggregates/build-error-internal-app/build-error-internal-app.model';

export const InfrastructureErrorsConst = {
  responseStatusFailed: new BuildErrorInternalAppModel(
    InfrastructureErrorCodesConst.RES_IFT_001,
    'errors.infrastructure.responseStatusFailed'
  ),
  requestNeverReceived: new BuildErrorInternalAppModel(
    InfrastructureErrorCodesConst.REQ_IFT_001,
    'errors.infrastructure.requestNeverReceived'
  ),
  responseOtherFail: new BuildErrorInternalAppModel(
    InfrastructureErrorCodesConst.RES_IFT_002,
    'errors.infrastructure.responseOtherFail'
  ),
  responseErrorAxiosFound: new BuildErrorInternalAppModel(
    InfrastructureErrorCodesConst.RES_IFT_003,
    'errors.infrastructure.responseErrorAxiosFound'
  ),
  /* TODO: Review */
  requestBodyToSendIsInvalid: new BuildErrorInternalAppModel(
    InfrastructureErrorCodesConst.REQ_IFT_002,
    'errors.infrastructure.requestBodyToSendIsInvalid'
  ),
};
