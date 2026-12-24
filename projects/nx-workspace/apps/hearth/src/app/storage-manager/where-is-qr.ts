import QRCode from 'qrcode';
import { ROUTES } from '../../lib/routes';

const QR_WIDTH = 300;
const QR_MARGIN = 2;

export const whereIsShareUrl = (itemId: string) =>
  `${window.location.origin}${ROUTES.WHERE_IS_DETAIL(itemId)}`;

// Drawn in the browser: no request, so the code shows at once.
export const generateQrDataUrl = (url: string): Promise<string> =>
  QRCode.toDataURL(url, { width: QR_WIDTH, margin: QR_MARGIN });
