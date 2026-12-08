# MediSlot – Multi-Speciality Clinic Appointment Booking System (Backend)

Backend REST API for **MediSlot**, built for the **ITUE301 Advanced Web Development Frameworks** practical examination (Set B, CHARUSAT) covering Tasks 3, 4, and 5.

## Technology Stack

- **Runtime:** Node.js (CommonJS)
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose ODM
- **Authentication & Security:** `jsonwebtoken` (JWT), `bcrypt`, `cors`, `dotenv`
- **Caching:** `node-cache` (in-memory, 60s TTL)
- **Asynchronous Events:** Node.js `EventEmitter`

## Folder Structure

```text
backend/
├── config/
│   ├── db.js                  # MongoDB connection setup
│   └── env.js                 # Startup environment variable validation
├── controllers/
│   ├── authController.js      # Register & login handlers
│   ├── doctorController.js    # Doctor list (cached) & availability toggle
│   └── appointmentController.js # Booking, patient list, cancel, status progression
├── events/
│   └── appointmentEvents.js   # Shared EventEmitter singleton
├── listeners/
│   └── reminderListener.js    # Asynchronous 2s SMS reminder listener
├── middleware/
│   ├── requestLogger.js       # Logs [METHOD] [PATH] [STATUS] [TIME ms]
│   ├── authGuard.js           # Verifies Bearer JWT and sets req.user
│   ├── authorize.js           # Role-based access guard
│   ├── validateAppointment.js # Pre-DB validation for booking requests
│   ├── notFound.js            # 404 handler for unknown routes
│   └── errorHandler.js        # Centralized JSON error handler
├── models/
│   ├── User.js                # Patient, doctor, admin accounts
│   ├── Doctor.js              # Doctor profiles & linked userId
│   └── Appointment.js         # Appointments & compound indexes
├── routes/
│   ├── authRoutes.js
│   ├── doctorRoutes.js
│   └── appointmentRoutes.js
├── seed/
│   ├── seedDoctors.js         # Idempotent doctor seeder
│   └── createDoctorAccount.js # CLI helper to create/link a doctor login
├── services/
│   └── appointmentService.js  # Business rules for booking, cancellation, status
├── utils/
│   ├── cache.js               # node-cache instance & key constants
│   ├── calculateFee.js        # Server-side consultation fee calculator
│   ├── generateAppointmentNo.js # MS + timestamp + random digits generator
│   └── helpers.js             # UTC date normalization, ObjectId check, AppError
├── .env                       # Local environment config (gitignored)
├── .env.example               # Template environment variables
├── .gitignore
├── package.json
└── server.js                  # Application entry point
```

## Installation Instructions

```bash
cd backend
npm install
```

## Environment Configuration

Copy `.env.example` to `.env` and fill in your local configuration:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=your_secure_random_secret_here
JWT_EXPIRES_IN=1h
CLIENT_URL=http://localhost:5173
```

- All sensitive values (`MONGO_URI`, `JWT_SECRET`) are loaded via `dotenv` and validated at startup by `config/env.js`.
- If any required variable is missing or empty, the server fails fast with a clear startup error before listening.
- `.env` and `node_modules/` are excluded in `.gitignore`.

## MongoDB Setup

1. Ensure MongoDB Community Server is installed and running locally on port `27017`.
2. Set `MONGO_URI` in `backend/.env` (for example, `mongodb://127.0.0.1:27017/medislot`).
3. On startup, `server.js` waits for `connectDB()` to succeed and calls `syncIndexes()` on all models so the `Appointment` compound indexes (`{ doctorId: 1, date: 1, timeSlot: 1 }` and `{ patientId: 1, date: -1 }`) are created in MongoDB before accepting requests.

## Seeding Instructions

### 1. Seed Doctors

Run the idempotent seed script (safe to run multiple times without creating duplicates):

```bash
node seed/seedDoctors.js
```

Or using npm:

```bash
npm run seed
```

This seeds three doctors:
- **Dr. Aarav Patel** — General Physician (Fee: 500, `isAvailable: true`)
- **Dr. Meera Shah** — Dermatologist (Fee: 800, `isAvailable: true`)
- **Dr. Vikram Mehta** — Cardiologist (Fee: 1200, `isAvailable: false`)

### 2. Creating and Linking a Doctor Login Account

`POST /api/v1/auth/register` strictly forces `role: "patient"` and never allows doctor registration. To authenticate as a doctor for doctor-only endpoints (`PATCH /api/v1/doctors/:id` and `PATCH /api/v1/appointments/:id/status`), a `User` document with `role: "doctor"` must be linked to the corresponding `Doctor` document via `Doctor.userId`.

