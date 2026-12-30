# portfolio-games

The portal at [games.aidenharwood.uk](https://games.aidenharwood.uk), and the pipeline that deploys every game on it.

Each game lives in its own repository and is served at `games.aidenharwood.uk/<name>/`. The list of games is `values.yaml` in [portfolio-helm-website](https://github.com/aidenharwood/portfolio-helm-website): each entry there creates the game's hosting and its card here.

## Add a game

1. **Make its addresses relative.** The game is served under `/<name>/`, so it has to load files and open connections relative to its page. With Vite, set `base: './'`. For a WebSocket, use `new URL('ws', document.baseURI)`.
2. **Give it a `Dockerfile`** that serves the game over HTTP as a non-root user.
3. **Add its cover** to `public/covers/<name>.webp` in this repository. 1600 × 900 works well, with the busy part right of centre.
4. **Add this workflow** to the game's repository, on `main`, as `.github/workflows/deploy.yaml`. The repository also needs the `GH_PAT` secret.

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
       with:
         name: my-game
       secrets:
         GH_PAT: ${{ secrets.GH_PAT }}
   ```

5. **Run it once.** The build pushes the image, but its release step fails on this first run if the list has no entry yet. Make the new package public in GitHub, so the cluster can pull it.
6. **Add its entry** to `games` in `values.yaml`, with that first image:

   ```yaml
   my-game:
     title: My Game
     tagline: One or two sentences for its card.
     tags: [Racing, Single player]
     order: 2                # lowest first; the first game gets the big picture
     image: ghcr.io/aidenharwood/portfolio/my-game:<tag>
     port: 8080
     user: 101               # optional: the user the image runs as, 1000 if left out
     healthPath: /healthz    # optional: / if left out
     env: { NODE_ENV: production } # optional
     storage: { path: /data, size: 1Gi } # optional: a volume that survives redeploys
     memory: { request: 64Mi, limit: 256Mi } # optional
   ```

After that, every push to the game's `main` deploys it.

## Run the portal

```bash
npm install
npm run dev
```

`public/data/games.json` is a sample list for development. In the cluster the real one takes its place.
