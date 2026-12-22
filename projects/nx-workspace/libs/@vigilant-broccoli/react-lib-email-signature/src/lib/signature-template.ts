import {
  EMPTY_SIGNATURE_PROFILE,
  fillTemplate,
  initialsOf,
  phoneLink,
  SignatureProfile,
  websiteLabel,
} from './signature-profile';

export type SignatureTemplate = {
  id: string;
  label: string;
  template: string;
};

export type SignatureRecipient = {
  email: string;
  firstName?: string;
  lastName?: string;
};

export const DEMO_RECIPIENT: SignatureRecipient = {
  email: 'demo@example.com',
  firstName: 'Demo',
  lastName: 'User',
};

export const recipientFromFullName = (
  email: string,
  fullName?: string | null,
): SignatureRecipient => {
  const [firstName, ...rest] = (fullName ?? '').trim().split(/\s+/);
  return { email, firstName: firstName || undefined, lastName: rest.join(' ') };
};

const recipientName = (recipient: SignatureRecipient) =>
  [recipient.firstName, recipient.lastName].filter(Boolean).join(' ').trim() ||
  recipient.email;

export const renderTemplate = (
  template: string,
  recipient: SignatureRecipient,
  profile: Partial<SignatureProfile> = {},
) => {
  const fields = { ...EMPTY_SIGNATURE_PROFILE, ...profile };
  return fillTemplate(template, {
    ...fields,
    name: recipientName(recipient),
    initials: initialsOf(recipientName(recipient)),
    email: fields.email || recipient.email,
    phoneLink: phoneLink(fields.phone),
    websiteLabel: websiteLabel(fields.website),
  });
};

const COMPANY_NAME = 'Company Name';
const COMPANY_WEBSITE = 'https://www.company.com';
// Icons for the Profile Card preset, hosted with the personal website.
const PROFILE_ICON_BASE = 'https://harryliu.dev/assets/email-signature';

