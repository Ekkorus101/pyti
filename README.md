# PYTI Docker Service

PYTI is a zero-dependency Node service. It serves the quiz UI and JSON APIs on port `3000`.

## Run With Docker Compose

```bash
docker compose up -d --build
```

## One-Command Deploy

```bash
./deploy.sh
```

The script builds the image, starts the Compose service, waits for `/api/questions`, and prints local/LAN URLs. It automatically uses `sudo docker` if the current user cannot access the Docker daemon directly.

To publish on another host port:

```bash
HOST_PORT=8080 ./deploy.sh
```

Open:

```text
http://localhost:3000
```

For another device on the same LAN, replace `localhost` with this machine's LAN IP, for example:

```text
http://192.168.2.87:3000
```

## Run With Docker

```bash
docker build -t pyti:latest .
docker run -d --name pyti -p 3000:3000 --restart unless-stopped pyti:latest
```

## Useful Commands

```bash
docker compose ps
docker compose logs -f
docker compose down
```

If port `3000` is already in use, change the left side of the port mapping in `docker-compose.yml`, for example `"8080:3000"`, then visit `http://localhost:8080`.
