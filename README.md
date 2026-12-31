# portfolio-games

The portal at [games.aidenharwood.uk](https://games.aidenharwood.uk), and the pipeline that deploys every game on it.

Each game lives in its own repository and is served at `games.aidenharwood.uk/<name>/`. The list of games is `values.yaml` in [portfolio-helm-website](https://github.com/aidenharwood/portfolio-helm-website): each entry there creates the game's hosting and its card here.

## Add a game

Everything but the cover goes in the game's own repository. It needs no secrets, but its name has to start with `portfolio-`.

1. **Make its addresses relative.** The game is served under `/<name>/`, so it has to load files and open connections relative to its page. With Vite, set `base: './'`. For a WebSocket, use `new URL('ws', document.baseURI)`.
2. **Give it a `Dockerfile`** that serves the game over HTTP as a non-root user.
3. **Describe it** in a `game.yaml` next to the `Dockerfile`:

   ```yaml
   title: My Game
   tagline: One or two sentences for its card.
   tags: [Racing, Single player]
   order: 2                # lowest first; the first game gets the big picture
   port: 8080
   user: 101               # optional: the user the image runs as, 1000 if left out
   healthPath: /healthz    # optional: / if left out
   env: { NODE_ENV: production } # optional
   storage: { path: /data, size: 1Gi } # optional: a volume that survives redeploys
   memory: { request: 64Mi, limit: 256Mi } # optional
   ```

4. **Add this workflow** as `.github/workflows/deploy.yaml`:

   ```yaml
   name: Deploy
   on:
     push:
       branches: [main]
   jobs:
     deploy:
       uses: aidenharwood/portfolio-games/.github/workflows/deploy-game.yaml@main
       permissions:
         contents: read
         packages: write
         id-token: write
       with:
         name: my-game
   ```

5. **Add its cover** to `public/covers/<name>.webp` in this repository. 1600 × 900 works well, with the busy part right of centre.
6. **Push it to `main`, then make its package public.** GitHub makes new packages private and only lets you change that by hand, so the first release stops with a link to the setting. Change it, then re-run the failed job.

After that, every push to the game's `main` deploys it. Its entry in `values.yaml` is replaced by `game.yaml` each time, so make changes in `game.yaml`. Games without that file keep their entry, and only the image changes.

## How it deploys without a secret

The pipeline commits the new image to portfolio-helm-website, and Argo CD does the rest. For permission to commit, it shows [Octo STS](https://github.com/octo-sts/app) the identity GitHub gives each run and gets back a token that works on that one repository and expires within the hour. [The policy in portfolio-helm-website](https://github.com/aidenharwood/portfolio-helm-website/blob/main/.github/chainguard/deploy-game.sts.yaml) says who can have one: this pipeline, run from `main` of an `aidenharwood/portfolio-*` repository.

It relies on the [Octo STS app](https://github.com/apps/octo-sts) being installed on portfolio-helm-website, and only there.

The rest of the website can deploy the same way. A project with its own templates also passes `yaml_file` and `yaml_path`, which say where in the chart its image goes.

## Run the portal

```bash
npm install
npm run dev
```

`public/data/games.json` is a sample list for development. In the cluster the real one takes its place.
