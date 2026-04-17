from flask import Blueprint, jsonify
import yfinance as yf
import pandas as pd
import math
import time

market_bp = Blueprint('market', __name__)

REAL_STOCKS = [
    "AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "META", "TSLA", "BRK-B", "UNH", "JNJ",
    "JPM", "V", "PG", "MA", "HD", "CVX", "MRK", "ABBV", "PEP", "KO",
    "PFE", "BAC", "COST", "TMO", "AVGO", "MCD", "WMT", "NKE", "DHR", "DIS",
    "TXN", "VZ", "NEE", "ADBE", "CRM", "AMD", "CMCSA", "PNC", "INTC", "CSCO"
]

REAL_CRYPTOS = [
    "BTC-USD", "ETH-USD", "USDT-USD", "BNB-USD", "SOL-USD", "XRP-USD", "USDC-USD", "ADA-USD", "AVAX-USD", "DOGE-USD",
    "TRX-USD", "DOT-USD", "LINK-USD", "MATIC-USD", "SHIB-USD"
]

REAL_ETFS = [
    "SPY", "QQQ", "VTI", "VOO", "IVV", "VUG", "IWM", "VEA", "ARKK", "DIA"
]

ALL_TICKERS = REAL_STOCKS + REAL_CRYPTOS + REAL_ETFS

# Sistema de Caché en memoria para no saturar la API de Yahoo (5 minutos)
cache = {
    "timestamp": 0,
    "data": None
}

def clean_crypto_name(ticker):
    return ticker.replace("-USD", "")

@market_bp.route('/assets', methods=['GET'])
def get_all_assets():
    # Retornar desde el caché si los datos tienen menos de 5 minutos
    if time.time() - cache["timestamp"] < 300 and cache["data"]:
        return jsonify({"status": "success", "data": cache["data"]})

    try:
        # Descargar 1 año de datos reales diariamente
        df = yf.download(" ".join(ALL_TICKERS), period="1y", interval="1d", progress=False)
        
        if df.empty:
            return jsonify({"status": "error", "message": "No data from Yahoo Finance"}), 500

        # yfinance devuelve MultiIndex si hay multiples tickers (e.g. ('Close', 'AAPL'))
        closes = df['Close'].ffill().bfill()
        volumes = df['Volume'].fillna(0)

        payload = {"Acciones": [], "ETF": [], "Cripto": []}

        for ticker in ALL_TICKERS:
            if ticker not in closes.columns:
                continue

            ticker_closes = closes[ticker].tolist()
            ticker_volumes = volumes[ticker].tolist()

            if not ticker_closes or math.isnan(ticker_closes[-1]):
                continue

            current_price = round(float(ticker_closes[-1]), 4)
            # Find the first price that is different from current price or 5 days ago to ensure a change % exists
            prev_price = current_price
            if len(ticker_closes) > 1:
                prev_price = round(float(ticker_closes[-2]), 4)
                if prev_price == current_price and len(ticker_closes) > 2:
                    prev_price = round(float(ticker_closes[-3]), 4)

            if prev_price == 0:
                change_pct = 0.0
            else:
                change_pct = round(((current_price - prev_price) / prev_price) * 100, 2)


            # Extraer 12 puntos cronológicos para el gráfico rápido en la UI
            history = []
            step = max(1, len(ticker_closes) // 12)
            months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
            
            for i in range(12):
                idx = min(i * step, len(ticker_closes) - 1)
                history.append({
                    "name": months[i] if i < 11 else "Hoy",
                    "price": round(float(ticker_closes[idx]), 2),
                    "volume": int(ticker_volumes[idx])
                })
            
            history[-1]["price"] = round(current_price, 2)

            # Clasificación visual
            asset_type = "Acciones"
            name_suffix = "Inc."
            display_symbol = ticker

            if ticker in REAL_CRYPTOS:
                asset_type = "Cripto"
                name_suffix = "Network"
                display_symbol = clean_crypto_name(ticker)
            elif ticker in REAL_ETFS:
                asset_type = "ETF"
                name_suffix = "Fund"
            
            payload[asset_type].append({
                "symbol": display_symbol,
                "name": f"{display_symbol} {name_suffix}",
                "price": current_price,
                "change": change_pct,
                "history": history
            })

        # Almacenar en caché y retornar
        cache["data"] = payload
        cache["timestamp"] = time.time()

        return jsonify({"status": "success", "data": payload})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@market_bp.route('/history/<symbol>', methods=['GET'])
def get_asset_history(symbol):
    from flask import request
    time_range = request.args.get('range', '1Y')
    
    # Mapeo de periodos de TradingView a la API de Yahoo
    # 1D = 1 dia, 5 min. 1W = 5 dias, 1h. 1M = 1 mes, 1 dia. 1Y = 1 año, 1 dia.
    range_map = {
        '1D': {'period': '1d', 'interval': '5m'},
        '1W': {'period': '5d', 'interval': '1h'},
        '1M': {'period': '1mo', 'interval': '1d'},
        '1Y': {'period': '1y', 'interval': '1d'}
    }
    
    config = range_map.get(time_range, range_map['1Y'])
    real_symbol = symbol + "-USD" if symbol in [clean_crypto_name(c) for c in REAL_CRYPTOS] else symbol

    try:
        df = yf.download(real_symbol, period=config['period'], interval=config['interval'], progress=False)
        if df.empty:
            return jsonify({"status": "error", "message": "No data"}), 404
        
        # Aplanar MultiIndex de la nueva version de yfinance
        if isinstance(df.columns, pd.MultiIndex):
            df.columns = [c[0] for c in df.columns]
            
        # yfinance devuelve un Dataframe. Convertimos index (fecha) y 'Close'
        history = []
        for timestamp, row in df.iterrows():
            # Extraer los datos seguros contra formato NaN o nulo
            close_val = row.get('Close')
            vol_val = row.get('Volume', 0)
            
            # Saltamos esta fila si no hay precio
            if close_val is None or pd.isna(close_val):
                continue
                
            # Formatear la fecha según el rango (hora para 1D/1W, fecha para 1M/1Y)
            if time_range in ['1D', '1W']:
                date_str = timestamp.strftime('%d %b %H:%M')
            else:
                date_str = timestamp.strftime('%d %b')
                
            history.append({
                "name": date_str,
                "price": round(float(close_val), 2),
                "volume": int(vol_val) if not pd.isna(vol_val) else 0
            })
            
        return jsonify({"status": "success", "data": history})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500
