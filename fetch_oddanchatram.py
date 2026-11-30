
import json
import re
from datetime import datetime, timezone
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

OUTPUT_FILE = "market-prices.json"

ODC_HOME = "https://oddanchatram.in/"
TRICHY_URL = "https://vegetablemarketprice.com/market/tiruchirappalli/today"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
}

session = requests.Session()
session.headers.update(HEADERS)


def get_soup(url):
    response = session.get(url, timeout=40)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


def get_numbers(value):
    value = value.replace(",", "")
    return [
        float(number)
        for number in re.findall(r"\d+(?:\.\d+)?", value)
    ]


def fetch_oddanchatram():
    print("Fetching Oddanchatram prices...")

    home = get_soup(ODC_HOME)
    articles = {}

    for link in home.find_all("a", href=True):
        url = urljoin(ODC_HOME, link["href"])

        match = re.search(
            r"oddanchatram-vegetable-market-price-rate-"
            r"([a-z]+-\d{1,2}-\d{4})",
            url,
            re.IGNORECASE
        )

        if not match:
            continue

        try:
            article_date = datetime.strptime(
                match.group(1).title(),
                "%B-%d-%Y"
            ).date()

            articles[url] = article_date

        except ValueError:
            continue

    if not articles:
        raise RuntimeError(
            "No dated Oddanchatram article link found on homepage."
        )

    article_url = max(
        articles,
        key=lambda url: articles[url]
    )
    market_date = articles[article_url]

    print("Oddanchatram article:", article_url)
    print("Oddanchatram date:", market_date)

    soup = get_soup(article_url)
    prices = []

    for table in soup.find_all("table"):
        for row in table.find_all("tr"):
            cells = row.find_all(["td", "th"])

            if len(cells) < 3:
                continue

            name = cells[0].get_text(" ", strip=True)
            unit = cells[1].get_text(" ", strip=True)
            rate = cells[2].get_text(" ", strip=True)

            values = get_numbers(rate)

            if not name or not values:
                continue

            if name.lower() in ("product", "vegetable"):
                continue

            prices.append({
                "commodity": name,
                "unit": unit,
                "market_price_min": values[0],
                "market_price_max": (
                    values[1] if len(values) > 1 else values[0]
                ),
                "wholesale_min": None,
                "wholesale_max": None,
                "retail_min": None,
                "retail_max": None
            })

    if not prices:
        raise RuntimeError(
            "Oddanchatram page loaded, but no table prices were extracted."
        )

    print("Oddanchatram items:", len(prices))

    return {
        "market": "Oddanchatram",
        "district": "Dindigul",
        "market_date": market_date.isoformat(),
        "source": article_url,
        "price_type": "Published market rate",
        "prices": prices
    }


def fetch_trichy():
    print("Fetching Trichy prices...")

    soup = get_soup(TRICHY_URL)
    page_text = soup.get_text(" ", strip=True)

    date_match = re.search(
        r"\b(\d{1,2}/[A-Za-z]{3}/\d{4})\b",
        page_text
    )

    if not date_match:
        raise RuntimeError(
            "Could not find Trichy date in page text."
        )

    market_date = datetime.strptime(
        date_match.group(1),
        "%d/%b/%Y"
    ).date()

    prices = []

    for table in soup.find_all("table"):
        for row in table.find_all("tr"):
            cells = row.find_all(["td", "th"])

            if len(cells) >= 5:
                # Image | Vegetable | Price | Retail Price | Units
                name = cells[1].get_text(" ", strip=True)
                main_text = cells[2].get_text(" ", strip=True)
                retail_text = cells[3].get_text(" ", strip=True)
                unit = cells[4].get_text(" ", strip=True)

            elif len(cells) == 4:
                # Vegetable | Price | Retail Price | Units
                name = cells[0].get_text(" ", strip=True)
                main_text = cells[1].get_text(" ", strip=True)
                retail_text = cells[2].get_text(" ", strip=True)
                unit = cells[3].get_text(" ", strip=True)

            else:
                continue

            main_values = get_numbers(main_text)
            retail_values = get_numbers(retail_text)

            if not name or not main_values:
                continue

            if name.lower() in ("vegetable", "product"):
                continue

            retail_min = (
                retail_values[0] if retail_values else None
            )
            retail_max = (
                retail_values[1]
                if len(retail_values) > 1
                else retail_min
            )

            prices.append({
                "commodity": name,
                "unit": unit,
                "market_price_min": main_values[0],
                "market_price_max": main_values[0],
                "wholesale_min": None,
                "wholesale_max": None,
                "retail_min": retail_min,
                "retail_max": retail_max
            })

    if not prices:
        raise RuntimeError(
            "Trichy page loaded, but no table prices were extracted."
        )

    print("Trichy items:", len(prices))

    return {
        "market": "Tiruchirappalli",
        "district": "Tiruchirappalli",
        "market_date": market_date.isoformat(),
        "source": TRICHY_URL,
        "price_type": "Published Price and Retail Price",
        "prices": prices
    }


def main():
    print("Starting Uzhavar Nanban market update...")

    # Both sources must work before the JSON file is replaced.
    oddanchatram = fetch_oddanchatram()
    trichy = fetch_trichy()

    data = {
        "last_updated": datetime.now(
            timezone.utc
        ).isoformat(),
        "currency": "INR",
        "markets": [
            oddanchatram,
            trichy
        ]
    }

    for market in data["markets"]:
        if not market["prices"]:
            raise RuntimeError(
                market["market"] + " has no prices."
            )

    with open(
        OUTPUT_FILE,
        "w",
        encoding="utf-8"
    ) as file:
        json.dump(
            data,
            file,
            ensure_ascii=False,
            indent=2
        )

    print("\nSUCCESS: Both market lists saved.")

    for market in data["markets"]:
        print(
            market["market"],
            "| Date:", market["market_date"],
            "| Items:", len(market["prices"])
        )


if __name__ == "__main__":
    main()
