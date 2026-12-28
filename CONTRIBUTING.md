# Contributing

Thanks for looking at the Nordic Network Intelligence Platform.

## Local setup

```powershell
npm install
npm run dev
```

## Before opening a pull request

```powershell
npm test
npm run typecheck
npm run build
```

## Guidelines

- Keep simulated data clearly labelled as simulated.
- Do not claim real device support without lab evidence.
- Add tests for simulator, incident and API behaviour changes.
- Keep shared types in `packages/shared`.
- Do not commit `.env`, `node_modules`, `dist` or coverage output.
