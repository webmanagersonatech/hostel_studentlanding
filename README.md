# Hostel Student Portal (hostel-studentlanding)

Landing / portal for **hostel students**. Same stack as `crm_studentlanding` (Next.js pages router, Tailwind 4),
but the login token is kept in **localStorage** (key `hostel_student_token`) and sent as `Authorization: Bearer <token>`.
No cookies are used anywhere.

## What a student can do
| Page | What it does |
|------|--------------|
| `/` | Login with the username + password given by the hostel office |
| `/dashboard` | Room, fee balance and leave summary |
| `/profile` | See own profile, edit phone / email / guardian / address / photo |
| `/fees` | See the fee structure year by year, pay online (Razorpay, full or part), payment history |
| `/receipt/[id]` | Printable receipt of a paid payment |
| `/leaves` | Apply for leave, see status + warden remark, cancel a pending request |
| `/change-password` | Change own password |

## Run
```bash
npm install
npm run dev        # http://localhost:3004
npm run build && npm start
```

## .env
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api      # crm_backend, must end with /api
NEXT_PUBLIC_PASSWORD_KEY=sonacassecretkey@2025     # must equal PASSWORD_AES_KEY in the backend .env
```

## Backend it talks to (crm_backend)
- `POST /api/hostel-students/login` (public) -> `{ token, user }`
- everything else is under `/api/hostel-portal/*` and needs the Bearer token:
  `GET/PUT /me`, `POST /change-password`, `GET /fees`, `POST /payments/create|verify|sync`,
  `GET /payments/:id/receipt`, `GET/POST /leaves`, `DELETE /leaves/:id`

Add this portal's URL to the CORS list in `crm_backend/src/app.ts` when you deploy
(`http://localhost:3004` and `http://160.187.54.80:3004` are already there).

## Notes
- A 401 from the API (expired token, password reset by staff, account made inactive) clears the token and returns to the login page.
- Razorpay's `checkout.js` is loaded only when a student presses **Pay online**.
- If a student closes the page right after paying, the fees page asks the backend to check the order with Razorpay and confirms it.
