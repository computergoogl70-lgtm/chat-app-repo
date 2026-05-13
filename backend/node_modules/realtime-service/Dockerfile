FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY realtime-service/package*.json ./realtime-service/
RUN npm install
COPY . .
WORKDIR /app/realtime-service
EXPOSE 5004
CMD ["node", "index.js"]
