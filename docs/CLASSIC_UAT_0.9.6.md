# VetFlow Classic UAT 0.9.6 — 25 Dec 2026
Target: Rnbkrss/vet_flow_trial only; no writes to VetManage or core VetFlow production repository. All browser records are synthetic; offline IndexedDB UAT only.

## Changes
- Appointment Calendar → Pet Search → explicit selection (HN or row or Choose) → appointment form → persisted appointment. Calendar cell shortcut and registered-pet shortcut. 0.9.6 focuses the chosen appointment date after save. Appointment arrival → inline register → OPD.
- Inline owner/pet registration with Pet Search, Appoint Search, Customer Search, tabs and separate explicit register / enqueue actions. Hardware card reader and camera QR are not connected. Original Apply/Save side effects not verified on VetManage; no assumptions about original writes.
- Wider clinical editor and local in-memory draft; latest history by event timestamp.
- HN and item code allocated in same local write transaction. HN format HN-UAT-000001, SKU ITM-000001; production format and server-side concurrency not specified.
- Owner and pet merges require manual review, reason, manager demo role, explicit MERGE, matching species and identity checks, active obligation blockers; archive original IDs, keep historical bills/visits unchanged. Undo is limited to existing UAT last-write window; not production reversal.
- Walk-in retail buyer optional (anonymous, owner, or pet), existing payment and lot-depletion logic retained.

## Evidence
Deployed 0.9.5 browser test (fresh synthetic browser database): DEMO-T001 → APT-0001, reason "UAT synthetic appointment test", visible in calendar and list, persisted after reload; arrival transferred correct HN/owner/vet to register and OPD queue SIM-0005; queue operation undone; new inline registration created HN-UAT-000001, then undone. Appointment remains synthetic in test browser as evidence. 0.9.6 fixes stale form draft after queue transition and focuses saved date. Local Node syntax and regression tests pass on 0.9.6. At time of verification GitHub Pages still served 0.9.5; 0.9.6 committed, deployment pending.

Run: node tests/classic-recheck.cjs index.html
Optional baseline: node tests/classic-recheck.cjs index.html <pre-patch-index.html>
Coverage: 64 route mappings/8 explicit gaps, 13 unchanged core functions vs 3064a9d, sample FEFO, tax arithmetic, automatic codes, registration idempotence, active OPD duplicate guard, owner/pet merge and species guard, latest exam, booking overlap and reschedule stamp.
Not full end-to-end QA: clinical editor long text, item creation, merge UI permissions/backup/restore, retail all 3 buyer modes and inventory/payment/refund totals, full OPD/IPD/bill transitions, parallel workstations, access control, reporting, deployment/caching and full 64-screen behavioral audit. Keep these as release gates. No VAT rollout requested.
