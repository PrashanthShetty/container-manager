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
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import StopIcon from "@mui/icons-material/Stop";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import AddIcon from "@mui/icons-material/Add";
import { api } from "../api/client";
import type { ContainerInfo } from "../types";
import { tokens } from "../theme";
import StateChip from "../components/StateChip";

export default function Containers() {
  const [containers, setContainers] = useState<ContainerInfo[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [logsFor, setLogsFor] = useState<ContainerInfo | null>(null);
  const [logText, setLogText] = useState("");
  const [runOpen, setRunOpen] = useState(false);

  const load = useCallback(() => {
    api
      .listContainers(true)
      .then(setContainers)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 8000);
    return () => clearInterval(interval);
  }, [load]);

  async function act(id: string, action: "start" | "stop" | "remove") {
    setBusyId(id);
    try {
      if (action === "start") await api.startContainer(id);
      if (action === "stop") await api.stopContainer(id);
      if (action === "remove") await api.removeContainer(id, true);
      setToast(`Container ${id} ${action === "remove" ? "removed" : action + "ed"}`);
      load();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusyId(null);
    }
  }

  async function openLogs(c: ContainerInfo) {
    setLogsFor(c);
    setLogText("Loading\u2026");
    try {
      const { logs } = await api.containerLogs(c.id);
      setLogText(logs || "No log output.");
    } catch (e) {
      setLogText(e instanceof Error ? e.message : "Failed to fetch logs.");
    }
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography variant="body2" color="text.secondary">
          Start, stop, and inspect every container currently known to the runtime.
        </Typography>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Refresh">
            <IconButton onClick={load} size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setRunOpen(true)}>
            Run container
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
          {containers === null ? (
            <Box sx={{ p: 3 }}>
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={44} />
            </Box>
          ) : containers.length === 0 ? (
            <Box sx={{ p: 5, textAlign: "center" }}>
              <Typography color="text.secondary">
                No containers found. Run one from an installed image to get started.
              </Typography>
            </Box>
          ) : (
            containers.map((c, idx) => (
              <Stack
                key={c.id}
                direction={{ xs: "column", sm: "row" }}
                alignItems={{ sm: "center" }}
                justifyContent="space-between"
                spacing={1.5}
                sx={{
                  px: 3,
                  py: 2,
                  borderLeft: `3px solid ${
                    c.state.toLowerCase() === "running" ? tokens.color.running : "transparent"
                  }`,
                  borderBottom: idx === containers.length - 1 ? "none" : `1px solid ${tokens.color.steel}`,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1.25} alignItems="center">
                    <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: "0.85rem" }}>
                      {c.id}
                    </Typography>
                    <StateChip state={c.state} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {c.image} &middot; {c.os}/{c.arch} {c.addr && `\u00b7 ${c.addr}`}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={0.5}>
                  {c.state.toLowerCase() === "running" ? (
                    <Tooltip title="Stop">
                      <span>
                        <IconButton
                          size="small"
                          disabled={busyId === c.id}
                          onClick={() => act(c.id, "stop")}
                        >
                          <StopIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  ) : (
                    <Tooltip title="Start">
                      <span>
                        <IconButton
                          size="small"
                          disabled={busyId === c.id}
                          onClick={() => act(c.id, "start")}
                          sx={{ color: tokens.color.running }}
                        >
                          <PlayArrowIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  )}
                  <Tooltip title="View logs">
                    <IconButton size="small" onClick={() => openLogs(c)}>
                      <ArticleOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Remove">
                    <span>
                      <IconButton
                        size="small"
                        disabled={busyId === c.id}
                        onClick={() => act(c.id, "remove")}
                        sx={{ color: tokens.color.error }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              </Stack>
            ))
          )}
        </CardContent>
      </Card>

      <RunContainerDialog
        open={runOpen}
        onClose={() => setRunOpen(false)}
        onRan={() => {
          setRunOpen(false);
          setToast("Container started");
          load();
        }}
        onError={(msg) => setToast(msg)}
      />

      <Dialog open={!!logsFor} onClose={() => setLogsFor(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: "1rem" }}>
          Logs &middot; {logsFor?.id}
        </DialogTitle>
        <DialogContent>
          <Box
            component="pre"
            sx={{
              bgcolor: tokens.color.hull,
              border: `1px solid ${tokens.color.steel}`,
              borderRadius: 1,
              p: 2,
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: "0.78rem",
              maxHeight: 420,
              overflow: "auto",
              whiteSpace: "pre-wrap",
              wordBreak: "break-all",
            }}
          >
            {logText}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLogsFor(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast("")} message={toast} />
    </Box>
  );
}

function RunContainerDialog({
  open,
  onClose,
  onRan,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  onRan: () => void;
  onError: (msg: string) => void;
}) {
  const [image, setImage] = useState("");
  const [name, setName] = useState("");
  const [ports, setPorts] = useState("");
  const [cpus, setCpus] = useState("");
  const [memory, setMemory] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!image.trim()) return;
    setSubmitting(true);
    try {
      await api.runContainer({
        image: image.trim(),
        name: name.trim() || undefined,
        ports: ports
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean),
        cpus: cpus.trim() || undefined,
        memory: memory.trim() || undefined,
      });
      setImage("");
      setName("");
      setPorts("");
      setCpus("");
      setMemory("");
      onRan();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Failed to run container");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Run a new container</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label="Image reference"
            placeholder="nginx:latest"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            autoFocus
            fullWidth
          />
          <TextField
            label="Container name (optional)"
            placeholder="my-web-server"
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth
          />
          <TextField
            label="Port mappings (optional)"
            placeholder="8080:80/tcp, 8443:443/tcp"
            value={ports}
            onChange={(e) => setPorts(e.target.value)}
            helperText="Comma-separated host:container[/proto] pairs"
            fullWidth
          />
          <Stack direction="row" spacing={2}>
            <TextField label="CPUs" placeholder="2" value={cpus} onChange={(e) => setCpus(e.target.value)} fullWidth />
            <TextField
              label="Memory"
              placeholder="2g"
              value={memory}
              onChange={(e) => setMemory(e.target.value)}
              fullWidth
            />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={!image.trim() || submitting} onClick={submit}>
          {submitting ? "Starting\u2026" : "Run"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
