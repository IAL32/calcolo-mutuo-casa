# Calcolo Mutuo Casa

Stima la rata del mutuo e tutti i costi per acquistare casa in Italia (imposte di registro, ipotecaria e catastale, IVA, imposta sostitutiva, notaio, agenzia, broker). Online su https://mutuo.adct.it.

È una **stima indicativa**: aliquote e costi sono valori di riferimento definiti in [`src/lib/finance.ts`](src/lib/finance.ts) (con la data dell'ultima revisione), e notaio e banca possono applicare importi diversi.

## Funzionalità

- Rata mensile e piano di ammortamento (raggruppato per anno, con dettaglio mensile, esportabile in CSV).
- Costi di compravendita e di mutuo, con totale complessivo.
- I dati inseriti restano salvati nel browser; con "Copia link con i miei dati" puoi condividere uno scenario (i dati stanno nel link, dopo `#`, e non vengono inviati a nessun server).

## Sviluppo

Serve Node.js 22 (vedi `.node-version`).

```bash
npm install
npm run dev       # server di sviluppo
npm test          # test (Vitest)
npm run check     # type check (svelte-check)
npm run lint      # formattazione (oxfmt) + lint (oxlint)
npm run format    # formatta il codice
npm run build     # build statica in build/
```

Stack: [SvelteKit](https://svelte.dev/docs/kit) con `adapter-static`, Svelte 5, TypeScript, Bootstrap ([sveltestrap](https://sveltestrap.js.org)), [oxlint](https://oxc.rs) e oxfmt.

## Deploy

Ogni push su `main` esegue il workflow `.github/workflows/deploy.yml`, che compila il sito e lo pubblica sul branch `gh-pages` (GitHub Pages, dominio `mutuo.adct.it` da `static/CNAME`).

### Docker

```bash
docker compose up --build   # http://localhost:9925
```

L'immagine compila il sito e lo serve con nginx.

## Licenza

Vedi [LICENSE](LICENSE).
