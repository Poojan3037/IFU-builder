---
name: implement
description: "Implement a piece of work based on a spec or set of tickets."
disable-model-invocation: true
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Before you change behaviour, call the Skill tool with "tdd".

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Do not commit, stage, stash, or push anything, at any point. The user reviews the code and commits it themselves. Leave all work as uncommitted changes in the working tree.

Once done, call the Skill tool with "code-review", using `HEAD` as the fixed point, so it reviews the uncommitted changes and untracked files. Leave any fixes uncommitted too.

Finish by summarising what changed, file by file, along with the typecheck, test and review results, so the user can review the work.
