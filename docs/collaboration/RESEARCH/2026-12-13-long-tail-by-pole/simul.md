# simul · experimental reasons

4 candidates from [research branch](https://github.com/jasonwrinkle-source/FlexCapades/tree/chatterine/simul-long-tail-independent-2026-12-12). [Scope guide](README.md). Empty positions have no candidate in these files. Canonical reasons are excluded.

## Spatial discretization · xsi0014

### Structured Uniform Grids & Spectral Methods (1)

- I prefer a structured bulk grid when an embedded boundary can represent the irregular geometry. I can keep the regular mesh through most of the domain without assuming the boundary is rectangular.  
  hypothesis · [`R:xsi0014:structured-uniform-grids-spectral-methods#CWSI1`](https://github.com/jasonwrinkle-source/FlexCapades/blob/chatterine/simul-long-tail-independent-2026-12-12/docs/collaboration/RESEARCH/2026-12-12-chatterine-work-simul-independent-full.json)

## Error bars · xsi0022

### Honest (1)

- I want reported uncertainty to account for shared sources of error. If two inputs were measured with the same instrument, treating their uncertainties as independent can give readers the wrong coverage.  
  documented · [`R:xsi0022:honest#CWSI2`](https://github.com/jasonwrinkle-source/FlexCapades/blob/chatterine/simul-long-tail-independent-2026-12-12/docs/collaboration/RESEARCH/2026-12-12-chatterine-work-simul-independent-full.json)

## Scientific Data Formats, Provenance & Archival Longevity · xsi0073

### Full FAIR Provenance & Cloud-Native Analysis-Ready Data (1)

- I want the archive to show which input and software version produced each stage of a result. If two outputs disagree, I need to be able to trace where the workflows first diverged.  
  hypothesis · [`R:xsi0073:full-fair-provenance-cloud-native-data#CWSI3`](https://github.com/jasonwrinkle-source/FlexCapades/blob/chatterine/simul-long-tail-independent-2026-12-12/docs/collaboration/RESEARCH/2026-12-12-chatterine-work-simul-independent-full.json)

## Energy & Carbon Ethics of Exascale Computing · xsi0076

### Strict Compute Carbon Budgeting (1)

- For a large run with a flexible deadline, I want the electricity emissions budget to influence when it starts, even if the algorithm uses the same amount of energy at any hour.  
  hypothesis · [`R:xsi0076:strict-compute-carbon-budgeting#CWSI4`](https://github.com/jasonwrinkle-source/FlexCapades/blob/chatterine/simul-long-tail-independent-2026-12-12/docs/collaboration/RESEARCH/2026-12-12-chatterine-work-simul-independent-full.json)
