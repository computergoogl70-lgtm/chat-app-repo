<<<<<<< HEAD
# SmartChat Microservices

This project is a Cloud-Native refactor of the original SmartChat application, transforming a modular monolith into a distributed microservices architecture.

## 🚀 Architecture
The system is divided into five specialized services and a central API Gateway:

| Service | Port | Responsibility |
|---|---|---|
| **API Gateway** | 5000 | Central entry point, Auth verification, Routing, Global Swagger |
| **Auth Service** | 5001 | User registration, Login, JWT management |
| **Chat Service** | 5002 | Conversations, Messages, AI Orchestration via RabbitMQ |
| **AI Service** | 5003 | Event-driven AI (Suggest, Translate, Summarize) |
| **Realtime Service** | 5004 | WebSocket management, WebRTC signaling, Presence |

## ✅ Completed Work
- [x] **Microservices Migration**: Successfully split the monolith into 5 independent services.
- [x] **Database Transition**: Migrated from PostgreSQL/Drizzle to MongoDB/Mongoose.
- [x] **Event-Driven AI**: Refactored AI calls to use RabbitMQ RPC via the Chat Service.
- [x] **Real-time Engine**: Synchronized Socket.io and RabbitMQ for instant 1-to-1 messaging.
- [x] **WebRTC Signaling**: Implemented peer-to-peer video call signaling via RabbitMQ/Sockets.
- [x] **Interactive Documentation**: Integrated Swagger/OpenAPI for ALL services.
- [x] **Message Status**: Real-time "sent", "delivered", and "seen" indicators.
- [x] **Test Suite**: Provided a comprehensive `api.rest` dashboard for manual testing.

## 🏃 How to Run
1. Start the backend services (ensure RabbitMQ and MongoDB are running):
   ```bash
   cd backend
   npm run dev
   ```
2. Start the frontend:
   ```bash
   cd frontend2
   npm start
   ```

## 📄 API Documentation
- **Centralized Docs**: [http://localhost:5000/api/docs](http://localhost:5000/api/docs)
- **Individual Service Docs**: Accessible via `/api-docs` on each service port.

---
*Last Updated: 2026-05-07*
=======
# chat-app-repo
>>>>>>> 39db570a60a8cd7397e6f815b04f3822ab49555b
