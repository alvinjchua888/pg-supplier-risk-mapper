# P&G Sub-Tier Supplier Risk Mapper

Interactive multi-tier supply chain dependency graph, Single-Point-of-Failure (SPOF) analyzer, geopolitical concentration (HHI) dashboard, Certification Vault, and multimodal AI compliance document extraction workbench—piloted on an 8-brand Procter & Gamble (P&G) CPG portfolio (\$688M across **Tide PODS**, **Gillette Fusion5**, **Pampers Swaddlers**, **Olay Regenerist**, **Head & Shoulders**, **Dawn Platinum**, **Bounty**, and **Oral-B**).

## Key Capabilities

- **4-Tier Dependency Graph & What-If Simulator:** Trace material lineage across 19 Tier-1/2/3 facilities and 8 P&G hero SKUs. Simulate single-facility or regional disruptions (e.g., *Pasir Gudang Oleochemicals*, *Solingen Precision Blades*, *Osaka Peptide BioLab*, *Malacca Strait Hub*) with instant Revenue-at-Risk calculation and backup failover modeling.
- **Four Risk Lenses:** Toggle live graph overlays between **SPOF Bottlenecks**, **Geo & Water Stress**, **Certification Health**, and **Evidence Confidence**.
- **Multimodal AI Compliance Extraction:** Upload real compliance PDFs/text (RSPO MB, ISCC PLUS, ISO 22716 GMP, ISO 13485, FSC CoC, COA) or trigger pilot qualification presets, review trigram entity resolution against canonical Open Supply Hub IDs, and commit renewals directly to the live graph.
- **Regional Concentration (HHI) & Bottleneck Register:** Compare apparent Tier-1 plant footprint against hidden Tier-2/3 convergence.
- **Certification Vault & Per-Facility Mitigation Notes:** Track expiring certificates, downstream product claims at risk, and owner-scoped analyst action items.

## Local Development

```bash
npm install
npm run build
GEMINI_API_KEY=<your-gemini-key> npm start
```

> Without `GEMINI_API_KEY`, the server automatically uses its built-in structured compliance parser so all upload and preset workflows remain functional.

### Enabling Live Multimodal PDF Extraction on Cloud Run

On a standard billed Google Cloud project, store your Gemini API key in **Cloud Secret Manager** and mount it securely via `--update-secrets`:

```bash
printf '%s' "<YOUR_GEMINI_API_KEY>" | gcloud secrets create gemini-api-key --data-file=-
gcloud run services update pg-supplier-risk-mapper \
  --region=asia-east1 \
  --update-secrets=GEMINI_API_KEY=gemini-api-key:latest
```

### Optional Local PostgreSQL + PostGIS Schema

The relational + recursive CTE (`WITH RECURSIVE`) PostgreSQL migrations and expanded P&G seed dataset are included in [`sql/migrations/`](sql/migrations/):

```bash
docker compose up -d
```
