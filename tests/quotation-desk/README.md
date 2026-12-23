# Quotation desk check scripts

These are the scripts used to check the quotation desk on 2026-12-23. Before then they were one-off scratch files (risk R-11).
Run them **only against a throwaway local database and local servers**, never against UAT or production. They create users, change a
password and switch users off.

| Script | What it checks | Last result |
|---|---|---|
| `smoke.mjs <folder with sample quote PDFs>` | CRM quotation API end to end: request, back office, insurers, quote upload, comparison, customer follow-up, convert, lost, duplicates, add-ons, analytics | 54/54 (2026-12-23, merged code) |
| `portal-e2e.mjs` | Client portal "My Quotes" pick → CRM import (event, INTERESTED, recommended, "collect payment" task) | 17/18. The one miss is the script's own total-commission figure; the per-insurer commission (2,150) was right |
| `fallback.mjs` | With no desk people and no active Back Office user, a new request goes to a manager and a "Prepare quotation" task is made | Passed |

## How to run

The full recipe (throwaway Postgres, roles, seed, start the servers) is in
[QUOTATION_DESK_BUILD_RECORD](../../04-tracking/QUOTATION_DESK_BUILD_RECORD.md#how-to-test-it-locally).

```sh
export SEED_PASSWORD=...   # the seed users' password from Qura-crm-server's seed script
node smoke.mjs /path/to/sample-quote-pdfs
node portal-e2e.mjs        # also needs the portal server on 127.0.0.1:8797
node fallback.mjs          # first switch off every BACK_OFFICE user in the throwaway DB
```

`smoke.mjs` reads six sample files by name (insurer quote PDFs, a previous policy PDF and two WhatsApp screenshots) from the
reference folder the owner gave (`Todo`). They are not kept in this repo because they may hold customer details.

The scripts expect the CRM server on `127.0.0.1:4555`. The Back Office test user must change its password on first sign-in (a rule
on `main`), and the scripts do that themselves.
