"""
Crea y activa la nueva campaña de TuSong Argentina (Tráfico Web -> https://tusong.vercel.app/landing/)
con segmentación estricta ABC1 (25-45 años), sin Audience Network y tope total de $6.200 ARS netos (~$9.920 con impuestos).
"""
import datetime
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

sys.stdout.reconfigure(encoding="utf-8")

AD_ACCOUNT_ID = "act_361995981"
PAGE_ID = "584160754786937"
POST_ID = "584160754786937_122183780510822317"
TARGET_URL = "https://tusong.vercel.app/landing/"
API_BASE = "https://graph.facebook.com/v21.0"


def load_token() -> str:
    env_path = os.path.join(os.path.dirname(__file__), ".env_meta")
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.strip().split("=", 1)
                if k == "USER_ACCESS_TOKEN":
                    return v.strip()
    raise RuntimeError("USER_ACCESS_TOKEN no encontrado en scripts/.env_meta")


def post_form(endpoint: str, token: str, payload: dict) -> dict:
    data = {"access_token": token}
    for k, v in payload.items():
        data[k] = json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else str(v)
    encoded = urllib.parse.urlencode(data).encode("utf-8")
    req = urllib.request.Request(f"{API_BASE}/{endpoint}", data=encoded, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} en {endpoint}: {body}") from exc


def main() -> None:
    token = load_token()

    # Tope de 72 horas con $6.200 ARS netos (~$9.920 ARS con ~60% impuestos argentinos)
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    end_utc = now_utc + datetime.timedelta(hours=72)
    end_iso = end_utc.strftime("%Y-%m-%dT%H:%M:%S+0000")

    print("1. Creando campaña OUTCOME_TRAFFIC (PAUSED primero por seguridad)...")
    campaign = post_form(
        f"{AD_ACCOUNT_ID}/campaigns",
        token,
        {
            "name": "[TuSong] Validacion AR - Web $14.750 (ABC1 25-45)",
            "objective": "OUTCOME_TRAFFIC",
            "status": "PAUSED",
            "buying_type": "AUCTION",
            "special_ad_categories": ["NONE"],
            "is_adset_budget_sharing_enabled": "false",
        },
    )
    campaign_id = campaign["id"]
    print("   Campaign ID:", campaign_id)

    targeting = {
        "geo_locations": {
            "countries": ["AR"],
            "location_types": ["home"],
        },
        "age_min": 25,
        "age_max": 45,
        "publisher_platforms": ["facebook", "instagram"],
        "facebook_positions": ["feed", "facebook_reels"],
        "instagram_positions": ["stream", "story", "reels"],
        "flexible_spec": [
            {
                "life_events": [
                    {"id": "6017476616183", "name": "Aniversario dentro de 30 días"},
                    {"id": "6203621218383", "name": "Amigos de personas que cumplen años dentro de una semana"},
                    {"id": "6013133420583", "name": "Recién casados (3 meses)"},
                    {"id": "6003050226972", "name": "Recién casados (6 meses)"},
                    {"id": "6012631862383", "name": "Recién comprometidos (3 meses)"},
                ],
                "interests": [
                    {"id": "6003358500600", "name": "aniversario de bodas (eventos y ocasiones especiales)"},
                    {"id": "6819390894555", "name": "Regalos y ropa personalizados (comercio minorista)"},
                ],
            },
            {
                "behaviors": [
                    {"id": "6022788483583", "name": "Viajeros internacionales frecuentes"},
                    {"id": "6004384041172", "name": "Acceso a Facebook (celular): dispositivos Apple (iOS)"},
                    {"id": "6002764392172", "name": "Usuarios de pagos de Facebook (90 días)"},
                    {"id": "6003966451572", "name": "Acceso a Facebook (SO): Mac OS X"},
                ]
            },
            {
                "behaviors": [
                    {"id": "6071631541183", "name": "Compradores que interactuaron"}
                ]
            },
        ],
        "targeting_automation": {"advantage_audience": 0},
    }

    print("2. Creando conjunto de anuncios (AR 25-45 ABC1 · IG & FB · Tope $6.200 ARS netos / 72hs)...")
    adset_payload = {
        "name": "[TuSong] AR 25-45 ABC1 Ocasiones - IG & FB Web",
        "campaign_id": campaign_id,
        "lifetime_budget": 620000,
        "end_time": end_iso,
        "billing_event": "IMPRESSIONS",
        "optimization_goal": "LANDING_PAGE_VIEWS",
        "destination_type": "WEBSITE",
        "bid_strategy": "LOWEST_COST_WITHOUT_CAP",
        "targeting": targeting,
        "status": "PAUSED",
    }

    try:
        adset = post_form(f"{AD_ACCOUNT_ID}/adsets", token, adset_payload)
    except RuntimeError as e:
        print("   LANDING_PAGE_VIEWS falló, probando LINK_CLICKS:", e)
        adset_payload["optimization_goal"] = "LINK_CLICKS"
        adset = post_form(f"{AD_ACCOUNT_ID}/adsets", token, adset_payload)

    adset_id = adset["id"]
    print("   Ad Set ID:", adset_id, "| Goal:", adset_payload["optimization_goal"])

    print("3. Creando creativo con el Reel editado + botón Ver más a Vercel...")
    creative = post_form(
        f"{AD_ACCOUNT_ID}/adcreatives",
        token,
        {
            "name": "[TuSong] Creativo Reel AR Web $14.750",
            "object_story_id": POST_ID,
            "call_to_action": {
                "type": "LEARN_MORE",
                "value": {"link": TARGET_URL},
            },
        },
    )
    creative_id = creative["id"]
    print("   Creative ID:", creative_id)

    print("4. Creando anuncio (PAUSED)...")
    ad = post_form(
        f"{AD_ACCOUNT_ID}/ads",
        token,
        {
            "name": "[TuSong] Anuncio Reel AR - Web ($14.750)",
            "adset_id": adset_id,
            "creative": {"creative_id": creative_id},
            "status": "PAUSED",
        },
    )
    ad_id = ad["id"]
    print("   Ad ID:", ad_id)

    print("5. Activando Anuncio, Conjunto y Campaña...")
    post_form(ad_id, token, {"status": "ACTIVE"})
    post_form(adset_id, token, {"status": "ACTIVE"})
    post_form(campaign_id, token, {"status": "ACTIVE"})

    print("\n=== CAMPAÑA CREADA Y ACTIVADA ===")
    print(f"Campaign ID: {campaign_id}")
    print(f"AdSet ID:    {adset_id}")
    print(f"Creative ID: {creative_id}")
    print(f"Ad ID:       {ad_id}")
    print(f"End Time:    {end_iso}")
    print(f"Target URL:  {TARGET_URL}")


if __name__ == "__main__":
    main()
