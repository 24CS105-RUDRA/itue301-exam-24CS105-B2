# SwiftParcel Courier Booking and Tracking

Set A practical for CHARUSAT ITUE301. Customers sign in, book a parcel, and see or cancel their own bookings. Agents can advance parcel status and change hub availability. The API stores data in MongoDB, caches hub reads for 60 seconds, and sends a simulated notification in the background.

## Technologies

1. React and Vite build the customer-facing pages and development server.
2. React Router changes pages without refreshing the browser.
3. Express provides the REST API; JWT tokens protect private routes and bcrypt hashes passwords.
4. MongoDB with Mongoose stores and validates customers, hubs, and parcels.
5. node-cache keeps frequently requested hub data in memory. Node's EventEmitter starts notification work without delaying the booking response.

## Folder structure

```text
frontend/                 React application
  src/App.jsx             Routes; AgentPanel is loaded only on demand
  src/main.jsx            Starts React and shared auth state
  src/state/AuthContext.jsx Login session and logout
  src/components/         NavBar, ParcelCard, ProtectedRoute
  src/pages/               Login, booking, parcel list, agent panel
backend/                  Express API
  server.js                Connects MongoDB and starts middleware/API
  routes.js                Eight REST endpoints and hub cache
  models.js                Customer, Hub and Parcel schemas
  middleware/              Request log, JWT/role guard, parcel input check
  events/parcelEvents.js   Shared parcel event emitter
  listeners/                Simulated SMS notification listener
  seed.js                  Adds three sample hubs
.env.example               Safe environment variable example
```

## Install and configure

1. Install Node.js (version 20 or later) and MongoDB Community Server, or create a MongoDB Atlas database. Start the database if using a local installation.
2. From the project root, run `npm install` to install the root helper. Then run `npm run install:all` to install backend and frontend packages. If npm 11 reports blocked install scripts, approve the two required native build tools with `npm --prefix backend install-scripts approve bcrypt` and `npm --prefix frontend install-scripts approve esbuild`.
3. Copy `backend/.env.example` to `backend/.env`. Set `MONGO_URI`, a long private `JWT_SECRET`, and `PORT=5000`. Never commit `.env`.
4. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL=http://localhost:5000`.
5. From the root run `npm --prefix backend run seed` to add three hubs. One seeded hub is offline.
6. Start both development servers with `npm run dev` from the root. The frontend is at http://localhost:5173 and the API uses the port in `backend/.env` (5000 in the example). This workspace uses port 5001 because another local service already occupies 5000.

Alternatively start the backend with `cd backend && npm start` and the frontend in a second terminal with `cd frontend && npm run dev`. The backend entry point is `server.js`.

## First use

Create a customer with `POST http://localhost:5000/api/v1/auth/register`, JSON body `{"name":"Asha Patel","email":"asha@example.com","password":"parcel123","phone":"9876543210"}`. Then log in through the frontend. Agent accounts must be created or changed directly in MongoDB with `role: "agent"`; registration ignores a requested role. In MongoDB Compass, edit a customer's role to agent to demonstrate agent routes. Do not use this example password for a real account.

For this local run, a demo agent was created directly in MongoDB. Its randomly generated login is stored only in the ignored `backend/.env` file as `DEMO_AGENT_EMAIL` and `DEMO_AGENT_PASSWORD`. Do not add those values to this public repository.

## Application and code flow

1. `frontend/src/main.jsx` mounts React, routing, and `AuthProvider`.
2. Login sends email and password to the API. The server compares the password with its bcrypt hash and returns a one-hour JWT. AuthContext stores the session in browser local storage.
3. Protected pages check for a token. The booking page gets hubs and posts the selected hub, destination, weight, and service type.
4. The server validates input and hub availability, computes the price itself, saves the parcel, then emits `parcel-booked`. The response returns immediately; the listener simulates a two-second SMS afterward.
5. My Parcels fetches the signed-in customer's parcels using its token. ParcelCard displays each result. A local dropdown filters the fetched data; cancellation patches one parcel and updates that card in state.
6. Agent routes require the agent role. Parcel status can advance only one step at a time.

