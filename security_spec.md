# Security Specification — GRIT Physical Chemistry CBT

## 1. Data Invariants
1. **Strict Tenant Isolation + Verified Admin Read**: Every student owns `/users/{userId}` and its subcollections. Regular students cannot read, list, create, update, or delete any other student's documents. Only the verified admin email (`kundanpt1983@gmail.com`) can read/list student profiles, progress, sprints, and backups for cohort monitoring and support.
2. **Global Platform Settings (`/admin_config/settings`) & Owner Profile (`/admin_config/owner`)**: `/admin_config/settings` is readable by verified signed-in students; `/admin_config/owner` allows public `get` (no `list`) so visitors and students can view the About Owner tab. Both documents are writable strictly by `kundanpt1983@gmail.com`.
3. **Verified Google Identity**: All student data writes/reads require `request.auth != null` and `request.auth.token.email_verified == true`.
4. **Zero Shadow Fields**: All documents enforce `keys().hasAll(...) && keys().hasOnly(...)` on `create`, and strict `affectedKeys().hasOnly(...)` action branches wrapped by `isValid[Entity](incoming())` on `update`.
5. **Immutable Audit & Ownership Fields**: `uid`, `createdAt`, `completedAt`, and `email` (after creation) are immutable. Historical `sprints` and `backups` documents are append-only (no `update` allowed).
6. **Bounded Payloads & Server Timestamps**: Explicit `.size()`, enum, integer range bounds on `studentProfile`, `streak`, `stats`, `preferences`, `notes`, `leaderboard`, and `admin_config`. Server `request.time` enforced on every timestamp.
7. **Private MCQ Bookmarks (`/users/{userId}/notes/{questionId}`)**: Strictly owned by `userId` (readable by admin for support); max 600 characters per note.
8. **Opt-In Weekly Leaderboard (`/leaderboard/{userId}`)**: Contains zero PII (only `nickname`, `avatar`, `targetExam`, `safeMarks`, `masteredCount`, `streak`, `weekKey`, `weekSolved`). Readable by verified signed-in users; writable/deletable strictly by `isOwner(userId)`.

