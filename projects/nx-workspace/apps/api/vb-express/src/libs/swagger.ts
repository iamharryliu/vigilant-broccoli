import {
  HONEYPOT_FIELD_NAME,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { createSwaggerSpec } from '@vigilant-broccoli/fastify';

const SERVICE_TITLE = 'vb-express';
const SERVICE_DESCRIPTION =
  "Personal API gateway: better-auth sessions, API key admin, Google Tasks, LLM-backed parsing (calendar, tasks, receipts, recipes, storage), messaging, and audio. /api routes require an x-api-key header with the matching service permission, except the read-only GET /api/public/event-calendars, which needs no key and returns only public event calendars, and the read-only GET /api/public/photography/albums and /photos/{path}, which need no key and serve only images under the bucket's photography/ folder.";

const JSON_CONTENT = 'application/json';
const MULTIPART_CONTENT = 'multipart/form-data';

const imagesSchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      base64: { type: 'string' },
      mimeType: { type: 'string' },
    },
  },
};

const jsonBody = (schema: unknown, required = true) => ({
  required,
  content: { [JSON_CONTENT]: { schema } },
});

const audioMultipartBody = (extraProperties: Record<string, unknown> = {}) => ({
  required: true,
  content: {
    [MULTIPART_CONTENT]: {
      schema: {
        type: 'object',
        required: ['audio'],
        properties: {
          audio: { type: 'string', format: 'binary' },
          ...extraProperties,
        },
      },
    },
  },
});

