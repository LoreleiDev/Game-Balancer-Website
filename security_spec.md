# Security Specification — Timbang Game

## 1. Data Invariants
1. Every document under `/games/{gameId}` and its subcollections (`items`, `bosses`, `abilities`, `simulations`) requires an authenticated user with `email_verified == true`.
2. `ownerId` must always equal `request.auth.uid` on create and remain immutable on update.
3. All subcollection operations verify ownership of the parent `/games/{gameId}` document (`get(...).data.ownerId == request.auth.uid`).
4. `list` queries on `/games` strictly enforce `resource.data.ownerId == request.auth.uid`.
5. `list` queries on subcollections enforce parent ownership and `resource.data.ownerId == request.auth.uid`.
6. Every document ID passes `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
7. `createdAt` and `updatedAt` are strictly validated against `request.time`. `createdAt` is immutable on update.
8. Strict `hasAll` + `hasOnly` key checks on create and `affectedKeys().hasOnly(...)` on update block shadow/ghost fields.
9. All numeric fields are bounded within realistic balancing ranges (preventing NaN/Infinity/resource poisoning).
10. All strings enforce explicit `.size()` bounds.
11. `simulations` snapshots are immutable after creation (append-only, owner may delete).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: Create `/games/g1` with `request.auth == null`.
2. **Unverified email write**: Create `/games/g1` with `email_verified: false`.
3. **Identity spoofing**: Create `/games/g1` with `ownerId: "victim-uid"` while signed in as `"attacker-uid"`.
4. **Shadow field injection**: Create `/games/g1` with extra field `isAdmin: true`.
5. **Owner reassignment update**: Update `/games/g1` changing `ownerId` to another UID.
6. **Timestamp spoofing**: Create `/games/g1` with client-forged `createdAt` != `request.time`.
7. **ID poisoning**: Create `/games/../../invalid$id` with invalid characters or >128 length.
8. **Cross-tenant subcollection write**: Create `/games/victimGame/items/i1` with `ownerId: "attacker-uid"`.
9. **Blanket list scraping**: Query `/games` without `where('ownerId', '==', uid)`.
10. **Value poisoning on update**: Update `/games/g1` setting `name` to a 500-char string or non-string boolean.
11. **Simulation tampering**: Update an existing `/games/g1/simulations/s1` changing `outcome: "Menang"`.
12. **Orphaned subcollection create**: Create `/games/nonexistent/bosses/b1` where parent game does not exist.
