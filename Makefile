dev:
	docker compose up --build -d

prod:
	docker build -f Dockerfile -t base-react-ts-vite:prod .

down:
	docker compose down --remove-orphans

down-all:
	docker compose down -v --rmi all --remove-orphans
