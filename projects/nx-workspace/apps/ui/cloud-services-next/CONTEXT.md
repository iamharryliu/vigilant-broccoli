# Agent Context — cloud-services-next

## Table of Contents

- [Nuances](#nuances)
  - [This app is a zone under local-manager-next's origin](#this-app-is-a-zone-under-local-manager-nexts-origin)

## Nuances

### This app is a zone under local-manager-next's origin

`basePath` is `/dev-dashboard/cloud`; `local-manager-next` rewrites that prefix to `127.0.0.1:1338` and iframes it in the Cloud Services dashboard tab. Its prefix lives in the manager's `next.config.js` as `CLOUD_SERVICES_PATH` and in the dashboard page; follow the shared [zone rules](../../../CONTEXT.md#zone-apps-depend-on-local-manager-next-for-prefix-sign-in-and-deploy-order) for sign-in, deploy order and the [basePath fetch prefix](../../../CONTEXT.md#client-fetches-in-a-basepath-zone-app-need-the-basepath-prefix).
