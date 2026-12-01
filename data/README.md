# Study data examples

Both JSON files contain synthetic demonstration records, not a history of real assignments or completed work.

The same files supply the Week 13 agent's read-only tools. Their `start_date` and `end_date` declare assignment coverage; missing availability records remain unknown inside or outside that window.

- `week-12.json`: 210 minutes of assignments and 210 known available minutes. All work can fit on or before its deadline.
- `over-capacity.json`: 150 minutes of assignments, 30 available minutes on November 22, zero on November 23, and unknown availability on November 24. At least 120 minutes must remain unscheduled.
- `week-14.json`: 240 minutes of work due December 2-3 and 240 minutes available December 1-3. All work fits before its deadlines.
- `week-14-limited.json`: 240 minutes of work, 30 available minutes on December 1, zero on December 2, and unknown availability on December 3. The schedule retains 210 minutes as unfinished.

Input fields:

| Field | Meaning |
| --- | --- |
| `start_date`, `end_date` | Inclusive planning range in `YYYY-MM-DD` format, at most 31 days |
| `assignments[].id` | Unique assignment identifier |
| `assignments[].title`, `course` | Nonempty task and course names |
| `assignments[].deadline` | Last local calendar day on which the assignment may be scheduled |
| `assignments[].estimated_minutes` | Positive integer amount of remaining work |
| `availability[].date` | Unique day within the planning range |
| `availability[].minutes` | Integer daily time budget from 0 to 1,440 minutes |

Dates are calendar dates, with no conversion between time zones. Data from historical dates can be replayed for evaluation. Assignment deadlines can fall outside the planning range; already overdue work is left unscheduled. Missing days remain unknown. The application never treats a missing record as free time.
