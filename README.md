# P&G Sub-Tier Supplier Risk Mapper

Interactive multi-tier supply chain dependency graph, Single-Point-of-Failure (SPOF) analyzer, geopolitical concentration (HHI) dashboard, Certification Vault, and AI compliance document extraction workbench—piloted on a Procter & Gamble (P&G) CPG portfolio (**Tide PODS**, **Pampers Swaddlers**, **Head & Shoulders**, **Bounty**, and **Oral-B**).

## Key Capabilities

- **4-Tier Dependency Graph & What-If Simulator:** Trace material lineage across Tier-3 feedstocks, Tier-2 chemical/polymer/fragrance/resin/pulp suppliers, Tier-1 P&G manufacturing plants, and finished SKUs. Simulate single-facility or regional disruptions with instant Revenue-at-Risk calculation and backup failover modeling.
- **Four Risk Lenses:** Toggle live graph overlays between **SPOF Bottlenecks**, **Geo & Water Stress**, **Certification Health**, and **AI Evidence Confidence**.
- **AI Compliance Document Extraction & Review Queue:** Upload compliance PDFs/text (RSPO MB, ISCC PLUS, ISO 22716 GMP, FSC CoC, COA) or trigger realistic pilot intake samples, review fuzzy facility entity resolution scores, and commit renewals directly to the live graph.
- **Regional Concentration (HHI) & Bottleneck Register:** Compare apparent Tier-1 geographic diversification against hidden Tier-2/3 convergence.
- **Certification Vault & Per-Facility Mitigation Notes:** Track expiring certificates, downstream eco-claims at risk, and analyst action items.

## Local Development

```bash
npm install
npm run build
npm start
```

### Optional Local PostgreSQL + PostGIS Schema

The complete relational + recursive CTE (`WITH RECURSIVE`) PostgreSQL migration and P&G seed dataset are included in [`sql/migrations/20261223003800_init_pg_pilot.sql`](sql/migrations/20261223003800_init_pg_pilot.sql):

```bash
docker compose up -d
```