**Option A — Using the provided CLI script (recommended, no hardcoded credentials):**

1. Copy a doctor's `_id` from `GET /api/v1/doctors` (or the seed output).
2. Run:

```bash
node seed/createDoctorAccount.js --doctorId <DOCTOR_OBJECT_ID> --email <DOCTOR_EMAIL> --password <DOCTOR_PASSWORD> --phone <10_DIGIT_PHONE>
```

**Option B — Manual setup in `mongosh`:**

1. Generate a bcrypt hash for your chosen password using Node:
   ```bash
   node -e "console.log(require('bcrypt').hashSync('YOUR_PASSWORD', 10))"
   ```
2. Insert the user with `role: "doctor"` in `users`, then set `userId: ObjectId("<USER_ID>")` on the matching document in `doctors`.

## Starting the Server

```bash
npm start
```

Or directly:

```bash
node server.js
```

The server will validate environment variables, connect to MongoDB, sync indexes, register the `appointment-booked` listener once, and start listening on `PORT`.

## Authentication Instructions

1. Register a patient via `POST /api/v1/auth/register` or log in via `POST /api/v1/auth/login`.
2. Copy the `token` from the login JSON response (expires in `1h`).
3. For protected endpoints, attach the HTTP header:
   ```text
   Authorization: Bearer <YOUR_JWT_TOKEN>
   ```

## API Endpoint Documentation

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new patient account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/v1/doctors` | Public | List all doctors (cached 60s, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle own availability & invalidate cache |
| `POST` | `/api/v1/appointments` | Patient | Book an appointment & emit reminder event |
| `GET` | `/api/v1/appointments/my` | Patient | Get logged-in patient's appointments |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel own `booked` appointment |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Progress appointment status sequentially |

### Supplemental Endpoint (Added for Doctor Panel Integration)

Separate from the eight mandatory examination endpoints above, one supplemental authenticated endpoint is provided so the Doctor Panel UI can load real assigned appointments from MongoDB without mock data:

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/appointments/doctor` | Doctor | Retrieve appointments assigned to the authenticated doctor (`Doctor.userId === req.user.id`), populated with patient `name` and `phone`. |

### Sample Request & Response Bodies

#### 1. `POST /api/v1/auth/register`
**Request:**
```json
{
  "name": "Riya Desai",
  "email": "riya@example.com",
  "password": "password123",
  "phone": "9876543210"
}
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Patient registered successfully",
  "data": {
    "user": {
      "_id": "6755...",
      "name": "Riya Desai",
      "email": "riya@example.com",
      "phone": "9876543210",
      "role": "patient"
    }
  }
}
```

#### 2. `POST /api/v1/auth/login`
**Request:**
```json
{
  "email": "riya@example.com",
  "password": "password123"
}
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "data": {
    "user": {
      "_id": "6755...",
      "name": "Riya Desai",
      "email": "riya@example.com",
      "phone": "9876543210",
      "role": "patient"
    }
  }
}
```

#### 3. `GET /api/v1/doctors`
**Headers:** `X-Cache: MISS` (first call) or `X-Cache: HIT` (cached calls within 60s)
**Response (`200 OK`):**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "_id": "6755...",
      "name": "Dr. Aarav Patel",
      "specialization": "General Physician",
      "consultationFee": 500,
      "isAvailable": true
    }
  ]
}
```

#### 4. `PATCH /api/v1/doctors/:id`
**Headers:** `Authorization: Bearer <DOCTOR_JWT>`
**Request:** `{}` (toggles `isAvailable`) or `{ "isAvailable": false }`
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Doctor availability updated successfully",
  "data": {
    "_id": "6755...",
    "name": "Dr. Aarav Patel",
    "specialization": "General Physician",
    "consultationFee": 500,
    "isAvailable": false
  }
}
```

#### 5. `POST /api/v1/appointments`
**Headers:** `Authorization: Bearer <PATIENT_JWT>`
**Request:**
```json
{
  "doctorId": "DOCTOR_OBJECT_ID",
  "date": "2026-12-10",
  "timeSlot": "09:00",
  "visitType": "video"
}
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Appointment booked successfully",
  "data": {
    "_id": "6755...",
    "appointmentNo": "MS17651808001234567",
    "patientId": "6755...",
    "doctorId": "DOCTOR_OBJECT_ID",
    "date": "2026-12-10T00:00:00.000Z",
    "timeSlot": "09:00",
    "visitType": "video",
    "fee": 400,
    "status": "booked",
    "createdAt": "2026-12-08T08:00:00.000Z",
    "updatedAt": "2026-12-08T08:00:00.000Z"
  }
}
```

