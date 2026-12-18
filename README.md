2024 was the warmest year in the contiguous United States since records began in 1895: 55.5°F on average, 3.5°F above the 20th-century average. All ten of the warmest years have come since 2000, and 2025 was the fourth warmest. This dataset gives the average temperature of the contiguous US every month and year since 1895, and of each of the 50 states every year, from NOAA.

## What stands out

- **The ten warmest years are all from this century**: 2024, 2012, 2016, 2025, 2017, 2021, 2015, 2020, 2023 and 2006.
- **The last 30 years were 2.1°F warmer than the first 30**, 53.6°F against 51.5°F.
- **The Northeast has warmed most, the Southeast least.** Comparing the last 30 years with 1901-1930, Rhode Island, New Jersey, Maine, Connecticut and Massachusetts warmed by 3.2°F to 3.6°F; Alabama by 0.5°F and Mississippi by 0.7°F.
- **2024 set a record in 14 states** and tied the record in Maryland.

## Data

- `data/us-annual.csv`: contiguous US average temperature each year, 1895 to 2025, in °F and °C, and the difference from the 1901-2000 average (52.0°F).
- `data/us-monthly.csv`: the same for every month, from January 1895 to the latest month.
- `data/states-annual.csv`: each state's average temperature each year, in °F and °C, from 1895 (Alaska from 1925, Hawaii from 1991).
- `data/states-average.csv`: each state's 1991-2020 normal and how much its latest 30 years are warmer than 1901-1930 (48 contiguous states).

NOAA builds these averages from thousands of weather stations, adjusted for changes in instruments and station moves and interpolated onto a 5 km grid, then averaged over each state and the contiguous US. NOAA revises past values from time to time as the method improves.

## Source and licence

NOAA National Centers for Environmental Information (NCEI), [Climate at a Glance](https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/national/time-series): contiguous US and statewide average temperature, from the series CSV endpoints. The underlying database is the NOAA Monthly U.S. Climate Divisional Database (nClimDiv): Vose, R. S., Applequist, S., Squires, M., Durre, I., Menne, M. J., Williams, C. N., Jr., Fenimore, C., Gleason, K. and Arndt, D. (2014), NOAA National Climatic Data Center, [doi:10.7289/V5M32STR](https://doi.org/10.7289/V5M32STR). Please cite it, and credit NOAA NCEI.

Licence: NOAA's data are a work of the US federal government and so in the public domain (17 U.S.C. 105). NCEI's record for nClimDiv (archived in `archive/ncei-nclimdiv-metadata.html`) states no use restriction on the data, asks for the citation above and gives no warranty. This is DataHub's tidy copy; it is not an official NOAA product and NOAA does not endorse it.

## Upkeep

Updated monthly. A GitHub Actions job fetches the series on the 9th of each month, rebuilds the files, runs a data check (no empty, shrunken or reshaped files) and commits to the main branch if it passes. NOAA publishes the previous month's national value in the first days of the month, and each January a new complete year is added. If a number quoted here or in the chart moves, the job opens an issue for an agent to update the text.
