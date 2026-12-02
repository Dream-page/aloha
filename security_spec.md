# Security Specification: Hawaii Mom Trip Planner

## 1. Data Invariants
1. A trip document at `/trips/{tripId}` can only be created by the bootstrapped owner (`hyoleen123@gmail.com` with `email_verified == true`), with `ownerId == request.auth.uid`, `createdAt == request.time`, and `updatedAt == request.time`.
2. Every read/write requires an authenticated Google user with `request.auth.token.email_verified == true`.
3. Only the owner/bootstrapped admin or an existing member in `/trips/{tripId}/members/{request.auth.uid}` can read or update `/trips/{tripId}`.
4. Family members (`role: 'editor'`) cannot modify immutable fields (`ownerId`, `createdAt`) or administrative fields (`inviteCode`), and must stamp `updatedAt == request.time` and `updatedBy == request.auth.uid`.
5. A `TripMember` document at `/trips/{tripId}/members/{memberId}` cannot exist without an existing parent `/trips/{tripId}` document, must match `memberId == request.auth.uid`, and for non-admin joins must match the parent trip's `inviteCode` with `role == 'editor'`.
6. No PII (`email`, `phone`, `address`) is stored in `/trips/{tripId}` or `/trips/{tripId}/members/{memberId}`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: `request.auth == null` reading `/trips/hawaii-mom-2027`.
2. **Unverified email spoofing**: `request.auth.token.email == 'hyoleen123@gmail.com'` with `email_verified == false`.
3. **ID poisoning**: `tripId` containing `../` or > 128 chars.
4. **Shadow field injection**: Creating/updating `/trips/hawaii-mom-2027` with extra field `isAdmin: true`.
5. **Owner spoofing on create**: Creating `/trips/hawaii-mom-2027` with `ownerId != request.auth.uid`.
6. **Immutable field mutation**: Updating `/trips/hawaii-mom-2027` changing `ownerId` or `createdAt`.
7. **Timestamp forgery**: Writing `updatedAt` with client timestamp `!= request.time`.
8. **Privilege escalation by editor**: Non-owner editor attempting to modify `inviteCode` on `/trips/hawaii-mom-2027`.
9. **Wrong invite code join**: Creating `/trips/hawaii-mom-2027/members/{uid}` with `inviteCode: 'wrong'`.
10. **Self-assigned owner role**: Non-admin creating `/trips/hawaii-mom-2027/members/{uid}` with `role: 'owner'`.
11. **Orphaned member creation**: Creating `/trips/nonexistent-trip/members/{uid}` when parent trip does not exist.
12. **Blanket collection list**: Listing `/trips` collection without authorization.
