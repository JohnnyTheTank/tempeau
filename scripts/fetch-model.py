# Sea temperature and wave forecasts from the Copernicus Marine global model (Mercator GLO12, 1/12° ≈ 9 km, free with an
# account). Three downloads for the whole of Europe, about 15 s each:
#   hourly surface temperature, today 00:00 UTC + 72 h      cmems_mod_glo_phy_anfc_0.083deg_PT1H-m
#   daily mean surface temperature, today + 9 days          cmems_mod_glo_phy-thetao_anfc_0.083deg_P1D-m
#   waves every 3 hours (height, direction, period), 7 days cmems_mod_glo_wav_anfc_0.083deg_PT3H-i
# Each spot takes the nearest model pixel that has a value (within about 30 km for temperature, 45 km for waves: the wave
# grid leaves more coastal pixels empty). Writes data/model.json (not committed: rebuilt on every run):
#   { start: "2026-12-01T00:00Z", day0: "2026-12-01", spots: { id: { h: [tenths °C hourly], d: [tenths °C daily],
#     w: [[height dm, direction °, period s] every 3 h] } } }
# Credentials: COPERNICUSMARINE_SERVICE_USERNAME / COPERNICUSMARINE_SERVICE_PASSWORD, or `copernicusmarine login`.
# Usage: python scripts/fetch-model.py
import json
import os
import sys
import math
from datetime import datetime, timedelta, timezone

import copernicusmarine as cm
import numpy as np

BOX = dict(minimum_longitude=-32, maximum_longitude=36, minimum_latitude=27, maximum_latitude=72)
HOURS = 72
DAYS = 10
WAVE_DAYS = 7
OUT = 'data/model.json'

today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
iso = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S')


def check_credentials():
    # In CI both variables are set from secrets; an empty one makes the toolbox prompt for it and then fail obscurely.
    u, p = os.environ.get('COPERNICUSMARINE_SERVICE_USERNAME'), os.environ.get('COPERNICUSMARINE_SERVICE_PASSWORD')
    if (u is not None or p is not None) and not (u and p):
        sys.exit(f"Copernicus credentials incomplete: username {'set' if u else 'EMPTY'}, password {'set' if p else 'EMPTY'}")


def load(dataset, variables, start, end, depth=False):
    extra = dict(minimum_depth=0.4, maximum_depth=0.6) if depth else {}
    ds = cm.open_dataset(dataset_id=dataset, variables=variables, start_datetime=iso(start), end_datetime=iso(end), **BOX, **extra)
    if depth:
        ds = ds.isel(depth=0)
    return ds.load()


def pixels(field, lat, lon, spots, reach):
    """Index of the nearest pixel with a value for each spot (None if none within `reach` pixels)."""
    ok = ~np.isnan(field)
    out = {}
    for s in spots:
        i0, j0 = int(np.abs(lat - s['lat']).argmin()), int(np.abs(lon - s['lon']).argmin())
        kx = math.cos(math.radians(s['lat']))
        best = None
        for i in range(max(i0 - reach, 0), min(i0 + reach + 1, len(lat))):
            for j in range(max(j0 - reach, 0), min(j0 + reach + 1, len(lon))):
                if ok[i, j]:
                    d = math.hypot(lat[i] - s['lat'], (lon[j] - s['lon']) * kx)
                    if best is None or d < best[0]:
                        best = (d, i, j)
        out[s['id']] = best[1:] if best else None
    return out


def tenths(a):
    return [None if math.isnan(v) else round(float(v) * 10) for v in a]


def main():
    check_credentials()
    spots = json.load(open('data/spots.json', encoding='utf8'))
    hourly = load('cmems_mod_glo_phy_anfc_0.083deg_PT1H-m', ['thetao'], today, today + timedelta(hours=HOURS - 1), depth=True)
    daily = load('cmems_mod_glo_phy-thetao_anfc_0.083deg_P1D-m', ['thetao'], today, today + timedelta(days=DAYS - 1), depth=True)
    waves = load('cmems_mod_glo_wav_anfc_0.083deg_PT3H-i', ['VHM0', 'VMDR', 'VTPK'], today, today + timedelta(days=WAVE_DAYS) - timedelta(hours=3))

    h, d = hourly.thetao.values, daily.thetao.values
    hv, dv, tv = waves.VHM0.values, waves.VMDR.values, waves.VTPK.values
    # Both physics datasets share the same grid; the wave grid is the same resolution but its own coordinates.
    sst_px = pixels(h[0], hourly.latitude.values, hourly.longitude.values, spots, 3)
    wav_px = pixels(hv[0], waves.latitude.values, waves.longitude.values, spots, 5)
    dlat, dlon = daily.latitude.values, daily.longitude.values
    assert np.allclose(dlat, hourly.latitude.values) and np.allclose(dlon, hourly.longitude.values), 'daily and hourly grids differ'

    out = {}
    for s in spots:
        e = {}
        p = sst_px[s['id']]
        if p:
            e['h'] = tenths(h[:, p[0], p[1]])
            e['d'] = tenths(d[:, p[0], p[1]])
        q = wav_px[s['id']]
        if q:
            a, b, c = hv[:, q[0], q[1]], dv[:, q[0], q[1]], tv[:, q[0], q[1]]
            if not (np.isnan(a).any() or np.isnan(b).any() or np.isnan(c).any()):
                e['w'] = [[round(float(x) * 10), round(float(y)), round(float(z))] for x, y, z in zip(a, b, c)]
        if e:
            out[s['id']] = e

    times = hourly.time.values
    start = str(times[0])[:16] + 'Z'
    with open(OUT, 'w', encoding='utf8') as f:
        json.dump({'start': start, 'day0': str(daily.time.values[0])[:10], 'wstart': str(waves.time.values[0])[:16] + 'Z',
                   'hours': len(times), 'spots': out}, f, separators=(',', ':'))
    n_sst = sum(1 for e in out.values() if 'h' in e)
    n_w = sum(1 for e in out.values() if 'w' in e)
    print(f'{n_sst}/{len(spots)} spots with temperature, {n_w} with waves, from {start} ({len(times)} h)')


if __name__ == '__main__':
    main()
