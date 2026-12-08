# SwiftParcel Courier Booking and Tracking System
## ITUE301 Practical Examination - Set A

**Student roll number:** 24CS105  
**Batch:** B2  
**Project:** SwiftParcel  
**Evidence status:** The application, MongoDB connection, sample API flows, and measurements have been run. Browser and Postman screenshots listed below still need to be captured.

## Project summary

SwiftParcel is a React and Express application for booking and tracking courier parcels. MongoDB stores customers, hubs, and parcel records. Customer credentials are protected with bcrypt and JWT authentication. Agents can update hub availability and advance parcel delivery status. Hub reads are cached for 60 seconds and a simulated notification is processed asynchronously after a booking.

## Demonstration evidence to capture

The following evidence is required by the examination. These are intentionally marked pending; they cannot be truthfully captured until the app is run with a configured database and browser session.

1. **My Parcels page:** Add screenshot showing parcel cards, status badges, and filter dropdown.
2. **Successful booking:** Add Postman screenshot of `POST /api/v1/parcels` returning HTTP 201.
3. **Validation or duplicate error:** Add Postman screenshot of a 400 or 409 structured JSON response.
4. **Lazy loading:** Add Vite build screenshot showing a separate AgentPanel chunk and DevTools Network screenshot with Slow 3G showing it downloads after opening `/agent`.
5. **Cache:** Add Postman screenshots showing `X-Cache: MISS` and `X-Cache: HIT`.
6. **Background event:** Add console screenshot showing the POST request logger line before `[NOTIFY] done`.
7. **MongoDB:** Add Compass screenshot showing a saved Parcel document.

## Measurements from this run

| Build | Initial main JS bundle (bytes) | Evidence |
|---|---:|---|
| Before lazy loading | 214295 | Build screenshot pending |
| After lazy loading | 215322 | Build screenshot pending; AgentPanel chunk is 204 bytes |

| Hubs request | Cache header | Response time (ms) |
|---|---|---:|
| MISS 1 | MISS | 232.40 |
| MISS 2 | MISS | 59.65 |
| MISS 3 | MISS | 179.18 |
| HIT 1 | HIT | 4.47 |
| HIT 2 | HIT | 3.16 |
| HIT 3 | HIT | 3.67 |
| Average MISS | | 157.08 |
| Average HIT | | 3.77 |

These timings were collected through a local HTTP client against MongoDB Atlas. In this run, cache hits averaged 3.77 ms compared with 157.08 ms for misses, about 42 times faster. Capture the requested Postman screenshots separately if faculty requires Postman evidence. For three separate MISS measurements, restart the backend or let the 60-second cache expire before each measurement.

The AgentPanel in this practical is only a small heading and placeholder. In this local build, the lazy-loading wrapper adds about 1 KB to the initial JavaScript while placing the 204-byte panel in its own chunk; that chunk is requested only after the agent route is opened.

## Richardson Maturity Model

The API reaches Level 2 because it uses resource-based URLs, HTTP methods, and meaningful status codes. It does not include hypermedia links that tell clients what action to take next, so it does not reach Level 3.

## Scaling analysis

With three backend instances, each process has a different in-memory cache, so a hub update on one server can leave stale hub data on the others. Replace node-cache with shared Redis and coordinated invalidation. An in-process EventEmitter is also local and not durable, so replace it with a shared durable queue such as RabbitMQ or Kafka. Stateless API servers can then share state through those external services.

## API and business rules

- Register customer and login: `/api/v1/auth/register`, `/api/v1/auth/login`.
- Read hubs and toggle hub operation: `/api/v1/hubs`, `/api/v1/hubs/:id`.
- Book/list/cancel parcels: `/api/v1/parcels`, `/api/v1/parcels/my`, `/api/v1/parcels/:id/cancel`.
- Agent parcel status: `/api/v1/parcels/:id/status`.
- Price: `round((50 + 20 * weightKg) * 1.5)` for express, otherwise `round(50 + 20 * weightKg)`.
- Allowed delivery progression: booked, in-transit, out-for-delivery, delivered. Only the next status is accepted.

## Runtime checks completed

- Customer registration/login returned HTTP 201/200. A 2 kg express booking returned 201, tracking ID `SP1796721063415104`, and ₹135; it was saved in Atlas and returned by the owner's parcel list.
- Offline hub booking returned 400; a customer's agent-only request returned 403. Agent next-step status returned 200, skipped status returned 400, booked cancellation returned 200, and an unknown route returned 404.
- Hub toggle returned 200, cleared the cache (MISS then HIT), and the hub's original state was restored. Request logging showed POST 201 in 134 ms before `[NOTIFY] done`.
- A demo agent was created directly in MongoDB. Its random credentials remain only in ignored `backend/.env`.
