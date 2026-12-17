# Rebranding

The institute's name is used with permission. All branding comes from `brand.json`, and the pages use `{{placeholders}}` that are filled in at build time.

To switch to a different (e.g. fictional) organisation:

1. Edit `brand.json` (`name`, `short`, `tagline`, `city`).
2. Search for any remaining hard-coded mentions: `git grep -n "ILT\|Leadership and Technology"`. Review the docs and README.
3. Run `npm test`. It fails if any placeholder is left unreplaced.
4. Open a pull request. The pipeline re-runs every security gate before deployment.
