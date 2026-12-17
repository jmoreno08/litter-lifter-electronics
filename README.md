# Litter Lifter | Electronics Explorer

Interactive electronic design review for EX-00553.

The site consists of static HTML, CSS, JavaScript and CAD-derived 3D models. No build command, dependencies, or server-side application are required.

## Local preview

Run from the repository root:

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory docs
```

Open http://127.0.0.1:8765/ in your browser.

## GitHub Pages

1. Create a repository with the approved visibility.
2. Upload this repository structure.
3. Go to Settings > Pages.
4. Under Build and deployment, select Deploy from a branch.
5. Select main and /docs, then click Save.
6. Wait for the Pages deployment to complete.

**Commercial design notice:** Before publishing, ensure that you have the necessary permissions to share the PCB models. GitHub Pages can be publicly accessible even if the source repository is private. Do not publish confidential design data without permission.

The wiring diagram identifies signals but not physical pin order; the simulation is conceptual and is not a hardware safety validation.
