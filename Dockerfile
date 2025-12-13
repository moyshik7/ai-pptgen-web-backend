# Use the official lightweight Node.js 18 image
FROM node:20-bookworm-slim

# Set the working directory inside the container
WORKDIR /usr/src/app

# Copy package.json and package-lock.json first (for better caching)
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy the rest of the application code
COPY . .

# Heroku usually runs on port $PORT, but we expose 3000 for local testing
EXPOSE 3000

# Start the application
CMD ["npm", "start"]