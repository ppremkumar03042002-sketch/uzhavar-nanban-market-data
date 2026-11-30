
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
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
}

session = requests.Session()
session.headers.update(HEADERS)


def get_soup(url):
    response = session.get(url, timeout=40)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


def numbers(value):
    value = value.replace(",", "")
    return [
        float(x)
        for x in re.findall(r"\d+(?:\.\d+)?", value)
    ]


def fetch_oddanchatram():
    print("Fetching Oddanchatram...")

    home = get_soup(ODC_HOME)
    articles = []

    for link in home.find_all("a", href=True):
        url = urljoin(ODC_HOME, link["href"])

        if "oddanchatram-vegetable-market-price-rate" not in url:
            continue

        match = re.search(
            r"([A-Za-z]+-\d{1,2}-\d{4})",
            url
        )

        if match:
            try:
                date = datetime.strptime(
                    match.group(1), "%B-%d-%Y"
                ).date()

                articles.append((date, url))

            except ValueError:
                pass

    if not articles:
        raise RuntimeError("Oddanchatram article not found.")

    market_date, article_url = max(
        articles, key=lambda item: item[0]
    )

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

            values = numbers(rate)

            if not name or not values:
                continue

            if name.lower() in ["product", "vegetable"]:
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
        raise RuntimeError("No Oddanchatram prices found.")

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
    print("Fetching Trichy...")

    soup = get_soup(TRICHY_URL)

    page_text = soup.get_text(" ", strip=True)

    date_match = re.search(
        r"(\d{1,2})/([A-Za-z]{3})/(\d{4})",
        page_text
    )

    if not date_match:
        raise RuntimeError("Trichy market date not found.")

    market_date = datetime.strptime(
        date_match.group(0), "%d/%b/%Y"
    ).date()

    prices = []

    for table in soup.find_all("table"):
        for row in table.find_all("tr"):
            cells = row.find_all(["td", "th"])

            # Trichy page has an image column before vegetable name.
            if len(cells) >= 5:
                name = cells[1].get_text(" ", strip=True)
                main_text = cells[2].get_text(" ", strip=True)
                retail_text = cells[3].get_text(" ", strip=True)
                unit = cells[4].get_text(" ", strip=True)

            elif len(cells) == 4:
                name = cells[0].get_text(" ", strip=True)
                main_text = cells[1].get_text(" ", strip=True)
                retail_text = cells[2].get_text(" ", strip=True)
                unit = cells[3].get_text(" ", strip=True)

            else:
                continue

            main_values = numbers(main_text)
            retail_values = numbers(retail_text)

            if not name or not main_values:
                continue

            if name.lower() in ["vegetable", "product"]:
                continue

            main_price = main_values[0]

            prices.append({
                "commodity": name,
                "unit": unit,
                "market_price_min": main_price,
                "market_price_max": main_price,
                "wholesale_min": None,
                "wholesale_max": None,
                "retail_min": (
                    retail_values[0] if retail_values else None
                ),
                "retail_max": (
                    retail_values[1]
                    if len(retail_values) > 1
                    else (
                        retail_values[0] if retail_values else None
                    )
                )
            })

    if not prices:
        raise RuntimeError(
            "No Trichy prices found. Check the source page format."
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

    with open(
        OUTPUT_FILE, "w", encoding="utf-8"
    ) as file:
        json.dump(
            data,
            file,
            ensure_ascii=False,
            indent=2
        )

    print("Both markets saved successfully.")

    for market in data["markets"]:
        print(
            market["market"],
            "date:", market["market_date"],
            "items:", len(market["prices"])
        )


if __name__ == "__main__":
    main()
