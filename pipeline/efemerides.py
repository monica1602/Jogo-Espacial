"""Baixa efemérides reais do JPL Horizons e gera js/efemerides.js.

Para cada alvo (Marte e o asteroide 101955 Bennu) obtém, a cada 10 dias:
  r     distância ao Sol (UA)              -> potência solar disponível
  delta distância à Terra (UA)             -> desempenho do link de rádio
  sot   elongação Sol-Observador-Alvo (°)  -> conjunção solar (sem contato)

Uso: python3 pipeline/efemerides.py
"""
import json
import pathlib
import urllib.parse
import urllib.request

API = "https://ssd.jpl.nasa.gov/api/horizons.api"
ALVOS = {"marte": "499", "bennu": "101955;"}
INICIO, FIM, PASSO = "2029-01-01", "2036-01-01", "10 d"


def baixar(cmd):
    q = {
        "format": "text", "COMMAND": f"'{cmd}'", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'",
        "EPHEM_TYPE": "'OBSERVER'", "CENTER": "'500@399'", "START_TIME": f"'{INICIO}'",
        "STOP_TIME": f"'{FIM}'", "STEP_SIZE": f"'{PASSO}'", "QUANTITIES": "'19,20,23'",
    }
    url = API + "?" + urllib.parse.urlencode(q, quote_via=urllib.parse.quote)
    txt = urllib.request.urlopen(url, timeout=60).read().decode()
    linhas = txt.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()
    out = []
    for ln in linhas:
        p = ln.split()
        data = p[0]
        r, delta, sot = float(p[2]), float(p[4]), float(p[6])
        out.append([data, round(r, 5), round(delta, 5), round(sot, 2)])
    return out


def main():
    dados = {"fonte": "JPL Horizons API (ssd.jpl.nasa.gov/api/horizons.api), observador geocêntrico 500@399",
             "colunas": ["data", "r_sol_UA", "delta_terra_UA", "elongacao_graus"],
             "passo": PASSO, "alvos": {}}
    for nome, cmd in ALVOS.items():
        dados["alvos"][nome] = baixar(cmd)
        print(nome, len(dados["alvos"][nome]), "linhas")
    destino = pathlib.Path(__file__).resolve().parent.parent / "js" / "efemerides.js"
    destino.write_text("// Gerado por pipeline/efemerides.py — não editar à mão.\nexport const EFEMERIDES = "
                       + json.dumps(dados, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print("ok ->", destino)


if __name__ == "__main__":
    main()
