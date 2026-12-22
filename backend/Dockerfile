# Locked-down IRLens compile worker & API container (C++20 / LLVM + Node.js/TS)
FROM ubuntu:24.04 AS engine-builder

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    cmake \
    ninja-build \
    llvm-18-dev \
    clang-18 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /src/engine
COPY engine/ .
RUN cmake -G Ninja -B build -DCMAKE_BUILD_TYPE=Release \
    -DLLVM_DIR=/usr/lib/llvm-18/lib/cmake/llvm \
    && cmake --build build

FROM node:22-bookworm-slim AS backend-builder
WORKDIR /src/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ .
RUN npm run build

FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    clang-18 \
    libllvm18 \
    ca-certificates \
    curl \
    && ln -s /usr/bin/clang-18 /usr/bin/clang \
    && ln -s /usr/bin/clang++-18 /usr/bin/clang++ \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /usr/sbin/nologin irlens

WORKDIR /app
COPY --from=engine-builder /src/engine/build/irlens-driver /usr/local/bin/irlens-driver
COPY --from=engine-builder /src/engine/build/IRLensPasses.so /usr/local/lib/IRLensPasses.so
COPY --from=backend-builder /src/backend/dist /app/dist
COPY --from=backend-builder /src/backend/package.json /app/package.json

USER irlens
ENV NODE_ENV=production
ENV PORT=8080
ENV IRLENS_DRIVER_PATH=/usr/local/bin/irlens-driver

EXPOSE 8080
CMD ["node", "dist/index.js"]
