export const GOOGLE_SERVICES = {
  PHOTOS: {
    NAME: 'Google Photos',
    URL: 'https://photos.google.com/?pli=1',
  },
  CONTACTS: {
    NAME: 'Google Contacts',
    URL: 'https://contacts.google.com/',
  },
  DRIVE: {
    NAME: 'Google Drive',
    URL: 'https://drive.google.com/drive/u/0/my-drive',
  },
  TAKEOUT: {
    NAME: 'Google Takeout',
    URL: 'https://takeout.google.com/',
  },
  MAPS: {
    NAME: 'Google Maps',
    URL: 'https://www.google.com/maps',
  },
  TRANSLATE: {
    NAME: 'Google Translate',
    URL: 'https://translate.google.com/',
  },
  GMAIL: {
    NAME: 'Gmail',
    URL: 'https://mail.google.com',
    FILTERS: {
      NAME: 'Gmail Filters',
      URL: 'https://mail.google.com/mail/u/0/#settings/filters',
    },
    SIGNATURE: {
      NAME: 'Gmail Signature',
      URL: 'https://mail.google.com/mail/u/0/#settings/general',
    },
  },
  CALENDAR: {
    NAME: 'Google Calendar',
    URL: 'https://calendar.google.com/',
  },
  MEET: {
    NAME: 'Google Meet',
    URL: 'https://meet.google.com/',
  },
  YOUTUBE: {
    NAME: 'YouTube',
    URL: 'https://www.youtube.com',
    WATCH_LATER: {
      NAME: 'YouTube Watch Later',
      URL: 'https://www.youtube.com/playlist?list=WL',
    },
  },
  KEEP: {
    NAME: 'Google Keep',
    URL: 'https://keep.google.com/',
  },
  TASKS: {
    NAME: 'Google Tasks',
    URL: 'https://tasks.google.com/tasks/',
  },
  STORAGE: {
    NAME: 'Google Storage',
    URL: 'https://one.google.com/storage/management',
  },
  ADSENSE: {
    NAME: 'Google AdSense',
    URL: 'https://adsense.google.com/start/',
  },
  ANALYTICS: {
    NAME: 'Google Analytics',
    URL: 'https://analytics.google.com/analytics/',
  },
  GEMINI: {
    NAME: 'Gemini',
    URL: 'https://gemini.google.com/app',
  },
  RECAPTCHA: {
    NAME: 'Google reCAPTCHA',
    URL: 'https://www.google.com/recaptcha/admin/',
  },
} as const;

export const UTILITY_URL = {
  CHROME_EXTENSIONS: {
    NAME: 'Chrome Extensions',
    URL: 'chrome://extensions/',
  },
  FIND_MY: {
    NAME: 'Find My',
    URL: 'https://www.icloud.com/find/',
  },
  APPLE_STORAGE: {
    NAME: 'Apple Storage',
    URL: 'https://www.icloud.com/storage/',
  },
  SLACK: {
    NAME: 'Slack',
    URL: 'https://app.slack.com/client/',
  },
  SLACK_API_APPS: {
    NAME: 'Slack API Apps',
    URL: 'https://api.slack.com/apps',
  },
  AMAZON: {
    NAME: 'Amazon',
    URL: 'https://www.amazon.com',
  },
  PINTEREST: {
    NAME: 'Pinterest',
    URL: 'https://www.pinterest.com',
  },
  SPOTIFY_FAMILY: {
    NAME: 'Spotify Family',
    URL: 'https://www.spotify.com/us/account/family/',
  },
  MALMO_BY_BIKE: {
    NAME: 'Malmö by Bike',
    URL: 'https://www.malmobybike.se/en/userzone',
  },
} as const;

export const OPENAI_LINK = {
  CHATGPT: {
    NAME: 'ChatGPT',
    URL: 'https://chat.openai.com',
  },
  INCOGNITO: {
    NAME: 'ChatGPT Incognito',
    URL: 'https://chatgpt.com/?temporary-chat=true',
  },
  DASHBOARD: {
    NAME: 'OpenAI Dashboard',
    URL: 'https://platform.openai.com/chat',
  },
  BILLING: {
    NAME: 'OpenAI Billing',
    URL: 'https://platform.openai.com/settings/organization/billing/overview',
  },
  PAYMENT_HISTORY: {
    NAME: 'OpenAI Payment History',
    URL: 'https://platform.openai.com/settings/organization/billing/history',
  },
  USAGE: {
    NAME: 'OpenAI Usage',
    URL: 'https://platform.openai.com/settings/organization/usage',
  },
  STATUS: {
    NAME: 'OpenAI Status',
    URL: 'https://status.openai.com/',
  },
  DOCS: {
    NAME: 'OpenAI Docs',
    URL: 'https://platform.openai.com/docs/overview',
  },
} as const;

