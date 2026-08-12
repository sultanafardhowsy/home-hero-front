# Home Hero

Welcome to the **Home Hero** project repository! This repository contains the full source code for the Home Hero platform, a modern and responsive local home repair platform connecting homeowners with service professionals.

## 🏗️ System Architecture

The Home Hero platform is structured as a monorepo containing three distinct modules that communicate seamlessly to provide a complete user experience.

1.  **Frontend (Web Client)**
    *   **Purpose:** The primary interface for homeowners and service workers to discover services, book appointments, and manage their profiles.
    *   **Location:** `/frontend`
2.  **Mobile (Native Client)**
    *   **Purpose:** A native mobile application tailored for on-the-go access for service professionals and homeowners.
    *   **Location:** `/mobile`
3.  **Backend (API Server)**
    *   **Purpose:** The core engine of the platform. It handles business logic, database operations, real-time communications, and third-party integrations (payments & AI).
    *   **Location:** `/backend`

### Communication Flow
*   **Clients to API:** Both the Frontend (Next.js) and Mobile (React Native) apps communicate with the Backend via RESTful HTTP requests for standard data operations (CRUD).
*   **Real-time Updates:** WebSockets (`socket.io`) are utilized between the backend and clients to push real-time updates (e.g., chat messages, booking status changes).
*   **Database:** The Backend communicates directly with a MongoDB cluster to persist user data, services, and bookings.
*   **Third-Party Services:** The backend integrates with **Stripe** for secure payment processing and **Google GenAI** for intelligent features (e.g., smart matching or automated support).

---

## 🛠️ Key Technologies

### Frontend (`/frontend`)
*   **Framework:** [Next.js 16](https://nextjs.org/) (React 19)
*   **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
*   **UI Components:** Base UI & Shadcn
*   **Real-time:** Socket.io-client
*   **Language:** TypeScript

### Mobile (`/mobile`)
*   **Framework:** [Expo](https://expo.dev/) (React Native)
*   **Routing:** Expo Router
*   **Animations:** React Native Reanimated
*   **Language:** TypeScript

### Backend (`/backend`)
*   **Framework:** Node.js with [Express](https://expressjs.com/)
*   **Database:** MongoDB (via [Mongoose](https://mongoosejs.com/))
*   **Real-time:** Socket.io
*   **Authentication:** JWT & bcryptjs
*   **Integrations:** Stripe (Payments), Google GenAI
*   **Language:** TypeScript (ts-node)

---

## 🚀 Setup Instructions for Local Development

To run the Home Hero platform locally, follow these steps. 

### Prerequisites
*   [Node.js](https://nodejs.org/) (v20+ recommended)
*   [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
*   MongoDB instance (local or Atlas)
*   Stripe Account (for payment testing)

### 1. Backend Setup
Navigate to the backend directory, install dependencies, and configure environment variables.
```bash
cd backend
npm install
```
*   Create a `.env` file in the `/backend` directory based on required variables (e.g., `PORT`, `MONGO_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `GENAI_API_KEY`).
*   Start the development server:
```bash
npm run dev
```

### 2. Frontend Setup
In a new terminal window, navigate to the frontend directory.
```bash
cd frontend
npm install
```
*   Start the Next.js development server:
```bash
npm run dev
```
*   The web client will be available at `http://localhost:3000`.

### 3. Mobile Setup
In another terminal window, navigate to the mobile directory.
```bash
cd mobile
npm install
```
*   Start the Expo development server:
```bash
npm run start
```
*   Use the Expo Go app on your physical device to scan the QR code, or press `i` / `a` to open in an iOS simulator or Android emulator.
