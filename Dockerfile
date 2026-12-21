# Версія образу має точно збігатися з версією @playwright/test (npx playwright --version)
FROM mcr.microsoft.com/playwright:v1.66.1-noble

WORKDIR /app

# Спершу лише маніфести: шар із залежностями кешується, доки вони не змінилися
COPY package*.json ./
RUN npm ci

COPY . .

ENV TZ=Europe/Kyiv
ENV CI=true

CMD ["npx", "playwright", "test"]