export const CLAUDE_LINK = {
  CLAUDE: {
    NAME: 'Claude',
    URL: 'https://claude.ai',
  },
  CODE: {
    NAME: 'Claude Code',
    URL: 'https://claude.ai/code',
  },
  INCOGNITO: {
    NAME: 'Claude Incognito',
    URL: 'https://claude.ai/new?incognito',
  },
  BILLING: {
    NAME: 'Claude Billing',
    URL: 'https://claude.ai/settings/billing',
  },
  USAGE: {
    NAME: 'Claude Usage',
    URL: 'https://claude.ai/settings/usage',
  },
  STATUS: {
    NAME: 'Claude Status',
    URL: 'https://status.claude.com/',
  },
  PRICING: {
    NAME: 'Claude Pricing',
    URL: 'https://claude.com/pricing',
  },
} as const;

export const GITHUB_LINK = {
  GITHUB: {
    NAME: 'GitHub',
    URL: 'https://github.com',
  },
  DASHBOARD: {
    NAME: 'GitHub Dashboard',
    URL: 'https://github.com/dashboard',
  },
  TOKENS: {
    NAME: 'GitHub Tokens',
    URL: 'https://github.com/settings/personal-access-tokens',
  },
  ACTIONS_PRICING: {
    NAME: 'GitHub Actions Pricing',
    URL: 'https://docs.github.com/en/billing/managing-billing-for-your-products/about-billing-for-github-actions',
  },
  BILLING: {
    NAME: 'GitHub Billing',
    URL: 'https://github.com/settings/billing',
  },
  PAYMENT_HISTORY: {
    NAME: 'GitHub Payment History',
    URL: 'https://github.com/account/billing/history',
  },
  USAGE: {
    NAME: 'GitHub Usage',
    URL: 'https://github.com/settings/billing/usage',
  },
  STATUS: {
    NAME: 'GitHub Status',
    URL: 'https://www.githubstatus.com/',
  },
  ORGANIZATIONS_SETTINGS: {
    NAME: 'GitHub Organizations Settings',
    URL: 'https://github.com/settings/organizations',
  },
  APPS: {
    NAME: 'GitHub Apps',
    URL: 'https://github.com/settings/apps',
  },
} as const;

export const AWS_LINK = {
  CONSOLE: {
    NAME: 'AWS Console',
    URL: 'https://console.aws.amazon.com/',
  },
} as const;

export const TWILIO_LINK = {
  BILLING: {
    NAME: 'Twilio Billing',
    URL: 'https://console.twilio.com/us1/billing/manage-billing/billing-overview',
  },
  USAGE: {
    NAME: 'Twilio Usage',
    URL: 'https://console.twilio.com/us1/billing/manage-billing/billing-overview?frameUrl=/console/usage',
  },
  STATUS: {
    NAME: 'Twilio Status',
    URL: 'https://status.twilio.com/',
  },
  PHONE_NUMBERS: {
    NAME: 'Twilio Phone Numbers',
    URL: 'https://console.twilio.com/us1/develop/phone-numbers/manage/verified',
  },
  DOCS: {
    NAME: 'Twilio Docs',
    URL: 'https://www.twilio.com/docs',
  },
} as const;

export const CLOUDFLARE_LINK = {
  STATUS: {
    NAME: 'Cloudflare Status',
    URL: 'https://www.cloudflarestatus.com/',
  },
  DNS_DOCS: {
    NAME: 'Cloudflare DNS Docs',
    URL: 'https://www.cloudflare.com/application-services/products/dns/',
  },
  PAGES_DOCS: {
    NAME: 'Cloudflare Pages Docs',
    URL: 'https://pages.cloudflare.com/',
  },
  WORKERS_DOCS: {
    NAME: 'Cloudflare Workers Docs',
    URL: 'https://workers.cloudflare.com/',
  },
  R2_STORAGE_DOCS: {
    NAME: 'Cloudflare R2 Storage Docs',
    URL: 'https://www.cloudflare.com/developer-platform/products/r2/',
  },
  TURNSTILE_DOCS: {
    NAME: 'Cloudflare Turnstile Docs',
    URL: 'https://www.cloudflare.com/application-services/products/turnstile/',
  },
  TURNSTILE_KEYS: {
    NAME: 'Cloudflare Turnstile Site Keys',
    URL: 'https://dash.cloudflare.com/?to=/:account/turnstile',
  },
} as const;

