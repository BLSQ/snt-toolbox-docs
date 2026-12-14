<!-- Generated from the Claude Doc "SNT Toolbox documentation", tab "OpenHEXA: data and analysis". Do not edit here. -->

# OpenHEXA: data and analysis

This step happens in OpenHEXA: getting routine and global data in, checking and cleaning data, and computing relevant SNT indicators.

## Introduction

Before a national malaria programme can compare intervention scenarios, it needs reliable indicators for every subnational area of the country. In the SNT Toolbox, this preparation step runs on [OpenHEXA](https://openhexa.org), Bluesquare's open-source data platform. The result is a set of **data layers**: tables of indicators such as malaria incidence, reporting completeness, seasonality and access to care, with one value per administrative area (and per year), together with plots and reports that explain how each was produced.

The work is organised in **pipelines**, each with one clear task. Some bring data in: routine malaria data from the country's HMIS or NMDR, and global sources such as rainfall (ERA5), population (WorldPop), MAP malaria and intervention indicators (Malaria Atlas Project) and household surveys (DHS). Others check and clean that data, and the rest compute the SNT indicators. Each pipeline saves its results as a versioned **dataset** in the country's OpenHEXA workspace, and the next pipeline reads from there.

Together, the pipelines form a **workflow**: each one writes its output to a dataset, and the next one reads its input from that dataset. The extraction pipeline writes the raw DHIS2 extracts; the formatting pipeline reads them and writes the standard SNT tables; the cleaning and indicator pipelines read those in turn and write the data layers. Point 7 describes the order in which they run.

Every dataset, file, and column is described in the **data dictionary** (link to be added).

The analysis is done at one administrative level chosen for the country, referred to as **ADM2** in this documentation (the common name for the second administrative level), even when the country's unit sits at another level. Depending on the country, ADM2 may be a district, a health zone or another unit. The finished data layers are read directly by the [SNT Explorer](https://www.snt-toolbox.org/snt-explorer/), where the programme explores results and builds scenarios.

The sections below follow the order of the work: preparing the inputs and the country configuration, extracting, checking and cleaning the data, computing indicators, and making the results available in the SNT Explorer and the NMDR.

<!-- Not synced: embedded content "data flow in OpenHEXA · 6 steps" (see the Claude Doc). -->

Each step saves a dataset in the country's OpenHEXA workspace, and the next step reads from there.

## The input data: what is needed and in what form

The core input is the country's **routine malaria data**, reported monthly by health facilities. Most of the other inputs either describe where those facilities sit, or add information that routine reporting cannot provide.

| Input | What it is | Source |
| --- | --- | --- |
| Routine data | Monthly counts per health facility: suspected, tested and confirmed cases, presumed cases, treatments, severe cases, deaths | DHIS2 or the NMDR |
| Health pyramid | The list of health facilities and the administrative areas they belong to | DHIS2 or the NMDR |
| Boundaries | The outline of each administrative area, used for maps and to aggregate global data | DHIS2, or supplied by the programme |
| Reporting data | How many facilities were expected to report each month, and how many did | DHIS2 or the NMDR |
| Population | Total population per ADM2 and year, optionally broken down by group (for example children under 5, pregnant women) | DHIS2, WorldPop, or a file supplied by the programme |
| Surveys | Household survey indicators such as care-seeking and prevalence | DHS survey files |
| Global layers | Rainfall, malaria prevalence and intervention coverage estimates | ERA5 (Copernicus), Malaria Atlas Project |

Routine data are extracted directly from the country's DHIS2 through its API, so no file preparation is needed for that part. Global layers are downloaded automatically and summarised for each ADM2, using the boundaries. Because of that, the boundaries must be prepared before any of the global data.

When a country prefers its own figures, some inputs can be uploaded as files instead. The main example is population: the programme fills in a template with one row per ADM2 and year, and uploads it. A list of health facility locations can also be uploaded for the access-to-care analysis. Uploaded files are checked against the health pyramid, so the names and codes of the administrative areas must match those in DHIS2.

All results are saved in two formats: Parquet (`.parquet`), which the pipelines and the SNT Explorer read, and a CSV (`.csv`) copy that can be opened in a spreadsheet.
