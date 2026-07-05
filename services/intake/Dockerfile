FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./
COPY services/intake/package.json services/intake/tsconfig.json ./services/intake/

RUN npm install

COPY services/intake/src ./services/intake/src

EXPOSE 3001

CMD ["npm", "run", "start", "-w", "intake"]