export const PRESET_TEMPLATES: SignatureTemplate[] = [
  {
    id: 'profile-card',
    label: 'Profile Card',
    template: `<table cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; border-radius: 12px;">
  <tr>
    <td style="padding: 14px 16px;">
      <table cellpadding="0" cellspacing="0" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #1f2937;">
        <tr>
          {{#avatar}}<td width="90" height="90" valign="top"><img src="{{avatar}}" width="90" height="90" alt="{{name}}" style="display: block; border-radius: 12px;" /></td>{{/avatar}}{{^avatar}}<td width="90" height="90" valign="middle" style="width: 90px; height: 90px; background-color: #16a34a; border-radius: 12px; color: #ffffff; font-size: 30px; font-weight: bold; text-align: center;">{{initials}}</td>{{/avatar}}
          <td width="16">&nbsp;</td>
          <td valign="middle">
            <table cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding-bottom: 4px; line-height: 18px;">
                  <strong style="font-size: 15px; color: #111827;">{{name}}</strong>{{#title}}
                  <span style="font-size: 13px; color: #9ca3af; margin: 0 6px;">|</span>
                  <span style="font-size: 13px; color: #4b5563;">{{title}}</span>{{/title}}
                </td>
              </tr>
              {{#phone}}<tr>
                <td style="font-size: 13px; line-height: 18px; color: #4b5563;">
                  <a href="tel:{{phoneLink}}" style="color: #4b5563; text-decoration: none;">{{phone}}</a>
                </td>
              </tr>{{/phone}}
              <tr>
                <td style="padding-bottom: 4px; font-size: 13px; line-height: 18px; color: #4b5563;">
                  <a href="mailto:{{email}}" style="color: #4b5563; text-decoration: none;">{{email}}</a>
                </td>
              </tr>
              <tr>
                <td>
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      {{#website}}<td style="padding-right: 10px; font-size: 13px;"><a href="{{website}}" style="color: #4b5563; text-decoration: none;">{{websiteLabel}}</a></td>{{/website}}
                      {{#calendar}}<td style="padding-right: 8px;"><a href="{{calendar}}"><img src="${PROFILE_ICON_BASE}/calendar.png" width="16" height="16" alt="Schedule" style="vertical-align: middle; display: block;" /></a></td>{{/calendar}}
                      {{#linkedin}}<td style="padding-right: 8px;"><a href="{{linkedin}}"><img src="${PROFILE_ICON_BASE}/linkedin.png" width="16" height="16" alt="LinkedIn" style="vertical-align: middle; display: block;" /></a></td>{{/linkedin}}
                      {{#github}}<td style="padding-right: 8px;"><a href="{{github}}"><img src="${PROFILE_ICON_BASE}/github.png" width="16" height="16" alt="GitHub" style="vertical-align: middle; display: block;" /></a></td>{{/github}}
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`,
  },
  {
    id: 'standard',
    label: 'Standard',
    template: `<div style="font-family: Arial, sans-serif; color: #333;">
  <p style="margin: 0; font-size: 15px;"><strong>{{name}}</strong></p>
  <p style="margin: 4px 0; font-size: 13px;">
    <a href="mailto:{{email}}" style="color: #0073e6; text-decoration: none;">{{email}}</a>
  </p>
  <p style="margin: 4px 0; font-size: 13px; color: #666;">${COMPANY_NAME} | <a href="${COMPANY_WEBSITE}" style="color: #0073e6; text-decoration: none;">${COMPANY_WEBSITE.replace(/^https?:\/\//, '')}</a></p>
</div>`,
  },
  {
    id: 'neon',
    label: 'Neon',
    template: `<div style="font-family: 'Courier New', monospace; background: #0d0d0d; color: #00ff99; padding: 12px 16px; border-radius: 6px; display: inline-block;">
  <p style="margin: 0; font-size: 15px; color: #00ff99;">▶ <strong>{{name}}</strong></p>
  <p style="margin: 4px 0; font-size: 12px;">
    <a href="mailto:{{email}}" style="color: #00ccff; text-decoration: none;">{{email}}</a>
  </p>
  <p style="margin: 4px 0; font-size: 11px; color: #555;">${COMPANY_NAME}</p>
</div>`,
  },
  {
    id: 'retro',
    label: 'Retro',
    template: `<div style="font-family: 'Georgia', serif; border: 2px solid #c8a96e; background: #fdf6e3; padding: 12px 16px; display: inline-block; border-radius: 2px;">
  <p style="margin: 0; font-size: 16px; color: #5c3d1e; letter-spacing: 1px;"><strong>{{name}}</strong></p>
  <p style="margin: 6px 0 2px; font-size: 12px; color: #8a6a3a; text-transform: uppercase; letter-spacing: 2px;">${COMPANY_NAME}</p>
  <p style="margin: 4px 0; font-size: 12px; border-top: 1px solid #c8a96e; padding-top: 6px;">
    <a href="mailto:{{email}}" style="color: #c0392b; text-decoration: none;">{{email}}</a>
  </p>
</div>`,
  },
  {
    id: 'gradient',
    label: 'Gradient',
    template: `<div style="font-family: Arial, sans-serif; padding: 12px 16px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px; display: inline-block; color: white;">
  <p style="margin: 0; font-size: 16px; font-weight: bold; color: white;">{{name}}</p>
  <p style="margin: 4px 0; font-size: 12px; opacity: 0.85;">
    <a href="mailto:{{email}}" style="color: #d4f1ff; text-decoration: none;">{{email}}</a>
  </p>
  <p style="margin: 4px 0; font-size: 11px; opacity: 0.7; color: white;">${COMPANY_NAME}</p>
</div>`,
  },
  {
    id: 'minimal',
    label: 'Minimal',
    template: `<div style="font-family: Arial, sans-serif; color: #333; font-size: 13px; border-left: 2px solid #ddd; padding-left: 10px;">
  <strong style="font-size: 14px;">{{name}}</strong><br/>
  <a href="mailto:{{email}}" style="color: #888; text-decoration: none; font-size: 12px;">{{email}}</a>
</div>`,
  },
];
