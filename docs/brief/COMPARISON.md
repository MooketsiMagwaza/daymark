# Two readings compared

[UNDERSTANDING.md](UNDERSTANDING.md) is the lead's reading, written first. [INTENT_OVERVIEW.md](INTENT_OVERVIEW.md) was written by a Sonnet agent that saw only the raw request.

## Where they agree

The point is one locked system instead of separate screens. Both read "car design" as card design, "label illusions" as labour illusion, "Postle's law" as Postel's law, and "web orders" as work orders. Both say no AI credit in Git, and both saw that labour illusion must not mean invented delays.

## Where they differ, and what was decided

| Topic | Lead | Agent | Decision |
| --- | --- | --- | --- |
| "10-second rule" | Limit for waits | Limit for waits, and a first-time viewer should grasp a screen in 10 s | Wait rule in the system. Comprehension needs people to test; not claimed |
| Skeleton threshold | After 150 ms | Over 300 ms | 150 ms. It avoids a flash and still answers quickly |
| "What products are missing?" | Folded into the evaluation | Its own list | Listed as work orders |
| "How exact order is needed" | Prioritised list | Prioritised and dependency-ordered | Work orders carry a dependency column |
| Mobbin | Not mentioned | Not open source | Checked: its terms also restrict automated use. Patterns came from products' own documentation and open-source projects |
| Reference photos | Say whether they exist | Search, then name or state none | Searched. None in the project |
| Mockup register | Not separate | Asked for | Baseline captures in `docs/audit/screens/`; current designs live on `/design/` |

## What the agent caught that the lead missed

The 10-second comprehension reading, dependency order for the work list, and treating mockups as their own list.