const UNAUTHORIZED_RESPONSE = { description: 'Unauthorized' };
const queryParam = (name: string, required = true) => ({
  name,
  in: 'query',
  required,
  schema: { type: 'string' },
});
const STORAGE_PROVIDER_PARAM = {
  ...queryParam('provider'),
  schema: { type: 'string', enum: ['local', 'cloudflare-r2', 'aws-s3', 'gcs'] },
};
const STORAGE_BUCKET_NAME_PARAM = queryParam('bucketName', false);
const STORAGE_FILE_NAME_PARAM = queryParam('fileName');
const STORAGE_FOLDER_PARAM = {
  ...queryParam('folder', false),
  description:
    'Folder the uploaded files are stored under (keys become <folder>/<basename>); no leading slash, empty or ".." segments.',
};
const STORAGE_EXPIRES_IN_SECONDS_PARAM = queryParam('expiresInSeconds');
const STORAGE_ERROR_RESPONSE = {
  description: 'storage-service error (message includes its status)',
};
const TASK_ID_REQUIRED_RESPONSE = { description: 'taskId is required' };
const GOOGLE_TASKS_ERROR_RESPONSE = {
  description: "Google Tasks API error, with Google's status passed through",
};
const PUBLIC_EVENT_CALENDARS_PATH = '/api/public/event-calendars';
const PUBLIC_EVENT_CALENDARS_ERROR_RESPONSE = {
  description:
    'Public event calendars could not be loaded (generic message; details are logged server-side)',
  content: {
    [JSON_CONTENT]: {
      schema: {
        type: 'object',
        required: ['error'],
        properties: { error: { type: 'string' } },
      },
    },
  },
};
const PUBLIC_EVENT_CALENDARS_OK_RESPONSE = {
  description:
    'Event calendars the manager has marked public, oldest first. An empty list is a confirmed empty result. Sent with Cache-Control: no-store.',
  content: {
    [JSON_CONTENT]: {
      schema: {
        type: 'object',
        required: ['calendars'],
        properties: {
          calendars: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'name', 'url'],
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                url: {
                  type: 'string',
                  description: 'Encoded Google Calendar embed/view link',
                },
              },
            },
          },
        },
      },
    },
  },
};
const PUBLIC_PHOTOGRAPHY_ALBUMS_PATH = '/api/public/photography/albums';
const PUBLIC_PHOTOGRAPHY_PHOTO_PATH = '/api/public/photography/photos/{path}';
const PUBLIC_PHOTOGRAPHY_ERROR_RESPONSE = {
  description: 'Photography could not be loaded (generic message)',
  content: {
    [JSON_CONTENT]: {
      schema: {
        type: 'object',
        required: ['error'],
        properties: { error: { type: 'string' } },
      },
    },
  },
};
const PUBLIC_PHOTOGRAPHY_ALBUMS_OK_RESPONSE = {
  description:
    'Albums built from photography/<album>/<image> keys in the default R2 bucket, newest upload first. Sent with Cache-Control: public, max-age=60.',
  content: {
    [JSON_CONTENT]: {
      schema: {
        type: 'object',
        required: ['albums'],
        properties: {
          albums: {
            type: 'array',
            items: {
              type: 'object',
              required: ['slug', 'title', 'photos'],
              properties: {
                slug: { type: 'string' },
                title: { type: 'string' },
                updatedAt: {
                  type: 'string',
                  description:
                    "Time of the album's newest upload; empty when the bucket reports none",
                },
                photos: {
                  type: 'array',
                  items: {
                    type: 'object',
                    required: ['path'],
                    properties: {
                      path: {
                        type: 'string',
                        description:
                          '<album>/<file>, appended to /api/public/photography/photos/',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};
const TASKS_INTERNAL_RESPONSE = {
  description: 'Not authenticated or unexpected error',
};

export const swaggerSpec = createSwaggerSpec({
  title: SERVICE_TITLE,
  description: SERVICE_DESCRIPTION,
  globalSecurity: true,
  paths: {
    '/': {
      get: {
        summary: 'Health check',
        security: [],
        responses: { '200': { description: 'Service name' } },
      },
    },
    [PUBLIC_EVENT_CALENDARS_PATH]: {
      get: {
        summary:
          'Public event calendars (no API key; read-only, is_public rows only)',
        security: [],
        responses: {
          [HTTP_STATUS_CODES.OK]: PUBLIC_EVENT_CALENDARS_OK_RESPONSE,
          [HTTP_STATUS_CODES.TOO_MANY_REQUESTS]: {
            description: 'Rate limit exceeded',
          },
          [HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR]:
            PUBLIC_EVENT_CALENDARS_ERROR_RESPONSE,
        },
      },
    },
    [PUBLIC_PHOTOGRAPHY_ALBUMS_PATH]: {
      get: {
        summary:
          'Public photo albums (no API key; read-only, photography/ folder only)',
        security: [],
        responses: {
          [HTTP_STATUS_CODES.OK]: PUBLIC_PHOTOGRAPHY_ALBUMS_OK_RESPONSE,
          [HTTP_STATUS_CODES.TOO_MANY_REQUESTS]: {
            description: 'Rate limit exceeded',
          },
          [HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR]:
            PUBLIC_PHOTOGRAPHY_ERROR_RESPONSE,
        },
      },
    },
    [PUBLIC_PHOTOGRAPHY_PHOTO_PATH]: {
      get: {
        summary:
          'Public photo bytes for <album>/<file> under photography/ (no API key; images only)',
        security: [],
        parameters: [
          {
            name: 'path',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          [HTTP_STATUS_CODES.OK]: {
            description:
              'Image bytes with an image Content-Type and Cache-Control: public, max-age=86400',
          },
          [HTTP_STATUS_CODES.INVALID_PATH]: {
            description:
              'Path is not <album>/<image>, or the object does not exist',
          },
          [HTTP_STATUS_CODES.TOO_MANY_REQUESTS]: {
            description: 'Rate limit exceeded',
          },
        },
      },
    },
    '/api/__ping': {
      get: {
        summary: 'Authenticated ping (any valid API key)',
        responses: {
          '200': { description: '{ ok: true }' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/auth/{path}': {
      get: {
        summary: 'better-auth endpoints (sessions, Google OAuth, API keys)',
        security: [],
        parameters: [
          {
            name: 'path',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: { '200': { description: 'better-auth response' } },
      },
      post: {
        summary: 'better-auth endpoints (sessions, Google OAuth, API keys)',
        security: [],
        parameters: [
          {
            name: 'path',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: { '200': { description: 'better-auth response' } },
      },
    },
    '/contact/send-message': {
      post: {
        summary: 'Contact form (honeypot + recaptcha protected, no API key)',
        security: [],
        requestBody: jsonBody({
          type: 'object',
          required: ['name', 'email', 'message', 'recaptchaToken'],
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            message: { type: 'string' },
            appName: { type: 'string' },
            recaptchaToken: { type: 'string' },
            [HONEYPOT_FIELD_NAME]: {
              type: 'string',
              description: 'Honeypot spam trap; must be omitted or empty',
            },
          },
        }),
        responses: {
          '200': { description: 'Emails queued' },
          '403': { description: 'Honeypot triggered or recaptcha rejected' },
          '500': { description: 'Email service failure' },
        },
      },
    },
    '/api/admin/api-keys': {
      get: {
        summary: 'List API keys (admin key required)',
        responses: {
          '200': { description: 'Keys with services, owner email, usage' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
      post: {
        summary: 'Create an API key for a user (admin key required)',
        requestBody: jsonBody({
          type: 'object',
          required: ['email'],
          properties: {
            email: { type: 'string' },
            name: { type: 'string' },
            services: { type: 'array', items: { type: 'string' } },
          },
        }),
        responses: {
          '201': { description: 'Created key (plaintext key returned once)' },
          '400': { description: 'email is required' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/admin/api-keys/{id}': {
      patch: {
        summary: 'Update an API key (admin key required)',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            name: { type: 'string' },
            services: { type: 'array', items: { type: 'string' } },
          },
        }),
        responses: {
          '200': { description: 'Updated' },
          '400': { description: 'No valid update fields' },
          '401': UNAUTHORIZED_RESPONSE,
          '404': { description: 'Key not found' },
        },
      },
      delete: {
        summary: 'Delete an API key (admin key required)',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '204': { description: 'Deleted' },
          '401': UNAUTHORIZED_RESPONSE,
          '404': { description: 'Key not found' },
        },
      },
    },
    '/api/messaging/send-text-message': {
      post: {
        summary: 'Send an SMS via Twilio',
        requestBody: jsonBody({
          type: 'object',
          required: ['body', 'from', 'to'],
          properties: {
            body: { type: 'string' },
            from: { type: 'string' },
            to: { type: 'string' },
          },
        }),
        responses: {
          '200': { description: '{ success, sid }' },
          '400': { description: 'Missing body, from, or to' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/messaging/send-email': {
      post: {
        summary: 'Send an email via email-service',
        requestBody: jsonBody({
          type: 'object',
          required: ['to', 'subject'],
          properties: {
            from: { type: 'string' },
            to: { type: 'string' },
            subject: { type: 'string' },
            text: { type: 'string' },
            html: { type: 'string' },
          },
        }),
        responses: {
          '200': { description: '{ success }' },
          '400': { description: 'Missing to or subject' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': { description: 'email-service error' },
        },
      },
    },
    '/api/storage/upload-url': {
      get: {
        summary: 'Get a presigned upload URL from storage-service',
        parameters: [
          STORAGE_PROVIDER_PARAM,
          STORAGE_BUCKET_NAME_PARAM,
          STORAGE_FILE_NAME_PARAM,
          queryParam('contentType'),
          STORAGE_EXPIRES_IN_SECONDS_PARAM,
        ],
        responses: {
          '200': { description: '{ url }' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': STORAGE_ERROR_RESPONSE,
        },
      },
    },
    '/api/storage/download-url': {
      get: {
        summary: 'Get a presigned download URL from storage-service',
        parameters: [
          STORAGE_PROVIDER_PARAM,
          STORAGE_BUCKET_NAME_PARAM,
          STORAGE_FILE_NAME_PARAM,
          STORAGE_EXPIRES_IN_SECONDS_PARAM,
        ],
        responses: {
          '200': { description: '{ url }' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': STORAGE_ERROR_RESPONSE,
        },
      },
    },
    '/api/storage/download-urls': {
      post: {
        summary:
          'Get presigned download URLs for several files from storage-service in one request',
        parameters: [STORAGE_PROVIDER_PARAM, STORAGE_BUCKET_NAME_PARAM],
        requestBody: jsonBody({
          type: 'object',
          required: ['fileNames', 'expiresInSeconds'],
          properties: {
            fileNames: {
              type: 'array',
              maxItems: 500,
              items: { type: 'string' },
            },
            expiresInSeconds: { type: 'number' },
          },
        }),
        responses: {
          '200': { description: '{ urls: string[] } in fileNames order' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': STORAGE_ERROR_RESPONSE,
        },
      },
    },
    '/api/storage/files': {
      get: {
        summary: 'List files in a storage-service bucket',
        parameters: [STORAGE_PROVIDER_PARAM, STORAGE_BUCKET_NAME_PARAM],
        responses: {
          '200': { description: 'Array of { name, size, updatedAt }' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': STORAGE_ERROR_RESPONSE,
        },
      },
      post: {
        summary: 'Upload files to a storage-service bucket',
        parameters: [
          STORAGE_PROVIDER_PARAM,
          STORAGE_BUCKET_NAME_PARAM,
          STORAGE_FOLDER_PARAM,
        ],
        requestBody: {
          required: true,
          content: {
            [MULTIPART_CONTENT]: {
              schema: {
                type: 'object',
                required: ['files'],
                properties: {
                  files: {
                    type: 'array',
                    items: { type: 'string', format: 'binary' },
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: '{ message, files }' },
          '400': { description: 'No valid files provided' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': STORAGE_ERROR_RESPONSE,
        },
      },
    },
    '/api/storage/file': {
      get: {
        summary: 'Download a file from a storage-service bucket',
        parameters: [
          STORAGE_PROVIDER_PARAM,
          STORAGE_BUCKET_NAME_PARAM,
          STORAGE_FILE_NAME_PARAM,
        ],
        responses: {
          '200': {
            description: 'File bytes as an attachment',
            content: {
              'application/octet-stream': {
                schema: { type: 'string', format: 'binary' },
              },
            },
          },
          '400': { description: 'fileName query parameter is required' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': STORAGE_ERROR_RESPONSE,
        },
      },
      delete: {
        summary: 'Delete a file from a storage-service bucket',
        parameters: [
          STORAGE_PROVIDER_PARAM,
          STORAGE_BUCKET_NAME_PARAM,
          STORAGE_FILE_NAME_PARAM,
        ],
        responses: {
          '200': { description: '{ success }' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': STORAGE_ERROR_RESPONSE,
        },
      },
    },
    '/api/tasks/lists': {
      get: {
        summary: 'List Google Task lists (better-auth session cookie)',
        responses: {
          '200': { description: '{ taskLists }' },
          '401': { description: 'No session or Google access token' },
        },
      },
    },
    '/api/tasks': {
      get: {
        summary: 'List tasks (better-auth session cookie)',
        parameters: [
          {
            name: 'taskListId',
            in: 'query',
            schema: { type: 'string', default: '@default' },
          },
        ],
        responses: {
          '200': { description: '{ success, tasks }' },
          '4XX': GOOGLE_TASKS_ERROR_RESPONSE,
          '500': TASKS_INTERNAL_RESPONSE,
        },
      },
      post: {
        summary: 'Create a task (better-auth session cookie)',
        requestBody: jsonBody({
          type: 'object',
          required: ['title'],
          properties: {
            taskListId: { type: 'string', default: '@default' },
            title: { type: 'string' },
            notes: { type: 'string' },
            due: { type: 'string' },
          },
        }),
        responses: {
          '200': { description: '{ success, task }' },
          '4XX': GOOGLE_TASKS_ERROR_RESPONSE,
          '500': TASKS_INTERNAL_RESPONSE,
        },
      },
      patch: {
        summary: 'Update a task (better-auth session cookie)',
        requestBody: jsonBody({
          type: 'object',
          required: ['taskId'],
          properties: {
            taskListId: { type: 'string', default: '@default' },
            taskId: { type: 'string' },
            title: { type: 'string' },
            notes: { type: 'string' },
            due: { type: 'string' },
            status: { type: 'string' },
          },
        }),
        responses: {
          '200': { description: '{ success, task }' },
          '400': TASK_ID_REQUIRED_RESPONSE,
          '4XX': GOOGLE_TASKS_ERROR_RESPONSE,
          '500': TASKS_INTERNAL_RESPONSE,
        },
      },
      delete: {
        summary: 'Delete a task (better-auth session cookie)',
        parameters: [
          {
            name: 'taskListId',
            in: 'query',
            schema: { type: 'string', default: '@default' },
          },
          {
            name: 'taskId',
            in: 'query',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '200': { description: '{ success }' },
          '400': TASK_ID_REQUIRED_RESPONSE,
          '4XX': GOOGLE_TASKS_ERROR_RESPONSE,
          '500': TASKS_INTERNAL_RESPONSE,
        },
      },
    },
    '/api/tasks/parse-image': {
      post: {
        summary: 'Extract task items from text and/or images via LLM',
        requestBody: jsonBody({
          type: 'object',
          properties: {
            text: { type: 'string' },
            images: imagesSchema,
            availableLists: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  title: { type: 'string' },
                },
              },
            },
          },
        }),
        responses: {
          '200': { description: '{ items, suggestedListId }' },
          '400': { description: 'Provide text or at least one image' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/llm': {
      post: {
        summary: 'Proxy an LLM completion request to llm-service',
        requestBody: jsonBody({
          type: 'object',
          required: ['userPrompt', 'model'],
          properties: {
            userPrompt: { type: 'string' },
            systemPrompt: { type: 'string' },
            model: { type: 'string' },
            images: imagesSchema,
            jsonSchema: { type: 'object' },
          },
        }),
        responses: {
          '200': { description: '{ outputs }' },
          '401': UNAUTHORIZED_RESPONSE,
          '502': { description: 'llm-service error' },
        },
      },
    },
    '/api/chat': {
      post: {
        summary: 'Proxy a streamed chat completion to llm-service',
        requestBody: jsonBody({
          type: 'object',
          required: ['messages'],
          properties: {
            messages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  role: {
                    type: 'string',
                    enum: ['user', 'assistant', 'system'],
                  },
                  content: { type: 'string' },
                },
              },
            },
            systemPrompt: { type: 'string' },
            model: { type: 'string' },
          },
        }),
        responses: {
          '200': {
            description: 'Streamed plain-text response',
            content: { 'text/plain': { schema: { type: 'string' } } },
          },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/calendar/parse': {
      post: {
        summary:
          'Extract calendar events from text, images and http(s) links in the text via LLM. Linked pages are fetched server-side (public hosts only).',
        requestBody: jsonBody({
          type: 'object',
          properties: {
            text: { type: 'string' },
            images: imagesSchema,
            timeZone: { type: 'string', default: 'America/New_York' },
          },
        }),
        responses: {
          '200': { description: '{ events }' },
          '400': { description: 'Provide text or at least one image' },
          '401': UNAUTHORIZED_RESPONSE,
          '422': { description: 'No events found in input' },
        },
      },
    },
    '/api/voice-list': {
      post: {
        summary: 'Transcribe audio and extract list items via LLM',
        requestBody: audioMultipartBody({ context: { type: 'string' } }),
        responses: {
          '200': { description: '{ items }' },
          '400': { description: 'No audio file provided' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/speech-to-text': {
      post: {
        summary: 'Transcribe an audio file',
        requestBody: audioMultipartBody(),
        responses: {
          '200': { description: '{ transcript }' },
          '401': UNAUTHORIZED_RESPONSE,
          '500': { description: 'Transcription failed' },
        },
      },
    },
    '/api/text-to-speech': {
      post: {
        summary: 'Generate speech audio from text',
        requestBody: jsonBody({
          type: 'object',
          required: ['text'],
          properties: {
            text: { type: 'string' },
            voiceId: { type: 'string' },
            languageCode: { type: 'string' },
            provider: { type: 'string', enum: ['elevenlabs', 'cartesia'] },
          },
        }),
        responses: {
          '200': {
            description: 'audio/mpeg stream',
            content: {
              'audio/mpeg': { schema: { type: 'string', format: 'binary' } },
            },
          },
          '400': { description: 'Text is required' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/text-to-speech/voices': {
      get: {
        summary: 'List the Cartesia voices available to the account',
        responses: {
          '200': {
            description: '[{ id, name, language, gender?, description? }]',
          },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/where-is/analyze': {
      post: {
        summary: 'Identify household items in storage-area images via LLM',
        requestBody: jsonBody({
          type: 'object',
          required: ['images'],
          properties: {
            images: imagesSchema,
            existingTags: { type: 'array', items: { type: 'string' } },
          },
        }),
        responses: {
          '200': { description: '{ tags }' },
          '400': { description: 'images is required' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/price-tracker/analyze': {
      post: {
        summary: 'Parse receipt images into purchased items via LLM',
        requestBody: jsonBody({
          type: 'object',
          required: ['images'],
          properties: { images: imagesSchema },
        }),
        responses: {
          '200': { description: '{ store, purchasedAt, items }' },
          '400': { description: 'images is required' },
          '401': UNAUTHORIZED_RESPONSE,
        },
      },
    },
    '/api/recipe/scrape': {
      post: {
        summary:
          'Extract a recipe as markdown from a URL, pasted text, or image(s) via LLM',
        requestBody: jsonBody({
          type: 'object',
          properties: {
            url: { type: 'string' },
            text: { type: 'string' },
            images: imagesSchema,
            languageCode: { type: 'string' },
          },
        }),
        responses: {
          '200': { description: '{ title, markdown }' },
          '400': {
            description: 'Provide a url, pasted text, or at least one image',
          },
          '401': UNAUTHORIZED_RESPONSE,
          '422': { description: 'No recipe could be found' },
          '502': { description: 'Could not reach or read the given URL' },
        },
      },
    },
  },
});
