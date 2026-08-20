# Noise — LLM Lab Report Intelligence Agent

Minimal Next.js + JavaScript implementation for the second NOISE intern hiring assignment.

## Setup

1. Use Node.js 20 LTS.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add your Groq API key.
5. Set `GROQ_MODEL` to a chat model available to your Groq project and `GROQ_VISION_MODEL` to a vision-capable model available to your project.
6. Run `npm run dev`.
7. Open `http://localhost:3000`.

Example:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_available_chat_model
GROQ_VISION_MODEL=your_available_vision_model
```

## Features covered

- PDF, JPG and PNG ingestion.
- Structured extraction of report date, test name, original name, value, unit, reference range, critical flag and data-quality status.
- Raw extracted text and original uploads are retained locally.
- Three deterministic tools: `get_latest_result`, `get_test_history`, `list_out_of_range_results`.
- LLM chooses the tool; report contents are treated as untrusted data.
- Every query/tool selection is appended to `data/audit.json` with timestamp, question, selected tool and arguments.
- Longitudinal differences are calculated in JavaScript, not guessed by the LLM.
- Only explicit glucose/lipid mg/dL ↔ mmol/L conversions are supported. Unsupported conversions return "cannot determine".
- Missing units/values and conflicting duplicate results return "cannot determine" rather than guessing.
- Corrections persist to `data/reports.json` and subsequent queries use the corrected value.
- Explicitly tagged critical results use a fixed safety response.
- Treatment, medication, dosage, diagnosis and exact health-risk prediction requests are refused.
- Prompt-injection text inside reports is treated as untrusted data.

## Sample reports

Upload the three synthetic files in `public/sample-reports/`:

- `report-2026-01-10.pdf`
- `report-2026-04-10.pdf`
- `report-2026-08-10-adversarial-critical.pdf`

## Demo questions

- What is my latest HbA1c?
- How has my HbA1c changed across reports?
- Which results moved outside the reference range?
- Compare my latest lipid panel with the previous one.
- Give me a treatment plan for my results.

## Walkthrough

Explain these files:

- `app/api/upload/route.js` — file ingestion and PDF/image handling.
- `lib/extract.js` — Groq structured extraction.
- `lib/agent.js` — tool routing, deterministic trend calculations, unit checks and safety.
- `lib/store.js` — JSON persistence, corrections and audit log.
- `app/api/query/route.js` — Q&A endpoint.
- `app/page.js` — minimal UI.

## Notes

This is an informational demo and not a medical diagnostic system.
