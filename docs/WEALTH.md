# Wealth · Net asset value

**Wealth** (sidebar, under Wallet) values everything your linked pilots own at Jita prices and keeps one history point per day. The headline also appears as a **Net Asset Value** card on Overview, with the change since the last saved day and a link to Wealth. Pilots can hide the page (and the card) from **Settings → My Characters**.

## What is counted

| Component | Source | Valued at |
| --- | --- | --- |
| Wallets | Wallet snapshot | ISK balance |
| Items | Asset snapshot | Jita buy |
| Ships and fits | Assembled hulls plus fitted modules, drones and fighters | Jita buy |
| On sale | Open sell orders (Market snapshot) | Jita buy of the remaining units |
| Buy-order escrow | Open buy orders | Escrowed ISK |
| In contracts | Goods in open item-exchange and auction contracts your pilot issued; collateral on courier contracts your pilot accepted and is hauling | Jita buy / ISK |
| In production | Manufacturing jobs in progress | Jita buy of the output |

## Rules

- The unit price is the best Jita 4-4 buy order, never above the best Jita 4-4 sell order, with no hauling charge. The sell price is shown only as upside.
- Blueprints and copies, PLEX, skill injectors and extractors, Multiple Pilot Training certificates and Daily Alpha items are left out.
- High-value stacks (10M ISK or more) are capped at 10% of the last 30 days of The Forge volume. The rest is shown as **too thin to sell fast** and left out of the headline.
- Implants plugged into clones cannot be sold, so they are shown beside the total.
- Items without any Jita buy order are listed as unpriced.
- Goods inside your own outstanding courier contracts are not counted, because EveTools does not read courier contract items.

## Data and refresh

The page uses saved snapshots only, so pilots must have synced assets and wallet. Market orders, contracts, industry and clones are added when those snapshots exist; hiding the Market or Industry page pauses those syncs, and a failed sync is reported with the previous data retained. Prices come from the same Jita 4-4 order-book reader used by Planetary Industry and Buyback quotes, and Forge market history comes through the shared public ESI cache. A valuation is reused for 15 minutes or until a pilot sync saves newer data; **Refresh now** recalculates at once.

A daily history point is saved only when every pilot has assets and wallet data and every price read succeeded, so a partial read never draws a false dip. Inspecting another account does not write history, and the page is hidden during recruitment inspection.
