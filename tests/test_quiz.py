"""Quiz invariants (D48, D63-D86) and the cited-traveller scorecard (D87), run in node against the built site data."""

import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class QuizTests(unittest.TestCase):
    def run_node(self, *args):
        out = subprocess.run(["node", *args], cwd=ROOT, capture_output=True, text=True, check=False)
        self.assertEqual(out.returncode, 0, msg=out.stderr or out.stdout)

    def test_quiz_invariants(self):
        self.run_node("tests/quiz_checks.mjs")

    def test_travellers_get_a_recommended_line(self):
        self.run_node("tests/score_travellers.mjs", "--check")


if __name__ == "__main__":
    unittest.main()
