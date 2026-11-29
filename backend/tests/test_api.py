from __future__ import annotations

import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient

from app import bare_acts, clients, main


class LexoraApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        tmp_path = Path(self._tmp.name)
        main.DATA_DIR = tmp_path
        main.AUDIO_DIR = tmp_path / "audio"
        main.MODEL_CACHE = tmp_path / "models"
        main.DB_FILE = tmp_path / "lexora.json"
        main.AUDIO_DIR.mkdir(parents=True, exist_ok=True)
        main.MODEL_CACHE.mkdir(parents=True, exist_ok=True)

        clients.DATA_DIR = tmp_path
        clients.CLIENTS_FILE = tmp_path / "clients.json"
        clients.MATTERS_FILE = tmp_path / "matters.json"

        self.client = TestClient(main.app)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def test_health_and_settings(self) -> None:
        h = self.client.get("/api/health")
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.json()["privacy"], "local-only")

        s = self.client.get("/api/settings")
        self.assertEqual(s.status_code, 200)
        self.assertIn("ollama_model", s.json())
        self.assertIn("whisper_model", s.json())

    def test_bare_acts_retrieval(self) -> None:
        matches = bare_acts.retrieve_relevant_acts("Landlord locked commercial shop premises without notice despite lease.")
        self.assertGreater(len(matches), 0)
        self.assertIn("Transfer of Property Act, 1882", matches[0]["provisions"])

    def test_clients_matters_and_consultation_lifecycle(self) -> None:
        c_res = self.client.post("/api/clients", json={"full_name": "Test Client", "phone": "9000000000"})
        self.assertEqual(c_res.status_code, 201)
        cid = c_res.json()["id"]

        m_res = self.client.post(f"/api/clients/{cid}/matters", json={"title": "Lease Dispute", "category": "Property"})
        self.assertEqual(m_res.status_code, 201)
        mid = m_res.json()["id"]

        toggle = self.client.patch(f"/api/matters/{mid}", json={"status": "Closed"})
        self.assertEqual(toggle.status_code, 200)
        self.assertEqual(toggle.json()["status"], "Closed")

        upload = self.client.post(
            "/api/consultations/upload",
            data={"client_name": "Test Client", "matter": "Lease Dispute", "client_id": cid, "matter_id": mid},
            files={"file": ("sample.wav", io.BytesIO(b"RIFFdemo"), "audio/wav")},
        )
        self.assertEqual(upload.status_code, 200)
        consult_id = upload.json()["id"]

        audio = self.client.get(f"/api/consultations/{consult_id}/audio")
        self.assertEqual(audio.status_code, 200)
        self.assertEqual(audio.content, b"RIFFdemo")

        patch = self.client.patch(
            f"/api/consultations/{consult_id}",
            json={
                "transcript": "Edited transcript",
                "legal_clues": [{"area_of_law": "Property", "relevant_provisions": "TPA", "clue": "Check notice"}],
                "status": "Approved",
            },
        )
        self.assertEqual(patch.status_code, 200)
        self.assertTrue(patch.json()["reviewed"])
        self.assertEqual(patch.json()["transcript"], "Edited transcript")
        self.assertEqual(len(patch.json()["legal_clues"]), 1)

        delete = self.client.delete(f"/api/consultations/{consult_id}")
        self.assertEqual(delete.status_code, 200)
        self.assertTrue(delete.json()["deleted"])


if __name__ == "__main__":
    unittest.main()
