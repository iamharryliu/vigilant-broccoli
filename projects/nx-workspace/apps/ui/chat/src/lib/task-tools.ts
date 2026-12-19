import type OpenAI from 'openai';
import {
  addHearthItem,
  HEARTH_LIST,
  removeHearthItem,
  type HearthList,
} from './hearth-tasks';
import { addTask, listTaskLists, removeTask } from './tasks';

const TOOL = {
  ADD_HOME_ITEM: 'add_home_item',
  ADD_TASK: 'add_task',
  LIST_TASK_LISTS: 'list_task_lists',
  REMOVE_HOME_ITEM: 'remove_home_item',
  REMOVE_TASK: 'remove_task',
} as const;

export const TASKS_PROMPT =
  '\n\nYou have two places to add items. add_home_item writes to the household\'s Hearth app and is required whenever the user says grocery list, shopping, kitchen tasks, home tasks, chores or a household errand such as laundry or dishes: `grocery` for groceries and shopping, `kitchen-tasks` for kitchen chores, `home-tasks` for everything else at home. Words like "home tasks" or "grocery list" name a Hearth list, never a task list. add_task writes to the user\'s personal task lists and is only for personal to-dos that fit no Hearth list or when the user names a personal list; omit `list` for the main one and call list_task_lists if unsure which exist. To remove an item use remove_home_item or remove_task, matching where it would have been added; they remove only pending items by exact title. Confirm briefly where the item went.';

export const TASK_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: TOOL.ADD_TASK,
      description:
        "Add a personal to-do to the user's own task lists. Never use it for grocery, kitchen or home tasks; use add_home_item.",
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'The task title.' },
          list: {
            type: 'string',
            description: 'Title of the task list. Omit for the main task list.',
          },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: TOOL.ADD_HOME_ITEM,
      description:
        "Add an item to one of the household's Hearth lists: grocery list, kitchen tasks or home tasks.",
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'The item or task title.' },
          list: { type: 'string', enum: Object.values(HEARTH_LIST) },
          home: {
            type: 'string',
            description:
              'Name of the Hearth home. Omit unless the user names a home.',
          },
        },
        required: ['title', 'list'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: TOOL.REMOVE_HOME_ITEM,
      description:
        'Remove a pending item from a Hearth list by its exact title.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          list: { type: 'string', enum: Object.values(HEARTH_LIST) },
          home: {
            type: 'string',
            description:
              'Name of the Hearth home. Omit unless the user names a home.',
          },
        },
        required: ['title', 'list'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: TOOL.REMOVE_TASK,
      description:
        "Remove a pending personal to-do from the user's own task lists by its exact title.",
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          list: {
            type: 'string',
            description: 'Title of the task list. Omit to search every list.',
          },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: TOOL.LIST_TASK_LISTS,
      description: "List the titles of the user's task lists.",
      parameters: { type: 'object', properties: {} },
    },
  },
];

// Errors go back to the model as the tool result so it can correct itself
// (for example an unknown list name) instead of failing the chat stream.
export const runTaskTool = async (
  email: string,
  call: { name: string; args: string },
) => {
  try {
    if (call.name === TOOL.LIST_TASK_LISTS) {
      return JSON.stringify(await listTaskLists(email));
    }
    if (call.name === TOOL.ADD_TASK) {
      const { title, list } = JSON.parse(call.args || '{}') as {
        title?: string;
        list?: string;
      };
      if (!title?.trim()) return 'Missing title';
      return `Added to "${await addTask(email, title.trim(), list)}"`;
    }
    if (call.name === TOOL.ADD_HOME_ITEM) {
      const { title, list, home } = JSON.parse(call.args || '{}') as {
        title?: string;
        list?: string;
        home?: string;
      };
      if (!title?.trim()) return 'Missing title';
      if (!Object.values(HEARTH_LIST).includes(list as HearthList)) {
        return `Unknown list. Use one of: ${Object.values(HEARTH_LIST).join(', ')}`;
      }
      const homeName = await addHearthItem(
        email,
        list as HearthList,
        title.trim(),
        home,
      );
      return `Added to ${list} in ${homeName}`;
    }
    if (call.name === TOOL.REMOVE_HOME_ITEM) {
      const { title, list, home } = JSON.parse(call.args || '{}') as {
        title?: string;
        list?: string;
        home?: string;
      };
      if (!title?.trim()) return 'Missing title';
      if (!Object.values(HEARTH_LIST).includes(list as HearthList)) {
        return `Unknown list. Use one of: ${Object.values(HEARTH_LIST).join(', ')}`;
      }
      const removed = await removeHearthItem(
        email,
        list as HearthList,
        title.trim(),
        home,
      );
      return `Removed ${removed.count} from ${list} in ${removed.homeName}`;
    }
    if (call.name === TOOL.REMOVE_TASK) {
      const { title, list } = JSON.parse(call.args || '{}') as {
        title?: string;
        list?: string;
      };
      if (!title?.trim()) return 'Missing title';
      return `Removed ${await removeTask(email, title.trim(), list)}`;
    }
    return `Unknown tool ${call.name}`;
  } catch (error) {
    return `Error: ${(error as Error).message}`;
  }
};
