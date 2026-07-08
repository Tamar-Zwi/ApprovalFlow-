FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./
COPY services/decision/package.json services/decision/tsconfig.json ./services/decision/
COPY sample-invoices.json ./sample-invoices.json
COPY policy.md ./policy.md

RUN npm install

COPY services/decision/src ./services/decision/src

EXPOSE 3002

CMD ["npm", "run", "start", "-w", "decision"]
