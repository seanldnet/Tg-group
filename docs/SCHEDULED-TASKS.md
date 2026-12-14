# Bot scheduled tasks (phase 1)

Scheduled tasks belong to one tenant, one Telegram Bot, and one active group. They are executed by that Bot's existing Poller worker using the Bot's decrypted token; there is no platform-wide shared schedule.

## Supported task types

- `announcement`: scheduled group announcement
- `reminder`: scheduled reminder
- `message`: scheduled plain-text message

Media uploads, automatic cleanup, and arbitrary rule actions are not part of phase 1.

## Schedule types

- `once`: `run_at` is an RFC3339 timestamp with an explicit offset.
- `daily`: `local_time` is HH:MM and `timezone` is an IANA timezone such as `Asia/Tokyo`.
- `weekly`: `local_time`, IANA `timezone`, and `weekdays` are required. Weekdays use ISO numbering (Monday=1 through Sunday=7).

Daily and weekly tasks use local wall-clock time. A local time that does not exist during a daylight-saving spring-forward transition is skipped for that date. The next valid occurrence is calculated in the same timezone.

## Management endpoints

All endpoints require the normal signed-in user session and enforce tenant/Bot/group ownership.

- `GET /api/v1/bots/{botID}/scheduled-tasks`
- `POST /api/v1/bots/{botID}/scheduled-tasks`
- `PATCH /api/v1/bots/{botID}/scheduled-tasks/{taskID}/status` with `{"status":"paused"}` or `{"status":"active"}`
- `DELETE /api/v1/bots/{botID}/scheduled-tasks/{taskID}`
- `GET /api/v1/bots/{botID}/scheduled-tasks/{taskID}/runs?limit=20&offset=0`

Example create request:

```json
{
  "group_id": "GROUP_UUID",
  "task_type": "announcement",
  "title": "Daily group notice",
  "message": "Please read the pinned group rules.",
  "schedule_type": "weekly",
  "run_at": "",
  "local_time": "09:00",
  "timezone": "Asia/Tokyo",
  "weekdays": [1, 3, 5]
}
```

## Execution and recovery

- Each Bot worker claims at most 10 due tasks per polling cycle with PostgreSQL row locks and `SKIP LOCKED`.
- A five-minute lease prevents concurrent workers from sending the same task simultaneously.
- Each scheduled occurrence and attempt has a unique run record.
- Delivery failures receive up to three total attempts: initial attempt, then retries after one minute and five minutes.
- A one-time task becomes failed after its final failed attempt. A recurring task advances to its next scheduled occurrence.
- If a worker lease expires while a run is still marked sending, the run becomes `unknown`. It is not automatically resent because Telegram may already have accepted the message; this avoids duplicate delivery at the cost of requiring manual review.
- Pause, resume, and delete operations are audited. A task currently holding a worker lease cannot be modified or deleted.

## Explicit limitations

Phase 1 sends text only. It does not yet support media, recurring calendar exceptions/holidays, task editing, cleanup actions, rule-engine actions, or manual replay of individual run records. Telegram delivery is best-effort; an `unknown` result is not proof of success or failure.
