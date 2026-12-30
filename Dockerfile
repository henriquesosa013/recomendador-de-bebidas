FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

# As dependências vêm antes do código: mudar o código não baixa tudo de novo.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY public ./public

# Sem permissão de administrador dentro do contêiner.
USER node
EXPOSE 3000
CMD ["node", "src/servidor.js"]
