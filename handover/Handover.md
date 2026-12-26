# Handover

- Status: complete — NovaTech populated with 20 additional internships and 100 linked dummy candidates/applications.
- Next exact action: refresh NovaTech recruiter dashboard and inspect postings/candidate pipeline.
- Blockers: `RTK.md`, `handover/README.md`, `handover/Architecture.md`, and `handover/Constraints.md` absent.
- Tests: exact MongoDB counts verified; MongoDB/backend/frontend listeners active.
- Rollback: targeted removal of `@studentmail.example` users, linked profiles/applications, and script-defined NovaTech roles.
- Model: Codex GPT-5.
- Date: 2026-09-10.
- Repo: project root (`Major Project - 0001`).
- Branch: `Changed-10`.
- Commit: none.

## 2026-12-26: pushed to GitHub, not yet live
- Repo/branch/commit: `kirti-vispute/ai-internship-platform`, `Changed-10`, 848731a. Model: Claude Sonnet 5.6.
- Tests: backend jest 183/183, frontend vitest 130/130, tsc clean, `next build` compiles. Browser suite not rerun.
- Not live: production builds from `main`, which has its own newer redesign; a merge currently has 86 conflicting files.
- Blocker: `npm run build` fails on `Changed-10` in the deployment guard (`ai.skill-gap-confidence`, `ai.hiring-engine`; both fail on aba702e too). `main` no longer has that prebuild step. Vercel preview for 848731a failed; its log was not read.
- Next action: owner decides whose design goes live (teammate's on `main`, or this one).
- Rollback: `git revert 848731a` on `Changed-10`. `main` and the live site are unchanged.
