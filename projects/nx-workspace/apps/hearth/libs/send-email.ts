import { VB_EXPRESS_ENDPOINT } from '@vigilant-broccoli/common-js';
import { getEnvironmentVariable } from '@vigilant-broccoli/common-node';
import { getVbExpressApiKey } from '../src/lib/vb-express';

const SENDER_EMAIL = 'home.management@harryliu.dev';

export async function sendEmail(to: string, subject: string, html: string) {
  const res = await fetch(
    `${getEnvironmentVariable('VB_EXPRESS_URL')}/${VB_EXPRESS_ENDPOINT.SEND_EMAIL}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': getVbExpressApiKey(),
      },
      body: JSON.stringify({ from: SENDER_EMAIL, to, subject, html }),
    },
  );
  if (!res.ok) throw new Error(`Email service error: ${res.status}`);
}
