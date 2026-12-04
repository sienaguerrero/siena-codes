# Setting up the hit counter server

The hit counter runs on `bondi`, the shared droplet, at `counter.siena.codes` on local port 9298. `.github/workflows/counter.yml` deploys it on every push to `main` that touches `counter/`, and skips the deploy while the `DEPLOY_HOST` repository variable is unset.

## Once, before the first deploy

1. Add an A record for `counter.siena.codes` at Porkbun, pointing at the droplet's IP.
2. On the droplet, as a user with sudo, check that nothing listens on 9298. If something does, pick a free port and change it in `counter.service` and `counter.caddy`.

   ```sh
   sudo ss -ltnp | grep 9298
   ```

3. Create the app folder and let `deploy` restart the service without a password.

   ```sh
   sudo install -d -o deploy -g deploy /srv/counter
   echo 'deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart counter' | sudo tee /etc/sudoers.d/counter
   sudo chmod 440 /etc/sudoers.d/counter
   sudo visudo -c
   ```

4. In this repository, set the `DEPLOY_KEY` secret and the `DEPLOY_HOST` and `DEPLOY_KNOWN_HOSTS` variables. They can be the same values the other projects on the droplet use.
5. Run the `counter` workflow by hand. Its first run copies the files and fails at the restart, because the unit is not installed yet.
6. Install the unit and the Caddy site, then run the workflow again.

   ```sh
   sudo install -m 644 /srv/counter/counter/deploy/counter.service /etc/systemd/system/counter.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now counter
   sudo install -m 644 /srv/counter/counter/deploy/counter.caddy /etc/caddy/sites/counter.caddy
   sudo caddy validate --config /etc/caddy/Caddyfile
   sudo systemctl reload caddy
   ```

## When the unit or the Caddy site changes

The deploy copies both files but can't install them, so its checks fail until the installed copies match. Run the `install` lines from step 6 again, then `daemon-reload` and a restart for the unit, or `reload caddy` for the site.

## What the numbers mean

- **Today** is the number of different visitors since midnight UTC.
- **Total** is every day's Today added up.
- **#Viewing** is the number of different visitors in the last 5 minutes.

A visitor is an address hashed with a random salt. The salt and the hashes live in memory only, and both are thrown away at midnight UTC and on every restart. The database, `/var/lib/counter/counter.sqlite3`, holds one row per day with that day's count and nothing else.

A restart forgets who has visited today, so someone who comes back after one is counted a second time. `Visitors::MAX_PER_DAY` in `counter/visitors.rb` caps how many visitors are remembered in a day, and visitors past the cap are not counted.

## Reading the last week's counts

```sh
sudo sqlite3 /var/lib/counter/counter.sqlite3 "SELECT * FROM days ORDER BY day DESC LIMIT 7"
```
