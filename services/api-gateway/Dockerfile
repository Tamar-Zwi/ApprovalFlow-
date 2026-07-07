FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./
COPY services/api-gateway/package.json services/api-gateway/tsconfig.json ./services/api-gateway/

RUN npm install

COPY services/api-gateway/src ./services/api-gateway/src

EXPOSE 3000

CMD ["npm", "run", "start", "-w", "api-gateway"]
