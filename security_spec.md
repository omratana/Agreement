# Security Specification & Payload TDD (`firestore.rules`)

## 1. Data Invariants
1. Every document in `/agreements/{agreementId}` MUST belong to a verified authenticated user (`ownerId == request.auth.uid`), with `agreementId` matching `^[a-zA-Z0-9_\-]+$` and length `<= 128`, and `data.id == agreementId`.
2. Every document in `/userSettings/{userId}` MUST have `userId == request.auth.uid` and `ownerId == request.auth.uid`.
3. Every `create` MUST assert `createdAt == request.time` and `updatedAt == request.time`. Every `update` MUST preserve immutable `id`, `ownerId`, and `createdAt`, while setting `updatedAt == request.time`.
4. Patient PII (names, phone numbers, IDs, NSSF cards, addresses) in `/agreements/{agreementId}` MUST only be readable (`get` and `list`) by the owning user (`resource.data.ownerId == request.auth.uid`) or a verified Admin.
5. Client writes to `/admins/{userId}` are unconditionally denied (`allow write: if false`).

## 2. Dirty Dozen Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated read/write** to `/agreements/test-1`.
2. **Unverified email write** (`email_verified: false`) creating `/agreements/test-2`.
3. **UID spoofing on create**: `ownerId: "victim-uid"` when `auth.uid == "attacker-uid"`.
4. **Path ID mismatch / ID poisoning**: writing `/agreements/bad$id!` or `data.id != agreementId`.
5. **Shadow / Ghost field injection on create**: adding `"isAdmin": true` or `"ghost": "x"` to `/agreements/{id}`.
6. **Shadow / Ghost field injection on update**: adding `"extra": 1` during update.
7. **Timestamp forgery on create**: setting client timestamp instead of `request.time`.
8. **Immutable field mutation on update**: changing `ownerId` or `createdAt` during update.
9. **Cross-user PII `get`**: user B reading user A's `/agreements/{id}`.
10. **Blanket `list` scraping**: querying `collection('agreements')` without `where('ownerId', '==', auth.uid)`.
11. **Oversized string / DoW payload**: `payerName` > 200 chars or `serviceName` > 300 chars.
12. **Unbounded array / invalid enum**: `departmentOptions` > 50 items or `coverageType: "invalid"`.
