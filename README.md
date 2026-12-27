# Digital House Tax Collection and Management System

A MERN-style full-stack college project for property tax registration, assessment, verified sandbox payments, PDF receipts and administration.

## Demo login
- Admin: `admin@housetax.gov` / `Admin@123`
- Citizen: `citizen@example.com` / `User@123`

## Run locally
1. Install dependencies:
   - `cd server && npm install`
   - `cd ../client && npm install`
2. Copy `server/.env.example` to `server/.env` and configure MongoDB.
3. Optional MongoDB seed: `cd server && npm run seed`
4. Start the server from the project root (it builds and serves the frontend):
   - `npm install`
   - `npm run dev`
5. Open `http://localhost:5000`.

The Express server serves both the web app and API from port `5000`. Admin approval of a property creates a demo assessment (INR 5,000), which citizens can pay through the sandbox flow.
The API also has a demo in-memory fallback when MongoDB is unavailable, so the interface remains usable immediately.
