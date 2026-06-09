FROM node:20-alpine

# Create app directory
WORKDIR /usr/src/app

# Install app dependencies
COPY package*.json ./
RUN npm install

# Bundle app source
COPY . .

# Build the application (TypeScript and Vite)
RUN npm run build

# Expose port
EXPOSE 3001

# Command to start
CMD [ "npm", "start" ]
