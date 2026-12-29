# UTOPIA

A 3D city of 10,000 simulated residents. Follow individuals and their friends through a change in wages and food access. Compare 120 days of decisions in three versions of one city.

[Complete project](https://github.com/Maitham16/UTOPIA/archive/refs/heads/main.zip) · [Coding starter](https://github.com/Maitham16/UTOPIA/archive/refs/tags/starter.zip)

## Run

Extract the complete project and open index.html in a modern browser with WebGL 2. Wait for the three histories to be computed. The app runs entirely on your machine, with no hosted AI service, account or API key. The starter includes the interface, styles and local Three.js build for following the coding film.

For command-line checks use Node.js 20 or newer from the complete project directory.

    node check.js 30
    node check.js 31
    node --test tests.cjs

## Try a replay

1. Set the day to 30. Resident 1689 is a cook in Birch working in Station. Try the Home and Destination cameras. Drag to orbit and scroll to zoom.
2. Advance one day. Compare Paid with No money and inspect the food ledger. What paid for the difference between meals produced and meals eaten?
3. Choose No money and First shortage. Inspect friend 7543 and their hunger recall. Return to resident 1689, then advance one day. The cook chooses to help in West Pier. Two people may offer help to the same friend, so plans and completed gifts can differ.
4. Switch on Hunger map. Compare the three histories on day 120. The graph shows daily missed dinners. The cumulative total counts meals, so one resident may appear several times.
5. Export the daily CSV for all three histories. New city advances the seed. Reset restores city 17.

## Inside the city

Each neighborhood has 625 residents. In city.js each one has a fixed job, home, workplace, two directed social ties, a personal drive to contribute, savings, pantry, energy, social need and a decaying memory of missed meals. Each morning the resident scores work, rest, a visit and an offer of help. The agent chooses the highest score with seeded variation. No trained network is used.

Paid pays four coins per shift and charges two per meal. No money removes savings, pay and food prices on day 31. Notices makes the same change and adds a work incentive equal to 1.9 times the previous fraction of residents missing dinner in the workplace district. It is an explicit rule, not a discovery by the residents.

Growers supply six portions, cooks can prepare six meals, couriers can relocate nine surplus meals and carers improve local energy recovery. Gifts happen before the kitchen queue. Anyone with fewer than two meals can refill to three subject to stock and budget. Service order is shuffled each day. Residents eat at most one meal per day. Each kitchen can store 920 prepared meals and 1,700 ingredients. An accounting check runs every day.

In skyline.js one colored marker represents one resident at their chosen destination. Street locations and arcs between districts are illustrative. Select a district to inspect its first address. The controls and CSV export are in studio.js.

## City 17

| History | Workers on day 31 | First missed dinners | Cumulative missed dinners through day 120 |
| --- | ---: | ---: | ---: |
| Paid | 6,499 | None | 0 |
| No money | 134 | Day 33 | 182,816 |
| Notices | 134 | Day 33 | 128,732 |

The model changes the reward for work and the cost of meals together. The results depend on the chosen rules. Prices and jobs are fixed. There is no migration or mortality. This is a fictional experiment and cannot predict how a real city would respond.

## License

MIT. Three.js retains its own MIT notice in assets/THREE-LICENSE.txt.
