from app import create_app, socketio

app = create_app()

if __name__ == '__main__':
    print("Iniciando el servidor de desarrollo FinovaTrade (MongoDB + WebSockets)...")
    # SocketIO reemplaza el app.run() tradicional
    socketio.run(app, debug=True, port=5000, allow_unsafe_werkzeug=True)
