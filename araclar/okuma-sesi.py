"""Kullanım videosunun her sahnesi için Türkçe ses üretir."""

import json
import sys
import wave
from pathlib import Path

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

if len(sys.argv) != 2:
    sys.exit("python3 araclar/okuma-sesi.py MODEL_KLASORU")

klasor = Path(sys.argv[1])
model = PiperVoice.load(str(klasor / "tr_TR-fahrettin-medium.onnx"))
ayar = SynthesisConfig(
    length_scale=1.23, noise_scale=0.47, noise_w_scale=0.55, sentence_silence=0.25
)
sahneler = json.loads(Path(__file__).with_name("okuma-filmi.json").read_text(encoding="utf-8"))

for i, sahne in enumerate(sahneler):
    dosya = klasor / f"ses{i}.wav"
    with wave.open(str(dosya), "wb") as kayit:
        model.synthesize_wav(sahne["anlatim"], kayit, ayar)

    # Başlangıç ve bitişteki sessizliği kısaltırken ilk ve son heceyi koru.
    with wave.open(str(dosya)) as kayit:
        hiz = kayit.getframerate()
        ses = np.frombuffer(kayit.readframes(kayit.getnframes()), dtype="<i2")
        sinirlar = np.flatnonzero(np.abs(ses) > 240)
        if not sinirlar.size:
            sys.exit(f"{i + 1}. sahnede ses yok.")
        ses = ses[max(0, sinirlar[0] - 1100):sinirlar[-1] + 2400]
    with wave.open(str(dosya), "wb") as kayit:
        kayit.setnchannels(1)
        kayit.setsampwidth(2)
        kayit.setframerate(hiz)
        kayit.writeframes(ses.tobytes())
    print(f"{i + 1}. sahne, {len(ses) / hiz:.2f} sn", sahne["anlatim"])
