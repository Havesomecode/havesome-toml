import os
import subprocess
import tempfile
import unittest
from pathlib import Path

WORKFLOW = Path(__file__).resolve().parents[1] / ".github/workflows/pr-title.yml"


def workflow_script():
    text = WORKFLOW.read_text()
    return "\n".join(line[10:] for line in text.split("        run: |\n", 1)[1].splitlines())


class PullRequestTitleTest(unittest.TestCase):
    def test_titles(self):
        valid = [
            "feat: add feature",
            "fix(editor): fix input",
            "fix!: break API",
            "refactor(parser)!: simplify",
            "docs: update guide",
            "style: format",
            "perf: improve speed",
            "test: cover case",
            "build: update build",
            "ci: update workflow",
            "chore: clean up",
            "revert: undo change",
        ]
        invalid = [
            "",
            "add feature",
            "feature: add feature",
            "Feat: add feature",
            "feat:",
            "feat: ",
            "feat:  ",
            "feat:  description",
            "feat(): empty scope",
            "feat(a b): bad scope",
            "feat(scope: missing",
            "feat: line\nbreak",
            "fix: line\rbreak",
            "feat; touch marker: bad",
            "$(touch marker): injected",
        ]
        with tempfile.TemporaryDirectory() as directory:
            marker = Path(directory) / "marker"
            valid.append(f"fix: $(touch {marker})")
            for title, expected in [(t, 0) for t in valid] + [(t, 1) for t in invalid]:
                with self.subTest(title=title):
                    result = subprocess.run(
                        ["bash", "-e", "-c", workflow_script()],
                        env={**os.environ, "PR_TITLE": title},
                        cwd=directory,
                        capture_output=True,
                        text=True,
                        check=False,
                    )
                    self.assertEqual(result.returncode, expected, result.stderr)
                    self.assertFalse(marker.exists(), "title executed as shell code")


if __name__ == "__main__":
    unittest.main()
