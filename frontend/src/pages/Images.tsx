import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
  Skeleton,
  Chip,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import { api } from "../api/client";
import type { ImageInfo } from "../types";
import { tokens } from "../theme";

export default function Images() {
  const [images, setImages] = useState<ImageInfo[] | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [pullOpen, setPullOpen] = useState(false);

  const load = useCallback(() => {
    api
      .listImages()
      .then(setImages)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  async function remove(reference: string) {
    setBusyRef(reference);
    try {
      await api.removeImage(reference);
      setToast(`Removed ${reference}`);
      load();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Failed to remove image");
    } finally {
      setBusyRef(null);
    }
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography variant="body2" color="text.secondary">
          Every image pulled or built locally, ready to run.
        </Typography>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Refresh">
            <IconButton onClick={load} size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button variant="contained" startIcon={<DownloadOutlinedIcon />} onClick={() => setPullOpen(true)}>
            Install image
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Card>
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          {images === null ? (
            <Box sx={{ p: 3 }}>
              <Skeleton height={44} />
              <Skeleton height={44} />
            </Box>
          ) : images.length === 0 ? (
            <Box sx={{ p: 5, textAlign: "center" }}>
              <Typography color="text.secondary">
                No images installed yet. Try "Install image" or pull one from Discover.
              </Typography>
            </Box>
          ) : (
            images.map((img, idx) => (
              <Stack
                key={img.reference}
                direction={{ xs: "column", sm: "row" }}
                alignItems={{ sm: "center" }}
                justifyContent="space-between"
                spacing={1.5}
                sx={{
                  px: 3,
                  py: 2,
                  borderBottom: idx === images.length - 1 ? "none" : `1px solid ${tokens.color.steel}`,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: "0.88rem" }}>
                    {img.name}
                    <Box component="span" sx={{ color: tokens.color.cargo }}>
                      :{img.tag}
                    </Box>
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                    {img.os && <Chip size="small" label={`${img.os}/${img.arch}`} variant="outlined" />}
                    {img.size && <Chip size="small" label={img.size} variant="outlined" />}
                  </Stack>
                </Box>
                <Tooltip title="Remove">
                  <span>
                    <IconButton
                      size="small"
                      disabled={busyRef === img.reference}
                      onClick={() => remove(img.reference)}
                      sx={{ color: tokens.color.error }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            ))
          )}
        </CardContent>
      </Card>

      <PullImageDialog
        open={pullOpen}
        onClose={() => setPullOpen(false)}
        onPulled={() => {
          setPullOpen(false);
          setToast("Image installed");
          load();
        }}
        onError={(msg) => setToast(msg)}
      />

      <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast("")} message={toast} />
    </Box>
  );
}

export function PullImageDialog({
  open,
  onClose,
  onPulled,
  onError,
  initialReference,
}: {
  open: boolean;
  onClose: () => void;
  onPulled: () => void;
  onError: (msg: string) => void;
  initialReference?: string;
}) {
  const [reference, setReference] = useState(initialReference ?? "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setReference(initialReference ?? "");
  }, [open, initialReference]);

  async function submit() {
    if (!reference.trim()) return;
    setSubmitting(true);
    try {
      await api.pullImage(reference.trim());
      onPulled();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Failed to install image");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Install an image</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          sx={{ mt: 1 }}
          label="Image reference"
          placeholder="redis:7-alpine"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          helperText="Any OCI-compatible reference, e.g. docker.io/library/nginx:latest"
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={!reference.trim() || submitting} onClick={submit}>
          {submitting ? "Pulling\u2026" : "Install"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
