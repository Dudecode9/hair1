# TLS Certificates

This directory is now a local/manual fallback.

Recommended production setup on VPS:

- obtain certificates with Let's Encrypt
- set `TLS_SOURCE_DIR=/etc/letsencrypt/live/your-domain.example` in `.env.production`
- the production compose file will mount that directory into nginx as `/etc/nginx/certs`

Fallback setup:

- place `fullchain.pem` and `privkey.pem` in this directory
- leave `TLS_SOURCE_DIR` unset or point it here explicitly

The nginx container always expects these filenames inside the mounted directory:

- `fullchain.pem`
- `privkey.pem`
