# Auth Testing Playbook

## Login Test
```bash
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@crm.com","password":"Admin@123"}'
```
Returns: `{"access_token": "...", "token_type": "bearer", "user": {...}}`

## Verify Token
```bash
TOKEN="<paste token>"
curl -H "Authorization: Bearer $TOKEN" http://localhost:8001/api/auth/me
```

## MongoDB Verification
```bash
mongosh
use test_database
db.users.findOne({email:"admin@crm.com"})
```
- bcrypt hash starts with `$2b$`
- unique index on `users.email`
