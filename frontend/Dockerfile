FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
ARG API_UPSTREAM=http://api:8080
ENV API_UPSTREAM=${API_UPSTREAM}
RUN npm run build

FROM nginx:alpine
ARG API_UPSTREAM=http://api:8080
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/fitmate/browser /usr/share/nginx/html
RUN sed -i "s|__API_UPSTREAM__|${API_UPSTREAM}|g" /etc/nginx/conf.d/default.conf
EXPOSE 80
