# User Guide — Campus Escape API

This guide explains how players and hosts use the Campus Escape API.

**Live API base URL:**  
https://campus-escape-gianr.onrender.com/api/v1

**Interactive API documentation:**  
https://campus-escape-gianr.onrender.com/api/v1/docs/

All endpoint paths below are relative to the API base URL. For example, the full health-check address is `https://campus-escape-gianr.onrender.com/api/v1/health`.

## Players

### 1. Create an account

Send `POST /auth/register` with your school ID, name, email, and password. Registration creates a PLAYER account.

The server assigns the role. Sending a different role in the request does not give a new account host or administrator privileges.

A successful registration returns **201 Created**. Invalid details return **400 Bad Request**. A school ID that is already registered returns **409 Conflict**.

### 2. Log in

Send `POST /auth/login` with your school ID and password. A successful login returns **200 OK** and a bearer token.

Keep the token private. For protected requests, send it in this header:

```text
Authorization: Bearer <your-token>