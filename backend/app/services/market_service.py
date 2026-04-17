import requests
import os

FINNHUB_API_KEY = os.getenv("FINNHUB_API_KEY", "DEMO_KEY")

class MarketService:
    @staticmethod
    def get_current_price(symbol):
        """
        Obtiene el precio actual de una acción usando Finnhub.
        """
        url = f"https://finnhub.io/api/v1/quote?symbol={symbol}&token={FINNHUB_API_KEY}"
        try:
            response = requests.get(url)
            data = response.json()
            if 'c' in data:
                return data['c'] # 'c' es Current price en Finnhub
            return None
        except Exception as e:
            print(f"Error fetching data from Finnhub: {e}")
            return None
