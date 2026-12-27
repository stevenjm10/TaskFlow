# QA checklist

Run this checklist **after every deployment to QA** (each merge into `qa`) and once more
before opening the pull request `qa` → `main`. Use the public URL of API Gateway
(output `AppUrl` of the stack `taskflow-qa`), never the load balancer address, unless a
step says otherwise.

Mark each item with `[x]` when it passes. If an item fails, write the problem in
section 11, fix it on a `fix/<name>` branch created from `qa`, open a pull request into
`qa` and run the whole checklist again after the new deployment.

## 1. Deployment data

| Field | Value |
|---|---|
| Date and time | |
| Tester | |
| Commit deployed (`git rev-parse --short HEAD` of `qa`) | |
| Image (`<user>/taskflow:qa` and `<user>/taskflow:<commit>`) | |
| QA URL (`AppUrl`) | |
| CD run (link to the GitHub Actions run, or "manual") | |

## 2. Infrastructure and health

- [ ] The CD run finished without errors (or the manual steps of `docs/DEPLOYMENT_CHECKLIST.md` were completed).
- [ ] `GET <AppUrl>/api/health` answers `200` with `"status":"ok"` and `"database":"up"`.
- [ ] Every target of the load balancer target group is `healthy` (EC2 console → Target groups).
- [ ] The Auto Scaling group has the expected number of instances and no instance refresh is still running.
- [ ] The RDS instance is not publicly accessible (only the instances' security group can reach port 5432).
- [ ] The image tag running on the instances matches the commit in section 1 (`docker ps` on one instance, or the CD summary).

## 3. Authentication and roles

- [ ] Login as administrator works and lands on `/dashboard`.
- [ ] Login as member works.
- [ ] Wrong password and unknown e-mail show the same generic message.
- [ ] Opening `/dashboard` without a session redirects to `/login`.
- [ ] Sign-out works, and going back with the browser does not show protected data.
- [ ] The member does not see "Users" in the menu, and `/users` redirects.
- [ ] The member cannot delete a project (no button; the API answers `403`).

## 4. Forms, validation and accessibility

- [ ] Login form: empty fields show validation messages next to each field.
- [ ] Project form (React Hook Form): required name, invalid dates and too-long texts are rejected with a message.
- [ ] Task form (React Hook Form): validation messages work and the **Suggest** button proposes a priority with its reasons.
- [ ] New user form (Formik, administrator): weak password and duplicated e-mail show the server error on the right field.
- [ ] A successful save shows a success toast; a failed save shows an error toast.
- [ ] Every screen can be used only with the keyboard (Tab, Shift+Tab, Enter, Escape closes modals) and the focus is visible.
- [ ] The "Skip to content" link appears with the first Tab.
- [ ] Error messages are announced (`role="alert"`) and every input has a visible label.
- [ ] Text has enough contrast in light and dark mode.

## 5. Main features

- [ ] Create, edit and delete a project; the change persists after reloading.
- [ ] Create, edit, change status and delete a task; the change persists after reloading.
- [ ] Search, status/priority filters and pagination return the expected rows.
- [ ] The dashboard indicators change after creating or closing a task.
- [ ] Real time: with two browsers open, a change in one shows a notification in the other (or the bell shows the polling indicator and the data refreshes within 15 seconds).

## 6. Rendering strategies

- [ ] `/dashboard` (SSR) shows a new server time on every reload.
- [ ] `/about` (SSG) always shows the same build time.
- [ ] `/reports` (ISR) shows new data only after 30 seconds and a second visit.
- [ ] `/projects` (CSR) shows its loading state and then the data.

## 7. Communication modules

- [ ] `POST /api/graphql` with a session returns data; without a session returns `401`.
- [ ] `GET /api/soap/project-status?wsdl` returns the WSDL; a request without `X-API-Key` returns a SOAP Fault.
- [ ] A webhook with a wrong signature returns `401` (`npm run webhook:send` with a wrong secret pointing to the QA URL).
- [ ] `GET /api/public/stats` answers and only sends CORS headers to `JAMSTACK_ORIGIN`.

## 8. Security

- [ ] The site is served over HTTPS (API Gateway) and the session cookie has `HttpOnly`, `SameSite=Lax` and `Secure`.
- [ ] Response headers include `X-Frame-Options`, `X-Content-Type-Options` and `Referrer-Policy`, and there is no `X-Powered-By`.
- [ ] A `POST` with a foreign `Origin` header returns `403`.
- [ ] Malformed JSON returns `400` without stack traces or SQL.
- [ ] No secret appears in the page source, the browser console, the repository or the CD logs.

## 9. Responsive design and dark mode

- [ ] Every screen works at 390 px (mobile), 820 px (tablet) and 1366 px (desktop) without horizontal page scroll.
- [ ] The mobile menu opens and closes.
- [ ] Dark mode stays active after reloading, without a flash of the light theme.

## 10. Result

- [ ] **Approved** – every item passes; the pull request `qa` → `main` can be opened.
- [ ] **Rejected** – see section 11.

| Tester | Date | Signature |
|---|---|---|
| | | |

## 11. Problems found

| # | Section / item | Problem | `fix/*` branch and pull request | Fixed in commit | Rechecked by |
|---|---|---|---|---|---|
| 1 | | | | | |
