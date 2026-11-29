
import json
import re
from datetime import datetime, timezone
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://oddanchatram.in/"
OUTPUT_FILE = "market-prices.json"

headers = {
    "User-Agent": "UzhavarNanbanMarketUpdater/1.0"
}

response = requests.get(BASE_URL, headers=headers, timeout=30)
response.raise_for_status()

home = BeautifulSoup(response.text, "html.parser")

# Find the latest dated Oddanchatram price article.
article_link = None

# Find the latest dated Oddanchatram price article.
article_link = None

for link in home.find_all("a", href=True):
    href = link["href"]

    if "oddanchatram-vegetable-market-price-rate" in href:
        article_link = urljoin(BASE_URL, href)
        break

if not article_link:
    raise RuntimeError(
        "No dated Oddanchatram price article link found on homepage."
    )

print("Found latest price article:", article_link)

for heading in home.find_all(["h1", "h2", "h3"]):
    link = heading.find("a", href=True)
    if link and "oddanchatram-vegetable-market-price-rate" in link["href"]:
        article_link = urljoin(BASE_URL, link["href"])
        break

if not article_link:
    raise RuntimeError("Latest Oddanchatram price article was not found.")

article_response = requests.get(
    article_link, headers=headers, timeout=30
)
article_response.raise_for_status()

soup = BeautifulSoup(article_response.text, "html.parser")

title = soup.find(["h1", "h2"])
title_text = title.get_text(" ", strip=True) if title else ""

date_match = re.search(
    r"([A-Za-z]+ \d{1,2}, \d{4})", title_text
)

if not date_match:
    raise RuntimeError("Could not identify the market price date.")

market_date = datetime.strptime(
    date_match.group(1), "%B %d, %Y"
).date().isoformat()

prices = []

for table in soup.find_all("table"):
    for row in table.find_all("tr"):
        cells = row.find_all(["td", "th"])

        if len(cells) < 3:
            continue

        name = cells[0].get_text(" ", strip=True)
        unit = cells[1].get_text(" ", strip=True)
        rate = cells[2].get_text(" ", strip=True)

        numbers = re.findall(r"\d+(?:\.\d+)?", rate)

        if len(numbers) < 2:
            continue

        prices.append({
            "vegetable": name,
            "unit": unit,
            "market_price_min": float(numbers[0]),
            "market_price_max": float(numbers[1]),
            "wholesale_price": None,
            "retail_price": None
        })

if not prices:
    raise RuntimeError("No vegetable prices found. Check the source page format.")

data = {
    "market": "Oddanchatram",
    "market_date": market_date,
    "last_fetched_utc": datetime.now(timezone.utc).isoformat(),
    "source": article_link,
    "price_type": "Published market rate; wholesale/retail classification not confirmed",
    "prices": prices
}

with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
    json.dump(data, file, ensure_ascii=False, indent=2)

print(f"Saved {len(prices)} prices for {market_date}")