## Charge rule

`round((50 + 20 * weightKg) * (serviceType === "express" ? 1.5 : 1))`. A 2 kg express parcel costs ₹135. The browser estimate is for display; the backend calculates the saved charge independently.

## API endpoints

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Register a customer |
| POST | `/api/v1/auth/login` | Public | Verify credentials and issue JWT |
| GET | `/api/v1/hubs` | Public | List hubs (60-second cache; `X-Cache`) |
| PATCH | `/api/v1/hubs/:id` | Agent | Toggle operational state and clear cache |
| POST | `/api/v1/parcels` | Customer | Validate and book a parcel |
| GET | `/api/v1/parcels/my` | Customer | List own parcels newest first |
| PATCH | `/api/v1/parcels/:id/cancel` | Signed-in owner | Cancel a booked parcel |
| PATCH | `/api/v1/parcels/:id/status` | Agent | Advance one allowed status |

Every protected request uses `Authorization: Bearer <token>`. The global request logger runs before route handling. Unknown routes and errors return JSON without stack traces. Validation errors return 400, duplicates 409, missing/invalid credentials 401, and wrong role/owner 403.

## Database and hub setup

Collections are explicitly named `Customer`, `Hub`, and `Parcel`. Schemas use timestamps and required, unique, enum, range, and pattern checks. Parcel has an index on `{ customerId: 1, createdAt: -1 }`. `npm --prefix backend run seed` inserts Ahmedabad, Vadodara, and Surat hubs; Surat is deliberately offline. Parcel reads populate hub name and city.

## Richardson Maturity Model

This API reaches Level 2: it uses resource URLs and HTTP methods/status codes (GET, POST, PATCH, 201, 400, 401, 403, 404, 409). It does not implement hypermedia links that guide clients to next actions, so it does not reach Level 3.

## Required measurement tables

Capture actual results from your machine; do not copy invented measurements. Main JavaScript bundle size means the largest initial JS file in `frontend/dist/assets` (exclude the AgentPanel lazy chunk). For the “before” run, temporarily import AgentPanel eagerly and build, then restore the lazy import shown in `src/App.jsx` and build again. Save the build output screenshots.

| Build | Main JS bundle (bytes) | Screenshot captured |
|---|---:|---|
| Before lazy loading (AgentPanel imported directly) | 214295 | No |
| After lazy loading | 215322 | No |

The after build also produces a separate AgentPanel chunk of 204 bytes. Because this exam's AgentPanel is intentionally only a tiny heading and placeholder, the React lazy-loading wrapper makes the main file about 1 KB larger in this build; the agent chunk still downloads only when its route is opened. Bundle sizes can vary slightly with package versions.

After lazy loading, Vite should list a separate AgentPanel chunk. In browser DevTools Network, select Slow 3G, clear the log, load another route, then open `/agent` as an agent and capture the chunk download.

For cache timings, call `GET /api/v1/hubs` six times in Postman. Record response time and `X-Cache` for each request. First request after startup/invalidation should be MISS; subsequent requests within 60 seconds should be HIT. The table below records this local run through an HTTP client; capture Postman screenshots separately if your faculty requires Postman evidence.

| Request | X-Cache | Response time (ms) |
|---|---|---:|
| MISS 1 | MISS | 232.40 |
| MISS 2 | MISS | 59.65 |
| MISS 3 | MISS | 179.18 |
| HIT 1 | HIT | 4.47 |
| HIT 2 | HIT | 3.16 |
| HIT 3 | HIT | 3.67 |
| Average MISS | | 157.08 |
| Average HIT | | 3.77 |

In this run, cache hits averaged 3.77 ms compared with 157.08 ms for misses, about 42 times faster. Timing varies with network and server load.

## Three-instance scaling analysis

Each Node process has a separate node-cache, so a hub update handled by one instance leaves stale data in the other two; replace it with shared Redis and coordinated invalidation. Each instance also has its own EventEmitter, so events are local and disappear if that process stops; replace it with a durable shared queue such as RabbitMQ or Kafka and worker consumers. Stateless API instances should store shared state outside the process and use the same shared event channel.

