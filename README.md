# BestFits

AI-powered virtual try-on web app. Upload a photo and a garment image, and see how it looks on you — or browse the gallery, generate a tailor-ready sketch, and subscribe to a plan.

## Features

- **Virtual try-on** — AI-powered garment fitting via [OOTDiffusion](https://huggingface.co/spaces/levihsu/OOTDiffusion)
- **Gallery** — browse garments with search and category filters, send any piece straight to the try-on page
- **Sketch tool** — converts any garment photo into a clean technical line sketch, ready to hand to a tailor
- **Subscription page** — pricing tiers with monthly/yearly billing and USD/NGN currency toggle
- **Payment modal** — checkout UI preview (not yet wired to a real payment provider)

## Project structure

```
├── index.html            Home page
├── gallery.html          Garment gallery
├── try-on.html           Virtual try-on page
├── subsctription.html    Pricing page
├── style.css             Shared styles for all pages
├── nav.js                Mobile nav menu + footer year
├── script.js             Try-on page logic (uploads, previews, AI calls)
├── gallery.js             Gallery data, search/filter, and garment cards
├── pricing.js             Monthly/yearly + currency toggle logic
├── payment.js             Payment modal UI logic
├── try-on.py              Flask backend — AI try-on + sketch endpoints
└── Images/                Static image assets
```

## Running locally

**Front end:**
Open the project folder in VS Code and use the Live Server extension (or any static file server) to serve the HTML files.

**Backend:**
```bash
pip install flask flask-cors pillow numpy gradio_client
python try-on.py
```
This starts the Flask server at `http://127.0.0.1:5000`. Both the front end and backend need to be running at the same time for the try-on and sketch features to work.

## Notes

- The AI try-on feature calls a public Hugging Face Space and can be slow or occasionally unavailable — it automatically falls back to a basic image overlay if the AI call fails.
- Payments are currently a UI-only preview; no real payment provider is connected yet.