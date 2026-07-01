import os

# ---------------------------------------------------------------------------
# Windows-only workaround.
#
# genlayer-test's direct loader injects the transaction message by dup2'ing a
# temp file onto fd 0, then immediately calls os.unlink() on it. On Windows a
# file that is still open (fd 0 now references it) cannot be deleted, so the
# call raises PermissionError (WinError 32) and aborts every deploy.
#
# The temp file is disposable, so we tolerate exactly that failure and let the
# OS reclaim it on exit. No effect on Linux/CI, where unlink-while-open works.
# ---------------------------------------------------------------------------
if os.name == "nt":
    _orig_unlink = os.unlink

    def _tolerant_unlink(path, *args, **kwargs):
        try:
            return _orig_unlink(path, *args, **kwargs)
        except PermissionError:
            return None

    os.unlink = _tolerant_unlink
