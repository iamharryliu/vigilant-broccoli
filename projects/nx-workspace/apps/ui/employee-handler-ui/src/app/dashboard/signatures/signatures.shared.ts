import {
  apiPath,
  EMPLOYEE_HANDLER_ROUTES,
  type Signature,
} from '@vigilant-broccoli/employee-handler/contract';
import type { SignatureTemplate as EmployeeHandlerSignatureTemplate } from '@vigilant-broccoli/employee-handler';

export type { Signature };
export type SignatureTemplate = EmployeeHandlerSignatureTemplate;

export const DEMO_EMAIL = 'demo@example.com';

export const DEMO_SIGNATURE: Signature = {
  email: DEMO_EMAIL,
  firstName: 'Demo',
  lastName: 'User',
  signatureString: '',
};

export const UPDATE_ALL_ENDPOINT = apiPath(
  EMPLOYEE_HANDLER_ROUTES.signatureUpdateAll,
);
export const TEMPLATES_ENDPOINT = apiPath(
  EMPLOYEE_HANDLER_ROUTES.signatureTemplatesList,
);
