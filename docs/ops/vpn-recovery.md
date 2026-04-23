# VPN Recovery Runbook

Covers: **Fortinet SSL VPN credential-failure recovery** — password changed, account revoked, auth rejected at gateway.

Out of scope: first-time VPN install (see Task 9 history), gateway cert rotation, unrelated network issues.

## Detect a credential failure

Signs, roughly in order of how quickly you'll notice:

- Phase 2 backend can't reach either DB
  ```bash
  nc -zv -w 3 10.0.9.241 1433   # MOR
  nc -zv -w 3 10.0.0.205 1433   # PCC
  ```
  Both time out → VPN is the likely culprit.

- systemd service is in failed state
  ```bash
  sudo systemctl status openfortivpn@config --no-pager
  ```
  `Active: failed` or rapid restart cycle confirms.

- Journal shows auth-layer errors
  ```bash
  sudo journalctl -u openfortivpn@config --since "30 min ago" --no-pager | tail -30
  ```
  Look for `HTTP 401`, `Authentication failed`, or `trusted-cert does not match`.

- `ppp0` route is missing
  ```bash
  ip route | grep 10.0.0.0/16
  ```
  No match → tunnel is down.

## Recover

1. **Obtain new credentials from clinic IT.** If the cert fingerprint also changed, get the new SHA256 at the same time.

2. **Update `/etc/openfortivpn/config.conf`:**
   ```bash
   sudo nano /etc/openfortivpn/config.conf
   ```
   Edit `username` and/or `password`. Update `trusted-cert` only if clinic IT confirmed a gateway cert rotation. Save and re-lock perms:
   ```bash
   sudo chmod 600 /etc/openfortivpn/config.conf
   ```

3. **Clear failed state and restart:**
   ```bash
   sudo systemctl reset-failed openfortivpn@config
   sudo systemctl restart openfortivpn@config
   ```

4. **Verify network path:**
   ```bash
   sudo systemctl status openfortivpn@config --no-pager | head -10
   ip -4 addr show ppp0 | grep inet
   nc -zv -w 3 10.0.9.241 1433
   nc -zv -w 3 10.0.0.205 1433
   ```
   Service `active (running)`, `ppp0` has an IP, both DB ports reachable.

5. **Verify end-to-end via backend smoke test:**
   ```bash
   cd /srv/cusdc/xray-system/apps/xray-system/backend
   uv run python scripts/smoke_test.py
   ```
   Expect `All checks passed.` with version strings from both MOR and PCC.

If any step fails, the failure message + the journal output from step 1 of "Detect" are the next debugging inputs.
