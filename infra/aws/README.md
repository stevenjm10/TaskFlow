# AWS environments (QA and production)

`taskflow-stack.yaml` creates one complete environment. The same template is deployed twice:

| Stack | Branch | Image tag | Parameter |
|---|---|---|---|
| `taskflow-qa` | `qa` | `<dockerhub-user>/taskflow:qa` | `EnvironmentName=qa` |
| `taskflow-prod` | `main` | `<dockerhub-user>/taskflow:latest` | `EnvironmentName=prod` |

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
              Amazon RDS PostgreSQL (private, only reachable from the instances)
```

- **API Gateway** is the public entry point (HTTPS URL `AppUrl`); every request is forwarded to the load balancer.
- **Application Load Balancer** distributes the traffic between the instances and removes unhealthy ones.
- Real-time notifications use a WebSocket to the load balancer (`/ws`) with a short-lived token.
  Browsers only allow `wss://` from an HTTPS page, so real time needs `CertificateArn` and
  `WebSocketDomainName` (ACM certificate + CNAME to the load balancer). Without them the client
  automatically falls back to refreshing the data every 15 seconds.

## Requirements

- AWS account and AWS CLI v2 configured (`aws configure`).
- The default VPC (or any VPC) with **two public subnets** in different Availability Zones.
- The image already pushed to Docker Hub (see the Docker section of the main README).

## Deploy QA

```bash
VPC=$(aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text)
SUBNETS=$(aws ec2 describe-subnets --filters Name=vpc-id,Values=$VPC --query 'Subnets[0:2].SubnetId' --output text | tr '\t' ',')

aws cloudformation deploy \
  --stack-name taskflow-qa \
  --template-file infra/aws/taskflow-stack.yaml \
  --parameter-overrides \
    EnvironmentName=qa \
    DockerImage=docker.io/<dockerhub-user>/taskflow:qa \
    VpcId=$VPC SubnetIds=$SUBNETS \
    DBPassword=<letters-and-numbers-12+> \
    SeedAdminPassword=<password> SeedMemberPassword=<password> \
    WebhookSecret=<secret> SoapApiKey=<secret> RealtimeTokenSecret=<secret>

aws cloudformation describe-stacks --stack-name taskflow-qa \
  --query 'Stacks[0].Outputs' --output table
```

Production is the same command with `--stack-name taskflow-prod`, `EnvironmentName=prod`
and `DockerImage=docker.io/<dockerhub-user>/taskflow:latest`.

Never write real passwords in files of the repository; pass them on the command line or
store them in AWS Systems Manager Parameter Store / GitHub secrets.

## Roll out a new image

The instances pull the image when they start. After pushing a new image to Docker Hub:

```bash
aws autoscaling start-instance-refresh --auto-scaling-group-name taskflow-qa-asg
```

The load balancer keeps at least one healthy instance while the others are replaced.

## Remove an environment (avoid costs)

```bash
aws cloudformation delete-stack --stack-name taskflow-qa
```
