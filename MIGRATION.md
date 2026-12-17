# On Lee / GitHub Pages
This repository reconstructs the original WordPress design as standalone HTML, CSS and JavaScript with no paid WordPress features. The source WordPress site has not been changed.

## What exists
- index.html — original six homepage works, navigation, EN/DE/KR labels.
- style.css — original source stylesheet plus standalone responsive overrides.
- interaction.js — original hover record with cursor-following leader line, grayscale halftone rendering, accessible touch fallback.

## Publish
1. Merge the portfolio-preview branch into master.
2. In GitHub repository Settings → Pages → Build and deployment → Source, select **GitHub Actions**. The workflow at .github/workflows/pages.yml will deploy the site.
3. Preview at https://YoungjoaoLee.github.io/LL/ once Pages reports successful deployment.
4. Only after verifying images and works, configure onlee.online in Pages; avoid changing WordPress DNS until verified.

## Important limits
- Images currently point to the source WordPress staging domain; they may fail or expire. Originals need to be copied into an assets directory (with permission and available source files) before independent launch.
- Links to individual works are placeholders until their pages are migrated.
- The connected GitHub integration can edit repository files but does not expose a GitHub Pages settings action.
- Do not use a custom domain or promote as finished until visual checks pass.
