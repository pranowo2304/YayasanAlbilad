# Security Specification — Yayasan Masjid Al Bilad

## 1. Data Invariants
1. **Default Deny**: Any unmatched path is strictly denied (`allow read, write: if false;`).
2. **Verified Admin Gate**: All financial ledgers (`transactions`, `budgetItems`, `ziswafRecords`), PII collections (`donors`, `officials`, `users`), and org configs (`settings`, `divisions`, `branches`, `admins`) require `request.auth != null && request.auth.token.email_verified == true` and verified admin status (`dkmalbiladtv@gmail.com` or UID in `/admins/{uid}`).
3. **PII Isolation**: `donors`, `officials`, and `users` are never readable by unauthenticated or non-admin users.
4. **Public Portal Minimal Surface**: Unauthenticated visitors may only read active `donationEvents` (`status == 'Aktif'`) and official `bankAccounts` (no personal PII). All writes require verified admin privileges.
5. **Path ID Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
6. **Strict Schema & Size Bounds**: Every `create` and `update` passes `isValid[Entity](incoming())`, enforcing required keys, allowlisted keys (`hasOnly`), field types, enum values, numeric bounds, and string `.size()` limits.
7. **Immutable Document ID**: `id` field (when present) must match the document ID path variable and cannot change on update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated PII Read**: Unauthenticated `get`/`list` on `/donors/DNR-01`, `/officials/OFF-01`, or `/users/USR-01`.
2. **Unverified Admin Email Spoof**: Authenticated user with `email: "dkmalbiladtv@gmail.com"` and `email_verified: false` attempting to read `/transactions`.
3. **Non-Admin Financial Write**: Authenticated verified non-admin attempting to create `/transactions/TRX-999`.
4. **Shadow Field Injection**: Admin attempting to write `/transactions/TRX-01` with extra ghost key `isApproved: true`.
5. **Path ID Poisoning**: Admin attempting to write `/transactions/../../evil` or a 200-char ID.
6. **Negative Amount Poisoning**: Admin attempting to create `/transactions/TRX-02` with `amount: -50000`.
7. **Oversized String DoW**: Admin attempting to write `/transactions/TRX-03` with a 5000-char `description`.
8. **Invalid Enum Injection**: Admin attempting to write `/transactions/TRX-04` with `unit: "unknown_unit"` or `type: "hack"`.
9. **Public Inactive Event Scraping**: Unauthenticated user attempting `get` on `/donationEvents/EVT-01` where `status == 'Selesai'`.
10. **Self-Privilege Escalation**: Non-admin attempting to create `/admins/{uid}` with `{ email: "attacker@x.com", role: "admin" }`.
11. **Value Poisoning on Update**: Admin attempting to update `/budgetItems/BG-01` setting `allocated: "not-a-number"`.
12. **Unmatched Collection Write**: Any user attempting to write `/shadowCollection/doc1`.