export const FLYIO_LINK = {
  DASHBOARD: {
    NAME: 'Fly.io Dashboard',
    URL: 'https://fly.io/dashboard',
  },
  BILLING: {
    NAME: 'Fly.io Billing',
    URL: 'https://fly.io/dashboard/personal/billing',
  },
  DOCS: {
    NAME: 'Fly.io Docs',
    URL: 'https://fly.io/docs/',
  },
} as const;

export const RENDER_LINK = {
  DASHBOARD: {
    NAME: 'Render Dashboard',
    URL: 'https://dashboard.render.com/',
  },
} as const;

export const VERCEL_LINK = {
  DASHBOARD: {
    NAME: 'Vercel Dashboard',
    URL: 'https://vercel.com/dashboard',
  },
} as const;

export const GCP_LINK = {
  CONSOLE: {
    NAME: 'GCP Console',
    URL: 'https://console.cloud.google.com/',
  },
  BILLING: {
    NAME: 'GCP Billing',
    URL: 'https://console.cloud.google.com/billing',
  },
  STATUS: {
    NAME: 'GCP Status',
    URL: 'https://status.cloud.google.com/',
  },
  COMPUTE: {
    NAME: 'GCP Compute Engine',
    URL: 'https://console.cloud.google.com/compute/',
  },
  CREDENTIALS: {
    NAME: 'GCP Credentials',
    URL: 'https://console.cloud.google.com/apis/credentials',
  },
  FIREWALL: {
    NAME: 'GCP Firewall',
    URL: 'https://console.cloud.google.com/net-security/firewall-manager/firewall-policies',
  },
  AUTH_AUDIENCE: {
    NAME: 'GCP Auth Audience',
    URL: 'https://console.cloud.google.com/auth/audience',
  },
} as const;

export const OPENWEATHER_LINK = {
  DASHBOARD: {
    NAME: 'OpenWeather Dashboard',
    URL: 'https://home.openweathermap.org/myservices',
  },
  BILLING: {
    NAME: 'OpenWeather Billing',
    URL: 'https://home.openweathermap.org/subscriptions',
  },
  PAYMENT_HISTORY: {
    NAME: 'OpenWeather Payment History',
    URL: 'https://home.openweathermap.org/payments',
  },
} as const;

export const TERRAFORM_LINK = {
  STATUS: {
    NAME: 'Terraform Status',
    URL: 'https://status.hashicorp.com/',
  },
} as const;

export const TAILSCALE_LINK = {
  ADMIN: {
    NAME: 'Tailscale Admin',
    URL: 'https://login.tailscale.com/admin/machines',
  },
  KEYS: {
    NAME: 'Tailscale Auth Keys',
    URL: 'https://login.tailscale.com/admin/settings/keys',
  },
  DNS: {
    NAME: 'Tailscale DNS',
    URL: 'https://login.tailscale.com/admin/dns',
  },
  ACLS: {
    NAME: 'Tailscale ACLs',
    URL: 'https://login.tailscale.com/admin/acls',
  },
} as const;

export const ROBOFLOW_LINK = {
  DASHBOARD: {
    NAME: 'Roboflow Dashboard',
    URL: 'https://app.roboflow.com/',
  },
} as const;

export const DEEPSEEK_LINK = {
  DASHBOARD: {
    NAME: 'DeepSeek Dashboard',
    URL: 'https://platform.deepseek.com/',
  },
  BILLING: {
    NAME: 'DeepSeek Billing',
    URL: 'https://platform.deepseek.com/transactions',
  },
  USAGE: {
    NAME: 'DeepSeek Usage',
    URL: 'https://platform.deepseek.com/usage',
  },
} as const;

export const GROK_LINK = {
  GROK: {
    NAME: 'Grok',
    URL: 'https://grok.com/',
  },
  DASHBOARD: {
    NAME: 'Grok Dashboard',
    URL: 'https://console.x.ai/',
  },
} as const;

