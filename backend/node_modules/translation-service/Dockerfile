FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY translation-service/package*.json ./translation-service/
RUN npm install
COPY . .
WORKDIR /app/translation-service
EXPOSE 5003
CMD ["node", "index.js"]
