# Northstar IT Service Workspace

A fictional, local-only IT service management reference inspired by enterprise service portals. The interface includes an incident queue, approvals, service catalog, change calendar, and configuration-item register. All records are demo data stored in local MongoDB; this is not connected to ServiceNow or any other IT system.

## Run locally

Requirements: Node.js 22+, npm, and MongoDB running on loopback.

```sh
cp .env.example .env.local
npm install
npm run seed
npm run dev
```

Open [http://127.0.0.1:4014](http://127.0.0.1:4014). The default database is `servicenow_ref` at `mongodb://127.0.0.1:27017/servicenow_ref`. Set `MONGODB_URI` in `.env.local` to use another local MongoDB URI.

The development and production scripts bind to `127.0.0.1` only. Production can be run with:

```sh
npm run build
npm run start
```

## Included workflows

- Dashboard with live incident, approval, and change counts plus a clearly labeled sample SLA indicator.
- Incidents: create, search/filter, inspect, assign, change priority/state, add work notes, and delete.
- Requests: browse and submit requests, update request details, approve/reject with notes, fulfill approved requests, and delete.
- Catalog: search/filter fictional hardware, access, account, software, and workplace services and submit a request.
- Changes: create, review, approve/reject, schedule, update state/window/risk/impact, search/filter, and delete change requests.
- CMDB: search/filter assets, inspect asset details, and update assignment, location, lifecycle status, and department.
- Zod request validation, Mongoose models, REST route handlers, and a cached MongoDB connection.

## Data safety and limitations

`npm run seed` is insert-only and idempotent. It uses `$setOnInsert` and never drops, truncates, or resets collections. Existing records and user changes are preserved when the seed is run again.

This is a local demo, not a production ITSM system. It intentionally has no authentication, external integrations, credentials, real notifications, authorization boundaries, or actual SLA calculation. User names, records, asset details, and service requests are fictional.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The Playwright smoke suite uses the system Chrome at `/usr/bin/google-chrome` by default; override it with `CHROME_BIN` if needed. Set `BASE_URL` to point the smoke suite at another loopback instance.

## Stack

Next.js 16.4.6 App Router · React 19.3 · TypeScript · Tailwind CSS 4.3 · Mongoose 9.13 · Zod 4.6
