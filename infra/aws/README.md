# AWS environments (QA and production)

`taskflow-stack.yaml` creates one complete environment. The same template is deployed twice:

| Stack | Branch | Image tag (pushed by `npm run docker:push:*` or CD) | Parameter |
|---|---|---|---|
| `taskflow-qa` | `qa` | `<dockerhub-user>/taskflow:qa` | `EnvironmentName=qa` |
| `taskflow-prod` | `main` | `<dockerhub-user>/taskflow:prod` | `EnvironmentName=prod` |

## Architecture

```
Browser ──HTTPS──> API Gateway (HTTP API, throttling)
                       │ HTTP proxy
                       ▼
              Application Load Balancer ──health check /api/health──┐
                       │                                              │
             ┌─────────┴─────────┐                                    │
             ▼                   ▼                                    │
        EC2 instance        EC2 instance   (Auto Scaling group, Docker image from Docker Hub)
             └─────────┬─────────┘
                       ▼
              Amazon RDS PostgreSQL 16 (private, SSL, only reachable from the instances)
```

- **API Gateway** is the public entry point (HTTPS URL `AppUrl`); every request is forwarded to the load balancer.
- **Application Load Balancer** distributes the traffic between the instances and removes unhealthy ones.
- Each instance installs Docker, pulls the image and runs it; the container entrypoint applies the
  schema and seed data (advisory lock, so several instances can start together).
- Real-time notifications use a WebSocket to the load balancer (`/ws`) with a short-lived token.
  Browsers only allow `wss://` from an HTTPS page, so real time needs `CertificateArn` and
  `WebSocketDomainName` (ACM certificate + CNAME to the load balancer). Without them the client
  automatically falls back to refreshing the data every 15 seconds.

## Deploy (AWS Academy Learner Lab or any account)

1. Push the image first: `npm run docker:push:qa` (or merge into `qa` and let CD push it).
2. Open **AWS CloudShell** in the console (region `us-east-1`), then:

```bash
git clone -b qa https://github.com/stevenjm10/TaskFlow.git && cd TaskFlow
chmod +x infra/aws/deploy.sh
KEY_NAME=vockey ./infra/aws/deploy.sh qa <dockerhub-user>/taskflow:qa
```

The script uses the default VPC, generates the secrets the first time (kept in
`~/taskflow-qa-secrets.env`, never in the repository), creates or updates the stack
(about 10–15 minutes, RDS is the slow part) and waits until `/api/health` answers through
API Gateway. The admin and member passwords are in that secrets file.

Production: `./infra/aws/deploy.sh prod <dockerhub-user>/taskflow:prod`.

AWS Academy notes:

- The template does not create IAM roles, so it works with the Learner Lab permissions.
- The lab stops the instances when the session ends; when it starts again the Auto Scaling group
  and RDS start again too (RDS may take a few minutes).
- The temporary credentials (AWS Details → AWS CLI) change in every lab session. CD needs them
  as the secrets `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `AWS_SESSION_TOKEN`, so update
  them before merging into `qa` or `main`.

## Continuous delivery

`.github/workflows/cd.yml` runs on every push to `qa` (and `main`): CI checks → build and push
`<image>:qa` and `<image>:<commit>` → instance refresh of the Auto Scaling group of `taskflow-qa`
→ `GET /api/health` through the `AppUrl` of the stack.

Configuration in GitHub (Settings → Environments → `qa` / `production`, or repository secrets):

| Name | Type | Value |
|---|---|---|
| `DOCKERHUB_USERNAME` | secret | Docker Hub user |
| `DOCKERHUB_TOKEN` | secret | Docker Hub access token (Account settings → Personal access tokens) |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | secret | Learner Lab → AWS Details → AWS CLI |
| `AWS_REGION` | variable | `us-east-1` |

## Roll out a new image by hand

The instances pull the image when they start. After pushing a new image to Docker Hub:

```bash
aws autoscaling start-instance-refresh --auto-scaling-group-name taskflow-qa-asg
```

The load balancer keeps at least one healthy instance while the others are replaced.

## Remove an environment (avoid costs and lab credit)

```bash
aws cloudformation delete-stack --stack-name taskflow-qa
```
