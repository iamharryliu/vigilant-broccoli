# Local Manager Next

Management dashboard with calendar, notepad and quick links home tabs.

## Table of Contents

- [Stack](#stack)
- [App Dependencies](#app-dependencies)
- [Environment](#environment)

## Stack

- Language - TypeScript
- Framework - Next.js
- Build Tool - Next.js
- External libs
  - dnd-kit
  - jsQR
  - Leaflet / react-leaflet
  - lucide-react
  - react-markdown
  - Socket.IO client
  - Tailwind CSS
- Internal libs
  - `@harry/personal`
  - `@harry/private`
  - `audio`
  - `calendar-event-bookmarklet`
  - `chatbot`
  - `common-js`
  - `common-node`
  - `deployment`
  - `devops-cli`
  - `file-explorer`
  - `github-workspace`
  - `github-workspace-js`
  - `google-workspace`
  - `infrastructure`
  - `job-application-bookmarklet`
  - `llm-schemas`
  - `manager`
  - `money-movement`
  - `newspaper`
  - `private-infrastructure`
  - `public-links`
  - `react-lib`
  - `react-lib-auth`
  - `react-lib-calendar`
  - `react-lib-crud-list`
  - `react-lib-email-signature`
  - `react-lib-higher-level`
  - `react-lib-language-learning`
  - `react-lib-media`
  - `react-lib-quick-links`
  - `react-lib-speech`
  - `react-lib-tasks`
  - `react-utility`
  - `realtime`
  - `resume`
  - `sidebar`
  - `storage`
- Cloud services
  - Cloudflare R2
  - GitHub REST API
  - Gmail API
  - Google OAuth
  - Google Tasks & Calendar
  - MongoDB
  - Open-Meteo
  - OpenAI API
  - OpenWeatherMap
  - Stripe
  - Supabase

## App Dependencies

- [Cloud Services Next](../cloud-services-next) - embeds
- [Context MD](../context-md) - embeds
- [Docs MD](../docs-md) - embeds
- [Feedback Service](../../api/feedback-service) - calls
- [Job Hunt](../job-hunt-next) - embeds
- [Local Services Next](../local-services-next) - embeds
- [Music Next](../music-next) - embeds
- [Personal Website (React)](../personal-website-react) - embeds
- [Project Overview](../project-overview) - embeds
- [Socket Server (Socket.IO)](../../socket-server-socketio) - calls
- [Tasks](../tasks-next) - embeds
- [Text Tools UI](../text-tools-ui) - embeds
- [Utilities UI](../utilities-ui) - embeds
- [VB Express](../../api/vb-express) - calls
- [Weather](../weather-next) - embeds

## Environment

- [.env.local.example](./.env.local.example)
- [.env.demo](./.env.demo)
