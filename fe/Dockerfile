# ===== 构建阶段 =====
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm install --frozen-lockfile

COPY . .
RUN npm run build

# ===== Nginx 运行阶段 =====
FROM nginx:alpine

# 删除默认配置
RUN rm /etc/nginx/conf.d/default.conf

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/docmind.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
