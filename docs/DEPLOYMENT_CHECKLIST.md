# Deployment checklist

Complete one copy of this checklist **for QA** and one **for production** on every
release. QA is deployed from the branch `qa` (stack `taskflow-qa`, image tag `:qa`) and
production from `main` (stack `taskflow-prod`, image tag `:prod`). Both use the same
image, built once per commit and identified by its short commit tag.

Normal path: the `CD` workflow (`.github/workflows/cd.yml`) runs every step after a merge.
The manual commands below are the fallback when GitHub Actions is not available, and
the reference for what the workflow does.

## 0. Release data

| Field | QA | Production |
|---|---|---|
| Date | | |
| Responsible | | |
| Pull request | `feature/*` → `qa`: | `qa` → `main`: |
| Commit (short) | | |
| Image tag | `<user>/taskflow:qa` + `:<commit>` | `<user>/taskflow:prod` + `:<commit>` |
| Previous commit (for rollback) | | |

## 1. Before merging

| Check | QA | Production |
|---|---|---|
| The pull request uses the template and another member approved it | [ ] | [ ] |
| CI is green: commit check, lint, unit tests, npm audit, Storybook, build and API tests | [ ] | [ ] |
| No `.env` file or secret is part of the change | [ ] | [ ] |
| New environment variables were added to `.env.example` and to the stack parameters | [ ] | [ ] |
| Database changes in `db/schema.sql` can run on the existing data | [ ] | [ ] |
| QA checklist approved and signed (`docs/QA_CHECKLIST.md`) | n/a | [ ] |

## 2. Configuration (once per environment, check before each release)

| Check | QA | Production |
|---|---|---|
| Stack created: `aws cloudformation describe-stacks --stack-name <stack>` shows `CREATE_COMPLETE` or `UPDATE_COMPLETE` | [ ] | [ ] |
| Repository secrets set: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (and `AWS_SESSION_TOKEN` when the credentials are temporary) | [ ] | [ ] |
| Repository variables checked: `DOCKER_IMAGE` and `AWS_REGION` (optional) | [ ] | [ ] |
| Temporary AWS credentials (AWS Academy) still valid; renew the secrets if the session expired | [ ] | [ ] |
| Branch protection on `qa` and `main` requires a pull request and the CI check | [ ] | [ ] |

## 3. Deployment

| Step | QA | Production |
|---|---|---|
| Merge the pull request (QA: into `qa`; production: `qa` → `main`) | [ ] | [ ] |
| CD run started (Actions → CD) | [ ] | [ ] |
| Image pushed to Docker Hub with both tags | [ ] | [ ] |
| Instance refresh finished with status `Successful` | [ ] | [ ] |
| Health check through API Gateway passed in the CD run | [ ] | [ ] |

Manual fallback (same steps as the workflow; run from the merged branch with a clean working tree):

```bash
# 1. Build and push the image (DOCKER_IMAGE comes from .env)
docker login
npm run docker:push:qa            # production: npm run docker:push:prod

# 2. Find the Auto Scaling group of the stack and refresh its instances
STACK=taskflow-qa                 # production: taskflow-prod
ASG=$(aws cloudformation describe-stack-resources --stack-name "$STACK" \
  --query "StackResources[?ResourceType=='AWS::AutoScaling::AutoScalingGroup'].PhysicalResourceId | [0]" \
  --output text)
aws autoscaling start-instance-refresh --auto-scaling-group-name "$ASG" \
  --preferences '{"MinHealthyPercentage":50,"InstanceWarmup":120}'
aws autoscaling describe-instance-refreshes --auto-scaling-group-name "$ASG" \
  --query 'InstanceRefreshes[0].[Status,PercentageComplete]'

# 3. Health check through API Gateway
APP_URL=$(aws cloudformation describe-stacks --stack-name "$STACK" \
  --query "Stacks[0].Outputs[?OutputKey=='AppUrl'].OutputValue | [0]" --output text)
curl -fsS "$APP_URL/api/health"
```

## 4. After the deployment

| Check | QA | Production |
|---|---|---|
| `GET <AppUrl>/api/health` returns `200` with `"status":"ok"` | [ ] | [ ] |
| All load balancer targets are `healthy` | [ ] | [ ] |
| Login as administrator and as member works | [ ] | [ ] |
| QA: complete `docs/QA_CHECKLIST.md` · Production: smoke test (login, create and delete a task, dashboard, dark mode) | [ ] | [ ] |
| No errors in the application logs during the first 10 minutes | [ ] | [ ] |
| The team was told that the version is deployed | [ ] | [ ] |

## 5. Rollback (only if section 4 fails and a `fix/*` cannot be deployed quickly)

Every image is also tagged with its commit, so the previous version can be put back:

```bash
PREVIOUS=<previous short commit>   # from section 0
TAG=qa                             # production: prod
docker pull "$DOCKER_IMAGE:$PREVIOUS"
docker tag "$DOCKER_IMAGE:$PREVIOUS" "$DOCKER_IMAGE:$TAG"
docker push "$DOCKER_IMAGE:$TAG"
aws autoscaling start-instance-refresh --auto-scaling-group-name "$ASG" \
  --preferences '{"MinHealthyPercentage":50,"InstanceWarmup":120}'
```

| Check | QA | Production |
|---|---|---|
| Rollback needed? (yes / no) | | |
| Previous version running and health check `ok` | [ ] | [ ] |
| Problem written in section 11 of the QA checklist and `fix/*` branch opened | [ ] | [ ] |

## 6. Sign-off

| Environment | Responsible | Date | Result (deployed / rolled back) |
|---|---|---|---|
| QA | | | |
| Production | | | |