#### 6. `GET /api/v1/appointments/my`
**Headers:** `Authorization: Bearer <PATIENT_JWT>`
**Response (`200 OK`):**
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "_id": "6755...",
      "appointmentNo": "MS17651808001234567",
      "patientId": "6755...",
      "doctorId": {
        "_id": "DOCTOR_OBJECT_ID",
        "name": "Dr. Aarav Patel",
        "specialization": "General Physician"
      },
      "date": "2026-12-10T00:00:00.000Z",
      "timeSlot": "09:00",
      "visitType": "video",
      "fee": 400,
      "status": "booked"
    }
  ]
}
```

#### 7. `PATCH /api/v1/appointments/:id/cancel`
**Headers:** `Authorization: Bearer <OWNER_PATIENT_JWT>`
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Appointment cancelled successfully",
  "data": {
    "_id": "6755...",
    "status": "cancelled"
  }
}
```

#### 8. `PATCH /api/v1/appointments/:id/status`
**Headers:** `Authorization: Bearer <DOCTOR_JWT>`
**Request:**
```json
{
  "status": "checked-in"
}
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Appointment status updated successfully",
  "data": {
    "_id": "6755...",
    "status": "checked-in"
  }
}
```

## Richardson Maturity Model

**Level 2 (Resources + HTTP Verbs + Status Codes)**
MediSlot organizes endpoints around resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) paired with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not include HATEOAS hypermedia links describing state transitions.

## Testing Instructions (Postman / Thunder Client)

Execute the following 28-case test sequence against `http://localhost:5000`:

1. **Patient registration:** `POST /api/v1/auth/register` with valid payload -> `201`, `role: "patient"`, no password hash returned.
2. **Duplicate registration:** Repeat `POST /api/v1/auth/register` with the same email -> `409`.
3. **Patient login:** `POST /api/v1/auth/login` with registered credentials -> `200`, JWT `token` returned.
4. **Invalid login:** `POST /api/v1/auth/login` with wrong password -> `401`.
5. **Doctor login:** Create/link a doctor account using `seed/createDoctorAccount.js`, then `POST /api/v1/auth/login` -> `200`, `role: "doctor"`, JWT `token`.
6. **GET doctors (Cache MISS):** `GET /api/v1/doctors` -> `200`, response header `X-Cache: MISS`.
7. **GET doctors (Cache HIT):** Immediately repeat `GET /api/v1/doctors` -> `200`, response header `X-Cache: HIT`.
8. **Unauthenticated protected endpoint:** `GET /api/v1/appointments/my` without `Authorization` header -> `401`.
9. **Patient accessing doctor-only endpoint:** `PATCH /api/v1/doctors/<ID>` with Patient JWT -> `403`.
10. **Successful appointment booking:** `POST /api/v1/appointments` with Patient JWT and available doctor -> `201`; verify console logs `[POST] [/api/v1/appointments] [201] [...]` before `[REMINDER] done ...`.
11. **Double booking:** Repeat `POST /api/v1/appointments` for same doctor, date, and timeSlot -> `409`.
12. **Booking with unavailable doctor:** `POST /api/v1/appointments` for Dr. Vikram Mehta (`isAvailable: false`) -> `400`.
13. **Invalid date:** `POST /api/v1/appointments` with a past date (e.g., `"2020-01-01"`) or `"2026-02-30"` -> `400`.
14. **Invalid time slot:** `POST /api/v1/appointments` with `timeSlot: "14:00"` -> `400`.
15. **Invalid visit type:** `POST /api/v1/appointments` with `visitType: "phone"` -> `400`.
16. **Video fee calculation:** Book `"video"` with Dr. Aarav Patel (`consultationFee: 500`) -> `201`, `fee: 400`.
17. **In-person fee calculation:** Book `"in-person"` with Dr. Aarav Patel (`consultationFee: 500`) -> `201`, `fee: 500` (even if client sends a tampered `fee` field).
18. **Patient retrieving own appointments:** `GET /api/v1/appointments/my` with Patient JWT -> `200`, sorted newest date first, `doctorId` populated with `name` and `specialization`.
19. **Patient cancelling an appointment:** `PATCH /api/v1/appointments/<ID>/cancel` with owner Patient JWT -> `200`, `status: "cancelled"`.
20. **Another patient attempting cancel:** Register/login a second patient and call `PATCH /api/v1/appointments/<ID>/cancel` on Patient 1's appointment -> `403`.
21. **Booking a previously cancelled slot:** `POST /api/v1/appointments` on the same doctor, date, and timeSlot cancelled in step 19 -> `201`.
22. **Doctor progressing appointment status:** `PATCH /api/v1/appointments/<ID>/status` with Doctor JWT sequentially: `checked-in` -> `in-consultation` -> `completed` -> `200` each step.
23. **Doctor attempting to skip a status:** Attempt `booked` -> `in-consultation` (or backward / post-`completed`) -> `400`.
24. **Doctor updating availability:** `PATCH /api/v1/doctors/<ID>` with matching Doctor JWT -> `200`, `isAvailable` toggled.
25. **Cache invalidation after doctor availability change:** Call `GET /api/v1/doctors` after step 24 -> `X-Cache: MISS` and reflects updated `isAvailable`.
26. **Unknown route:** `GET /api/v1/unknown` -> `404` JSON `{ "success": false, ... }`.
27. **Database validation error handling:** `POST /api/v1/auth/register` with invalid phone `"123"` -> `400` with validation messages.
28. **Malformed/invalid ObjectId handling:** `PATCH /api/v1/doctors/invalid-id` -> `400`.

