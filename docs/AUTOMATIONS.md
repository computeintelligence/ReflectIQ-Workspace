# Automations

`/automations` lists a person's workflows; `/automations/:id` is the React Flow editor.

- `src/lib/automations/catalog.js` describes every step (settings, outputs, exits). The editor's
  forms and the server's checks are both drawn from it, so a new step starts there, then gets its
  behaviour in `actions.server.js` and its icon in `components/automations/StepIcon.jsx`.
- `engine.server.js` carries out a run one step at a time and saves after each. A run can wait for
  days, move to another request when time is short, or be recovered after a crash. A step with an
  outside effect that was interrupted fails instead of being repeated.
- Browsers can edit only an automation's name, description and draft `graph`. Publishing, running and
  recording results happen in `src/lib/automation-fns.js` with the service role after an owner check.
- Tables, event triggers and the queue: `supabase/migrations/20261225150000_automations.sql`.

## The background runner

Supabase's `pg_cron` calls `automation_kick()` every minute. When a schedule is due or a run is
queued it posts to `/api/public-routes/automations/tick` with the secret in `automation_runtime`.
Form answers, new files and webhooks call it straight away.

**The runner has to know the app's address.** It is stored in the database, and has to be changed
whenever the app moves (it points at the development preview until then):

```sql
update automation_runtime set app_url = 'https://your-domain.example';
```

While the address is unreachable, runs stay queued and the Automations page says they are late.
Runs are kept for 30 days. An event can start one automation at most 120 times an hour, and an
automation that fails 10 times in a row is turned off and its owner notified.
