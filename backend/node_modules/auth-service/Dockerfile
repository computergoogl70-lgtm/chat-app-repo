FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY auth-service/package*.json ./auth-service/
RUN npm install
COPY . .
WORKDIR /app/auth-service
EXPOSE 5001
CMD ["node", "index.js"]
