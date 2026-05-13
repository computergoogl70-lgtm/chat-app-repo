FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY chat-service/package*.json ./chat-service/
RUN npm install
COPY . .
WORKDIR /app/chat-service
EXPOSE 5002
CMD ["node", "index.js"]
