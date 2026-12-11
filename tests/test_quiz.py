"""Quiz invariants (D48, D63-D83), checked against the built site data by tests/quiz_checks.mjs."""

import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class QuizTests(unittest.TestCase):
    def test_quiz_invariants(self):
        out = subprocess.run(["node", "tests/quiz_checks.mjs"], cwd=ROOT, capture_output=True, text=True, check=False)
        self.assertEqual(out.returncode, 0, msg=out.stderr or out.stdout)


if __name__ == "__main__":
    unittest.main()
