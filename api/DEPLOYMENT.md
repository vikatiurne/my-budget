# Deploy the API on an Oracle Cloud VM

This keeps the Next.js frontend on Vercel and runs the Express API in Docker
on an Oracle Cloud Infrastructure (OCI) VM. MongoDB remains external; the API
connects to the existing MongoDB deployment using `MONGODB_URL_PUBLIC`.

OCI lists Ampere A1 compute among its Always Free services, but VM capacity,
account eligibility, and service availability can vary. Check the current
[OCI Free Tier terms](https://www.oracle.com/cloud/free/) before creating the
instance.

## 1. Create the VM and DNS record

- Create an Ubuntu ARM64 VM in an eligible Always Free shape.
- Assign a reserved public IPv4 address and point an API subdomain (for
  example, `api.example.com`) to it with a DNS A record.
- In the OCI network security list or network security group, allow inbound
  TCP ports 22, 80, and 443. Do not expose port 5001 publicly.
- Allow the VM to make outbound connections to MongoDB.

## 2. Install Docker and get the project

Install Docker Engine and the Docker Compose plugin on the VM, then clone the
repository and enter its root directory. For Ubuntu, the distribution packages
can be installed with:

```sh
sudo apt update
sudo apt install -y docker.io docker-compose-v2
sudo systemctl enable --now docker
```

If `docker-compose-v2` is unavailable for the selected Ubuntu image, use
Docker's official installation instructions for that release.

## 3. Configure the API environment

Important: `api/.env` is currently tracked by Git. Do not reuse its contents
on the VM. Remove it from version control before publishing this setup; if it
contains real credentials, rotate them because removing the file does not
remove it from Git history.

To stop tracking it while keeping your local copy, run this from the
repository root and commit the removal before pushing:

```sh
git rm --cached api/.env
```

From the repository root:

```sh
cp api/.env.example api/.env
chmod 600 api/.env
```

Edit `api/.env` and set `MONGODB_URL_PUBLIC` to the existing MongoDB connection
string. Keep the public client origins set to the frontend origin, without a
locale path or trailing slash (for example, `https://my-budget-kappa.vercel.app`).
Add any other frontend origins that should be allowed.

In the MongoDB provider's network access settings, allow the VM's reserved
public IP. Do not commit `api/.env` or put database credentials in the
Dockerfile.

## 4. Build and start the API

From the repository root:

```sh
sudo docker compose up -d --build
sudo docker compose logs -f api
```

The Compose file binds port 5001 to loopback only. Confirm that the API and
MongoDB are ready:

```sh
curl -i http://127.0.0.1:5001/health
```

The health endpoint returns HTTP 200 only while the MongoDB connection is
ready. The API does not begin listening until its initial database connection
succeeds.

## 5. Add HTTPS and switch the frontend

Configure a reverse proxy on the VM (for example, Caddy or Nginx) to forward
HTTPS traffic for the API subdomain to `127.0.0.1:5001`, and enable a valid TLS
certificate. Keep port 5001 private; expose only SSH and the proxy's HTTP/HTTPS
ports.

In the Vercel project settings for the frontend, set
`NEXT_PUBLIC_API_URL` to the API origin, such as `https://api.example.com`
(without `/api`). Redeploy the frontend, then test sign-in and budget/expense
operations before removing or disabling the Render service.

## Updating the API

Pull the latest repository changes on the VM and rebuild the service:

```sh
git pull
sudo docker compose up -d --build
```
