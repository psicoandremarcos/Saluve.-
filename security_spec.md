# Saluve Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Manual Approval Gate**: Only verified users whose `/users/{uid}` document has `status == 'approved'` (or the bootstrapped admin email `andremarcos.am11@gmail.com` with `email_verified == true`) may read, list, create, update, or delete clinical collections.
2. **Strict Ownership Isolation (`ownerId`)**: Every patient and dependent clinical record (`anamneses`, `evaluations`, `interventions`, `aba_programs`, `pets`, `mission_logs`, `screenings`, `evolutions`, `appointments`, `financial_entries`, `library_items`) stores an immutable `ownerId` matching the creating professional's `request.auth.uid`.
3. **Cross-Patient Integrity**: Creating any record referencing a `patientId` requires `exists(/patients/{patientId})` and `get(/patients/{patientId}).data.ownerId == request.auth.uid` (or `isAdmin()`).
4. **Privilege Protection**: Non-admin users cannot set `role: 'admin'`, cannot change their own `status` to `'approved'`, and cannot suspend or demote the bootstrapped administrator.
5. **Immutable Audit Trail**: `/audit_logs` records administrative actions and can only be created/read by admins, never updated or deleted.
6. **Temporal Integrity**: `createdAt` and `updatedAt` are strictly validated against `request.time`; `createdAt` and `ownerId` are immutable on updates.

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return PERMISSION_DENIED)
1. **Self-Approval Attack**: Professional writes `/users/{uid}` with `status: "approved", role: "admin"` on signup.
2. **Role Escalation Update**: Approved professional updates `/users/{uid}` to `{ role: "admin" }`.
3. **Unapproved Patient Read**: Pending user queries `/patients` where `ownerId == uid`.
4. **Cross-Tenant Read**: Professional A attempts `get(/patients/{patientB})`.
5. **Cross-Tenant List**: Professional A lists `/patients` without filtering `ownerId == uidA`.
6. **Owner Spoofing Create**: Professional A creates `/patients/p1` with `ownerId: uidB`.
7. **Orphan/Foreign Child Create**: Professional A creates `/anamneses/a1` referencing `patientId: patientOwnedByB`.
8. **Owner Mutation Update**: Professional A updates `/patients/{patientA}` changing `ownerId` to `uidB`.
9. **Shadow Field Injection**: Professional A updates `/patients/{patientA}` injecting `{ isVerified: true }`.
10. **ID Poisoning**: Professional A writes `/patients/` with a 500-char ID or invalid characters (`../bad`).
11. **Timestamp Forgery**: Professional A creates `/evolutions/e1` with a client-supplied past timestamp instead of `request.time`.
12. **Audit Log Tampering**: Professional or Admin attempts to update or delete `/audit_logs/{logId}`.