## Cache Performance Evidence

### How to Measure Response Time in Postman
1. Restart the server (or wait 60 seconds after the previous `GET /api/v1/doctors` call) to ensure the cache is empty.
2. Send `GET http://localhost:5000/api/v1/doctors`, confirm header `X-Cache: MISS`, and record the response time shown in the Postman status bar (top-right of the response pane).
3. Immediately send `GET http://localhost:5000/api/v1/doctors` again, confirm header `X-Cache: HIT`, and record the response time.
4. Repeat across 3 cold/warm cycles (you can trigger a cold miss by toggling a doctor's availability or waiting 60s for TTL expiry) and compute the averages.

| Request | Response Time |
| :--- | :--- |
| MISS 1 | To be measured |
| MISS 2 | To be measured |
| MISS 3 | To be measured |
| Average MISS | To be calculated |
| HIT 1 | To be measured |
| HIT 2 | To be measured |
| HIT 3 | To be measured |
| Average HIT | To be calculated |

## Scaling Analysis (3 Instances Behind a Load Balancer)

If three MediSlot backend instances run behind a load balancer, in-memory `node-cache` becomes inconsistent because each instance maintains its own isolated cache—updating a doctor's availability on Instance A will only invalidate `doctors:all` on A, leaving stale data on B and C. Similarly, in-process `EventEmitter` events stay confined to the originating instance's Node process, and concurrent booking checks across instances can cause slot-clash race conditions when two requests pass `findOne` simultaneously before either inserts. To support stateless horizontal scaling, replace `node-cache` with a shared **Redis** cache, replace local `EventEmitter` reminders with a distributed **message broker/queue** (such as RabbitMQ, BullMQ on Redis, or Kafka), and enforce **atomic database booking** using a MongoDB multi-document transaction or a partial unique compound index on `{ doctorId: 1, date: 1, timeSlot: 1 }` for non-cancelled statuses.

## Important Implementation Decisions

- **Doctor-User Ownership Mapping:** Added an optional sparse unique `userId` reference on `Doctor` linking a `User` (`role: 'doctor'`) to its `Doctor` profile. This prevents one doctor from toggling another doctor's availability (`PATCH /api/v1/doctors/:id`) or updating another doctor's appointments (`PATCH /api/v1/appointments/:id/status`).
- **UTC Midnight Date Normalization:** All appointment dates are normalized to `00:00:00.000Z` via `normalizeDateToUTC` before validation, clash comparison, and persistence, ensuring consistent slot-clash checks regardless of server or client timezone.
- **Server-Side Fee & Role Enforcement:** Patient registration always forces `role: 'patient'` ignoring any client-supplied role, and booking always computes `fee` on the server from `Doctor.consultationFee` and `visitType` (`Math.round(fee * 0.8)` for `video`).
- **Non-Blocking Reminder Execution:** `appointmentEvents.emit('appointment-booked', ...)` triggers an async listener with a 2-second `setTimeout`, wrapped in `try/catch`, so `POST /api/v1/appointments` responds `201 Created` immediately without awaiting reminder completion.
