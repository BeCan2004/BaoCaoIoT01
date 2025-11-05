import network, time, json, ssl
from machine import Pin
import dht
from umqtt.simple import MQTTClient

WIFI_SSID = "Wokwi-GUEST"
WIFI_PASS = ""
BROKER    = "0b923ca3cbe94b9c92ec660e39a41149.s1.eu.hivemq.cloud"
TOPIC     = "home/room/dht22"
DHT_PIN   = 15
INTERVAL  = 1
PORT   = 8883

USER      = "user1234"
PASSWORD  = "Pass123456"

def connect_wifi():
    sta = network.WLAN(network.STA_IF)
    sta.active(True)
    sta.connect(WIFI_SSID, WIFI_PASS)
    while not sta.isconnected():
        time.sleep(0.2)
    print("WiFi connected:", sta.ifconfig()[0])

def main():
    connect_wifi()
    ssl_params = {
        "cert_reqs": ssl.CERT_NONE,
        "server_hostname": BROKER
    }
    client = MQTTClient(client_id="esp32-demo",
                        server=BROKER,
                        port=PORT,
                        user=USER,
                        password=PASSWORD,
                        ssl=True,
                        ssl_params=ssl_params)
    client.connect()
    sensor = dht.DHT22(Pin(DHT_PIN))

    while True:
        sensor.measure()
        data = {
            "temperature": sensor.temperature(),
            "humidity": sensor.humidity()
        }
        payload = json.dumps(data)
        client.publish(TOPIC, payload)
        print("Published:", payload)
        time.sleep(INTERVAL)

main()