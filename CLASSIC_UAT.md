# VetFlow Classic UAT 0.9.0

**Release:** UAT only, 25 December 2026. [Live preview](https://rnbkrss.github.io/vet_flow_trial/#/classic/00). 
No production deployment, real patient/owner data, external API, or clinic billing/stock changes. All examples and amounts are synthetic. No year-end VAT/accounting work is in scope.

## Scope
- Classic is the default presentation, with distinct VetFlow branding and UI, familiar task groups and action terminology.
- 6 groups, 64 tracked screen IDs including Dashboard; 8 explicit gaps. 7 dashboard shortcuts.
- Custom Queue/Register, Pet Search/Smart Search and identity selection by HN, treatment history, distinct Counter and Doctor OPD/IPD queues and report entry list.
- Existing screens and workflow engine reused wherever possible; reused screens are not a claim of completed workflow parity. Selecting a pet never creates a visit. The explicit register action reuses the prior VetFlow registration form until the reference Apply/Save semantics are validated.
- Browser-only trial storage: separate database `vetflow-classic-uat-v1`. Role selector is menu preview, not authentication/authorization. Real-data backup import disabled.

## Reproducible checks
From the UAT repository root, use Node 18+ (no dependencies):
```sh
node tests/classic-smoke.cjs
# Optional strict comparison against the preceding UAT version:
git show bc36b0c2e2e78dcf93250edaa6e69cd117eb4fbc:index.html > /tmp/vetflow-uat-baseline.html
node tests/classic-smoke.cjs index.html /tmp/vetflow-uat-baseline.html
```
Passed locally: route mapping completeness, view/preset mapping validity, explicit gaps, 15 existing core functions unchanged from baseline (including registration, persistence, billing, payment, dispensing, return, admission, sales, reports), duplicate-name synthetic search, simple VAT arithmetic regression, FEFO deduction and role navigation preview. The Node check is not an exhaustive transactional or browser test; run only against this trusted repository's reviewed files.

## Manual browser UAT
1. Open Dashboard, use Counter → Queue/Register → Pet Search. Search "เต่า"; DEMO-T001 and DEMO-T002 must be separate. Select one by HN, verify correct owner and unchanged visit count. Click ลงคิวตรวจ, verify the existing HN with new visit/bill. Return to patient history and verify identities; test an Undo and return navigation.
2. Open Counter Ill Pets - OPD/IPD, Doctor Treatment OPD/IPD; verify queue status and return context on opening a case.
3. Check Sale and Services, Pharmacy Room, Inventory, Receipt/Tax Invoice, appointment/calendar, all with synthetic data. Compare labels, actions and order with the expected task workflow.
4. Show an unavailable item; no invented report totals or data changes.

Browser confirmed the initial deployment on 25 December: Dashboard, duplicate-name search, select DEMO-T001, create synthetic SIM-0005/BILL-0005 and Undo; restored 4 initial example visits. Follow-up commit fixes missing-case navigation after Undo, stale history fallback and case-tab browser title; locally syntax and Node tests passed. Follow-up browser regression passed on the live site: register DEMO-T001, create the synthetic visit and bill, Undo successfully returns to Queue/Register with the selected HN retained; Dashboard shows the original 4 visits. The stale history and case-title changes were syntax-checked; this manual regression focused on registration and Undo.

## Explicit incomplete screens
16 Treatment OD; 27 Drug Use; 28 Drug Use Unit; 43 Form Manage; 52 Total Sales By Vet; 54 Share of fee by item; 55 Report Sumary; 56 Chart and Stat.

## Next patches / release gates
- Owner approval of Classic workflow and terminology before integration into the separate VetFlow repository.
- Complete counter/clinical/OPD–IPD transition and medication workflows. Validate owner/pet/HN deduplication, queue idempotency, admission/discharge and bill association.
- Complete POS/stock/finance logic: FEFO, lot expiry and stock balance, unit conversion, partial dispensing and returns, payment/deposit/refund/void, invoice totals/rounding, separate OPD/IPD bills, reconciliation and audit consistency, retries/concurrent operations. Preserve ordinary billing capability, not year-end VAT processing.
- Complete remaining reports/admin flows and test real backend role checks, transactions, privacy, migration, backup/restore, concurrency and acceptance criteria in a dedicated non-production environment.
- No production go-live until integration, data migration dry-run, tested rollback, role-specific UAT, and sign-off.

## Provenance
Pre-change UAT commit `bc36b0c2e2e78dcf93250edaa6e69cd117eb4fbc`; Classic initial commit `d27cfc8904054dfaad39b31909b8f91604fb1cfe`; UI bugfix `3064a9d89897f77659fefccb28e06351f8ed9656`. Main VetFlow code is not modified.
