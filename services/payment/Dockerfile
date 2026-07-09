FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./
COPY services/payment/package.json services/payment/tsconfig.json ./services/payment/
COPY sample-invoices.json ./sample-invoices.json

RUN npm install

COPY services/payment/src ./services/payment/src

EXPOSE 3003

CMD ["npm", "run", "start", "-w", "payment"]
