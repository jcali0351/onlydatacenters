# Manufacturing map locations

The 188 plant records share 171 map points. Coordinates represent the locality in a manufacturer’s documentation. A point cannot identify a building, parcel or production line. Facilities sharing a locality use the same coordinates.

Coordinates adapted from [GeoNames](https://www.geonames.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the two credit links in `locations.json` visible on the map. Each point’s `source` links to its GeoNames record. The plant seed separately links to the manufacturer’s documentation.

## How to update the points

1. Download [GeoNames data](https://download.geonames.org/export/dump/) for offline use. The first edition uses the 2026-12-30 export. Use `cities500.zip`, `admin1CodesASCII.txt` and `admin2Codes.txt` for the initial lookup. For smaller places and administrative boundaries, use the country ZIP named for the ISO alpha-2 code.
2. Match the country and locality. Compare the state, county, aliases and the source's own description. Check ambiguous names against the maker’s published locations before selecting a record.
3. Copy the representative latitude and longitude, rounded to three decimal places. Tag populated places as `city`, including towns and villages. Use `region` for administrative areas and islands. The precision tag describes the geographic match, independent of the number of decimal places.
4. Check coverage with `python -m pytest -q intelligence/wave13/test_locations.py`. Verify new source links and credits when refreshing the data.

## Decisions behind ambiguous matches

- [Hitachi Energy](https://www.hitachienergy.com/us/en/news-and-events/press-releases/2025/04/hitachi-energy-boosts-pennsylvania-investments-to-more-than-70-million) places Mount Pleasant in Westmoreland County, Pennsylvania.
- [Airedale](https://www.airedale.com/us/2022/05/26/full-scale-production-commences-at-airedale-chiller-plant-in-rockbridge-virginia/) identifies Rockbridge in Virginia. The map uses the county point.
- [Geoclima](https://www.geoclima.com/group/) places Ronchi in Ronchi dei Legionari and Bowin in Si Racha, Chon Buri. Bo Win uses the subdistrict point.
- [Cummins](https://www.cummins.com/en-in/en/in/company/india-office-plant-locations) names Ranjangaon Ganapati in Pune district. The GeoNames record spells it Ranjangaon Ganpati.
- Vertiv identifies [Chakan near Pune](https://www.vertiv.com/en-emea/about/news-and-events/news-releases/vertiv-opens-new-manufacturing-and-facility-and-test-lab-in-india-to-support-global-and-regional-thermal-management-demands/) and [Nové Mesto nad Váhom](https://www.vertiv.com/fr-emea/about/news-and-events/corporate-news/2026/vertiv-strengthens-emea-power-and-cooling-manufacturing-capacity-to-help-customers-reduce-time-to-token-and-accelerate-ai-deployment/).

Of the 188 records, 181 have locality points. The seven regional matches are Henrico, Prince George and Rockbridge counties in Virginia, the municipality of Lahnau, the Bo Win subdistrict, Little Island in County Cork and the state of Johor. None uses a country fallback.
