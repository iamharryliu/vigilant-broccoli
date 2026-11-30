# Recurring tasks

A task in Local or Database storage can repeat. Google storage has no repeat control: Google Tasks' API has no recurrence field, so a task set to repeat in Google's own apps still arrives as an ordinary task.

- **Setting it:** a task's ellipsis menu has Repeat, which opens `TaskRepeatDialog` from `react-lib-tasks` around the same `TaskScheduleFields` Hearth's task manager uses (Daily, Weekdays, Weekends, Every week, Weekday of month, Date of month, Annually). Saving "Does not repeat" clears the schedule. A repeating task shows its schedule (`describeDays`) under the title.
- **Completing:** checking a repeating task adds its next occurrence as a new task with the same title and notes, `due` set to the next matching date after today (or after the task's own due date when that is later), and the same schedule. The completed task stays in Completed. Unchecking a completed task does not remove the occurrence added when it was completed.
- **Storage:** `recurrence` is a `TaskSchedule` stored beside each task. Local keeps it in the task's localStorage record (`createLocalTasksAdapter`); Database in the `app_tasks.recurrence` jsonb column (`supabase/migrations/20261130000000_add_app_tasks_recurrence.sql`, run by the deploy's migration step). Both return it on `GET /api/tasks` and accept it on `POST`/`PATCH` (`null` clears it).
- **Gating:** `GoogleTasksComponent`'s `enableRecurrence` prop shows the Repeat action and label; `TasksApp` passes it for every mode but Google.