export const GEMINI_LINK = {
  DASHBOARD: {
    NAME: 'Google AI Studio Dashboard',
    URL: 'https://aistudio.google.com/',
  },
  API_KEYS: {
    NAME: 'Google AI Studio API Keys',
    URL: 'https://aistudio.google.com/api-keys',
  },
  BILLING: {
    NAME: 'Google AI Studio Billing',
    URL: 'https://aistudio.google.com/billing',
  },
  USAGE: {
    NAME: 'Google AI Studio Usage',
    URL: 'https://aistudio.google.com/usage',
  },
} as const;

export const ANTHROPIC_LINK = {
  DASHBOARD: {
    NAME: 'Anthropic Dashboard',
    URL: 'https://platform.claude.com/dashboard',
  },
  BILLING: {
    NAME: 'Anthropic Billing',
    URL: 'https://platform.claude.com/workspaces/default/cost',
  },
  PAYMENT_HISTORY: {
    NAME: 'Anthropic Payment History',
    URL: 'https://platform.claude.com/settings/billing',
  },
  USAGE: {
    NAME: 'Anthropic Usage',
    URL: 'https://platform.claude.com/usage',
  },
} as const;

export const STRIPE_LINK = {
  DASHBOARD: {
    NAME: 'Stripe Dashboard',
    URL: 'https://dashboard.stripe.com/',
  },
  BILLING: {
    NAME: 'Stripe Billing',
    URL: 'https://dashboard.stripe.com/billing',
  },
  PAYMENT_HISTORY: {
    NAME: 'Stripe Payment History',
    URL: 'https://dashboard.stripe.com/invoices',
  },
  USAGE: {
    NAME: 'Stripe Usage',
    URL: 'https://dashboard.stripe.com/meters',
  },
  API_MANAGEMENT: {
    NAME: 'Stripe API Management',
    URL: 'https://dashboard.stripe.com/apikeys',
  },
  STATUS: {
    NAME: 'Stripe Status',
    URL: 'https://status.stripe.com/',
  },
} as const;

export const CARTESIA_LINK = {
  SUBSCRIPTION: {
    NAME: 'Cartesia Subscription',
    URL: 'https://play.cartesia.ai/settings/subscription',
  },
  API_KEYS: {
    NAME: 'Cartesia API Keys',
    URL: 'https://play.cartesia.ai/keys',
  },
} as const;

export const ELEVENLABS_LINK = {
  DASHBOARD: {
    NAME: 'ElevenLabs Dashboard',
    URL: 'https://elevenlabs.io/app',
  },
  API_KEYS: {
    NAME: 'ElevenLabs API Keys',
    URL: 'https://elevenlabs.io/app/api/api-keys',
  },
} as const;

export const RESEND_LINK = {
  DOMAINS: {
    NAME: 'Resend Domains',
    URL: 'https://resend.com/domains',
  },
  EMAILS: {
    NAME: 'Resend Emails',
    URL: 'https://resend.com/emails',
  },
  API_KEYS: {
    NAME: 'Resend API Keys',
    URL: 'https://resend.com/api-keys',
  },
} as const;

export const PROTON_LINK = {
  MAIL: {
    NAME: 'Proton Mail',
    URL: 'https://mail.proton.me/u/0/inbox',
  },
  CALENDAR: {
    NAME: 'Proton Calendar',
    URL: 'https://calendar.proton.me/u/0',
  },
  DRIVE: {
    NAME: 'Proton Drive',
    URL: 'https://drive.proton.me/u/0',
  },
  PASS: {
    NAME: 'Proton Pass',
    URL: 'https://pass.proton.me/u/0',
  },
  ACCOUNT: {
    NAME: 'Proton Account',
    URL: 'https://account.proton.me/u/0/mail/dashboard',
  },
} as const;

export const MAC_OS_APP = {
  CHROME: {
    NAME: 'Google Chrome',
  },
  FIREFOX: {
    NAME: 'Firefox',
  },
  SPOTIFY: {
    NAME: 'Spotify',
  },
  SLACK: {
    NAME: 'Slack',
  },
  MESSAGES: {
    NAME: 'Messages',
  },
  WHATSAPP: {
    NAME: 'WhatsApp',
  },
} as const;
