FROM node:20-alpine
WORKDIR /app
# Copy workspace root files
COPY package*.json ./
# Copy service specific files
COPY api-gateway/package*.json ./api-gateway/
# Install dependencies
RUN npm install
# Copy everything from backend
COPY . .
WORKDIR /app/api-gateway
EXPOSE 5000
CMD ["node", "index.js"]
