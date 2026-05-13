# SmartChat Backend Microservices

This directory contains the refactored backend logic for the SmartChat 1-to-1 application, following a Cloud-Native Microservices Architecture.

## Architecture Status

| Service | Status | Port | Tech Stack |
| :--- | :--- | :--- | :--- |
| **API Gateway** | ✅ Implemented | 5000 | Express, Http-Proxy-Middleware, JWT |
| **Auth Service** | ✅ Implemented | 5001 | Express, Mongoose, JWT, Bcrypt |
| **Chat Service** | ✅ Implemented | 5002 | Express, Mongoose, RabbitMQ |
| **AI Service** | ✅ Implemented | 5003 | Express, OpenAI/Mocks |
| **Realtime Service**| ✅ Implemented | 5004 | Express, Socket.io, RabbitMQ |

---

## Progress Tracker

### 1. Auth Service
- [x] MongoDB integration (Mongoose)
- [x] User registration with password hashing
- [x] User login with JWT generation
- [x] `/auth/me` profile endpoint
- [ ] Swagger documentation

### 2. API Gateway
- [x] Central entry point for all services
- [x] Centralized JWT authentication middleware (passes `x-user-id` downstream)
- [x] Service routing/proxying
- [x] CORS configuration

### 3. Chat Service
- [x] MongoDB schemas (Conversations, Messages)
- [x] CRUD for conversations
- [x] Message history retrieval
- [x] Integration with RabbitMQ (Publishing `message.created` events)
- [ ] Swagger documentation

### 4. AI Service
- [x] Integration with OpenAI API (ready for API key)
- [x] Fallback mocks for translation, suggestion, and summarization
- [ ] RabbitMQ integration (Optional async processing)
- [ ] Swagger documentation

### 5. Realtime Service
- [x] Socket.io setup for messaging
- [x] WebRTC signaling logic (Offer, Answer, ICE, End)
- [x] Presence tracking (Online/Offline events published to RabbitMQ)
- [x] Consuming RabbitMQ events for real-time notifications (`message.created`)
- [ ] Swagger documentation

---

## Infrastructure Requirements
- **MongoDB**: Required for Auth and Chat services. (Recommend separate DBs or collections per service).
- **RabbitMQ**: Required for inter-service communication (Chat -> Realtime, Chat -> AI, Realtime -> others).
- **Environment Variables**: See `.env` files in each service directory.

---

## How to Run (Development)
1. Ensure MongoDB and RabbitMQ are running locally or accessible via URI.
2. Navigate to each service folder: `cd backend/<service-name>`
3. Install dependencies: `npm install`
4. Start the service: `npm run dev` (requires `nodemon`)
