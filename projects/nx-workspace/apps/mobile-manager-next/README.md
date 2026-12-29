# Mobile Manager Next

Mobile dashboard with calendar, tasks, notepad, weather, language learning and quick links including Agentic workflows.

## Table of Contents

- [Stack](#stack)
- [App Dependencies](#app-dependencies)
- [Environment](#environment)

## Stack

- Language - TypeScript
- Framework - Next.js
- Build Tool - Next.js
- External libs
  - lucide-react
  - Zod
- Internal libs
  - `@harry/personal`
  - `@harry/private`
  - `common-js`
  - `common-node`
  - `google-workspace`
  - `infrastructure`
  - `llm-schemas`
  - `manager`
  - `newspaper`
  - `public-links`
  - `react-lib`
  - `react-lib-auth`
  - `react-lib-calendar`
  - `react-lib-higher-level`
  - `react-lib-language-learning`
  - `react-lib-media`
  - `react-lib-quick-links`
  - `react-lib-speech`
  - `react-lib-tasks`
  - `realtime`
  - `sidebar`
  - `user-agent`
- Cloud services
  - Google Workspace APIs
  - Nominatim / OpenStreetMap
  - Open-Meteo
  - Supabase

## App Dependencies

- [Context MD](../ui/context-md) - embeds
- [Docs MD](../ui/docs-md) - embeds
- [Feedback Service](../api/feedback-service) - calls
- [Personal Website (React)](../ui/personal-website-react) - embeds
- [Project Overview](../ui/project-overview) - embeds
- [Tasks](../ui/tasks-next) - embeds
- [Utilities UI](../ui/utilities-ui) - embeds
- [VB Express](../api/vb-express) - calls
- [Weather](../ui/weather-next) - embeds

## Environment

- [.env.demo](./.env.demo)
- [.env.example](./.env.example)
