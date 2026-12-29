# 4. Changes merge by field

**Decided:** what is sent is the difference, field by field. When two people change one task, both changes stay unless they are to the same field. Then the later one wins.

Locking a task while someone looks at it is worse than a rare lost word. Undo uses the same code, so it takes back your change and never a teammate's.

**The price:** two people typing in the same paragraph overwrite each other. Whether that happens often enough to matter is measured before it is built (DM-55).