## Performance and evidence checklist

The exam asks for a PDF named `24CS105_SetA_Report.pdf` containing screenshots of: My Parcels cards/filter; parcel booking 201 response; a 400 or 409 error; build output with lazy chunk; Slow 3G Network download; X-Cache MISS and HIT headers; request log before `[NOTIFY] done`; and the saved Parcel in MongoDB Compass. Capture these from your running environment and insert them in the report before submission. The current PDF is a preparation report, not proof that those runtime screenshots have been captured.

## Demonstration and viva revision

Demonstrate in this order: register and log in a customer; book a parcel and point out the tracking ID and charge; open My Parcels, filter status, cancel a booked parcel; show the Parcel record in Compass; call hubs twice and compare MISS/HIT; show an unavailable hub returning 400; show booking response and then notification logs; log in as an agent to advance status and toggle a hub; inspect the separate AgentPanel chunk.

## Local runtime verification

Against the connected MongoDB Atlas database, customer registration and login returned 201 and 200. Parcel booking returned 201 with the server-computed 2 kg express charge of ₹135; the parcel was then returned by `GET /parcels/my`. An offline-hub booking returned 400. Agent login returned 200, a customer attempt to change status returned 403, the agent advanced a parcel to `in-transit` with 200, and a skipped step returned 400. A booked parcel cancelled with 200. Agent hub toggles returned 200 and invalidated the cache (next read MISS, following read HIT); the original active state was restored. An unknown API path returned 404. The request logger recorded the parcel POST as 201 in 134 ms before the `[NOTIFY] done` line.

Explain that the context shares the login token, the protected route checks it, authGuard verifies it on the server, authorize checks role, Mongoose validates stored data, and the backend recalculates charge. bcrypt stores a password hash rather than the original password. JWT carries identity and role with one-hour expiry. node-cache speeds repeated hub reads. EventEmitter lets the API respond before simulated notification work completes.

### Likely viva questions

1. Why hash passwords? So the original password is not stored in the database.
2. What is a JWT? A signed token used to prove a user's identity on later requests.
3. What does authGuard do? It verifies the token and attaches its user identity to the request.
4. What does authorize do? It allows only the listed roles to continue.
5. Why calculate the charge on the server? A user could alter browser code or request data.
6. Why use Mongoose validation? It rejects incomplete or invalid records before saving.
7. Why populate the hub? It returns readable hub name and city with parcel data.
8. What does HTTP 201 mean? A new record was created successfully.
9. What are cache MISS and HIT? MISS reads MongoDB; HIT serves the cached value.
10. How is the cache cleared? A successful hub toggle deletes `hubs:all`.
11. Why is the notification asynchronous? Booking response should not wait for the simulated SMS.
12. How do parcel statuses advance? The new status must be exactly one step after the current status.
13. What is lazy loading? The AgentPanel code is downloaded only when its route is opened.
14. Why use a compound index? It supports looking up one customer's newest parcels efficiently.
15. What breaks when there are three servers? Their process-local caches and event listeners are not shared.

## Requirement checklist

| Requirement | Implementation | How to check |
|---|---|---|
| React pages, routing, context and protected routes | `frontend/src/App.jsx`, `src/pages`, `src/state` | Visit each route logged out and logged in |
| Lazy Agent Panel and ParcelCard behaviors | `src/App.jsx`, `src/components/ParcelCard.jsx` | Build, inspect chunk, use booked and express parcel |
| API loading, filter, cancellation, booking | `src/pages/BookParcelPage.jsx`, `MyParcelsPage.jsx` | Use customer account and inspect API response |
| Eight endpoints, auth, role middleware, logger | `backend/routes.js`, `middleware/` | Use Postman with valid/invalid roles and tokens |
| Three validated schemas, index, hub seed, charge/status rules | `backend/models.js`, `seed.js`, `routes.js` | Inspect MongoDB and try invalid requests |
| Cache, invalidation, event listener | `backend/routes.js`, `events/`, `listeners/` | Compare headers and timestamps in logs |
| README, evidence and PDF submission | This file and `24CS105_SetA_Report.pdf` | Complete evidence checklist above |

