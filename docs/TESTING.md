# Testing

```bash
npm run typecheck
npm run lint
npm test          # unit tests: templating, stage rules, encryption, tokens, validation, roles, prompt set, directory URLs, template wording
npm run build
```

## Manual end-to-end checklist (run with Test Mode on)

1. Sign in, switch Demo Mode on and off; sample records appear and disappear.
2. Create a contact, add consent, prepare a review request; open the personal link in a private window.
3. On the portal: leave a rating, write feedback, open a platform link, submit a written testimonial with consent. Confirm each step in the request pipeline and notifications; confirm the stage stops at *Awaiting verification* until a review is verified.
4. Create a campaign for two contacts, send a preview, approve; email shows as *test* in Communication History.
5. Build a widget, open `/w/<key>` and check only approved testimonials with website consent appear.
6. Generate each report type; download PDF and CSV.
7. Integrations: save a wrong key, Test connection must show *Error*, never *Connected*.
8. Check every page at 390 px width for horizontal scrolling.
