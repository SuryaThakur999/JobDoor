# The hiring panel, as JobDoor uses it

Vendored from https://github.com/alexyc9381/hiring-panel-skill (MIT, Alex Chen,
@nocodealex), version 1.0.0, single commit 2026-10-11. The original SKILL.md and
LICENSE are kept here unchanged so the source is auditable.

The skill itself is prompt-only: seven reviewers (an automated screen, a hiring
manager, and five readers who judge alone) then a rebuild with the mistakes fixed.
It needs eight model calls per resume, which is more than writing the resume costs.

So JobDoor uses two things from it:

1. A hard gate. The panel's criteria are encoded in the writer
   (`server/rewrite/api/rewrite.js`, `panelReview`) as one deterministic review out
   of 100 with a pass mark of 85. A CV below the mark is sent back to the writer
   once with the panel's own notes, and rejected if it still falls short. The score
   is returned with every CV as `panel`.
2. The original skill, unchanged, for a full seven-reviewer run on demand: hand it
   a resume and a posting and it returns the verdicts, the numbered mistakes and a
   rebuilt resume.

The gate is JobDoor's own rubric. It is not a vendor score and it is not a promise
that a resume will pass a real employer's system.
