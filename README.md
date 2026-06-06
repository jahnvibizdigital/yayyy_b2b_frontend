# yayyy-b2b-frontend

B2B frontend for the YAYYY platform.

## Quick start

- Prerequisites: Node.js 18+ and npm (or pnpm/yarn)
- macOS (zsh): install Node with nvm
  ```bash
  brew install nvm
  mkdir -p ~/.nvm
  echo 'export NVM_DIR="$HOME/.nvm"' >> ~/.zshrc
  echo 'source $(brew --prefix nvm)/nvm.sh' >> ~/.zshrc
  source ~/.zshrc
  nvm install --lts
  ```

### Install and run

```bash
npm install
cp .env.example .env.local  # create local env file
npm run dev                 # start dev server
```

Open http://localhost:3000

Note:
- NEXT_PUBLIC_ variables are exposed to the browser.
- Never commit real secrets.

## Scripts

Common scripts (adjust if your package.json differs):

```bash
npm run dev       # start development server
npm run build     # production build
npm run start     # start production server
npm run lint      # lint code
npm run test      # run unit tests (if configured)
```

## Development

- Use feature branches and pull requests.
- Keep commits small and descriptive.
- Run lint/tests before pushing.

## Troubleshooting

- Port in use: change the port, e.g. `PORT=3001 npm run dev`
- Env not loading: ensure `.env.local` exists and restart the dev server.

## License# yayyy_b2b_frontend
