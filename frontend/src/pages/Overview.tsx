import { useEffect, useState } from "react";
import { Box, Card, CardContent, Grid, Stack, Typography, Alert, Skeleton, Button } from "@mui/material";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutline";
import StopCircleOutlinedIcon from "@mui/icons-material/StopCircleOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import StopIcon from "@mui/icons-material/Stop";
import { api } from "../api/client";
import type { ContainerInfo, ImageInfo } from "../types";
import { tokens } from "../theme";
import StateChip from "../components/StateChip";
import { useRuntime } from "../context/RuntimeContext";

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  accent: string;
}) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: `${accent}1F`,
              color: accent,
            }}
          >
            {icon}
          </Box>
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
        </Stack>
        <Typography variant="h3" sx={{ fontSize: "2rem" }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

export default function Overview() {
  const [containers, setContainers] = useState<ContainerInfo[] | null>(null);
  const [images, setImages] = useState<ImageInfo[] | null>(null);
  const [error, setError] = useState("");
  const { status, busy, start, stop } = useRuntime();

  useEffect(() => {
    Promise.all([api.listContainers(true), api.listImages()])
      .then(([c, i]) => {
        setContainers(c);
        setImages(i);
      })
      .catch((e) => setError(e.message));
  }, [status]);

  const running = containers?.filter((c) => c.state.toLowerCase() === "running").length ?? 0;
  const stopped = (containers?.length ?? 0) - running;

  return (
    <Box>
      {status === "offline" && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" startIcon={<PlayArrowIcon fontSize="small" />} disabled={busy} onClick={start}>
              {busy ? "Starting\u2026" : "Start service"}
            </Button>
          }
        >
          The container runtime isn't running, so containers and images can't be managed right now.
        </Alert>
      )}

      {status === "online" && (
        <Alert
          severity="success"
          variant="outlined"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" startIcon={<StopIcon fontSize="small" />} disabled={busy} onClick={stop}>
              {busy ? "Stopping\u2026" : "Stop service"}
            </Button>
          }
        >
          The container runtime is up and reachable.
        </Alert>
      )}

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Couldn't reach the backend ({error}). Make sure the Go server is running.
        </Alert>
      )}

      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={<LayersOutlinedIcon fontSize="small" />}
            label="Total containers"
            value={containers ? containers.length : <Skeleton width={30} />}
            accent={tokens.color.signal}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={<PlayCircleOutlineIcon fontSize="small" />}
            label="Running"
            value={containers ? running : <Skeleton width={30} />}
            accent={tokens.color.running}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={<StopCircleOutlinedIcon fontSize="small" />}
            label="Stopped"
            value={containers ? stopped : <Skeleton width={30} />}
            accent={tokens.color.stopped}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={<Inventory2OutlinedIcon fontSize="small" />}
            label="Images installed"
            value={images ? images.length : <Skeleton width={30} />}
            accent={tokens.color.cargo}
          />
        </Grid>
      </Grid>

      <Typography variant="h6" sx={{ mb: 2 }}>
        Recent containers
      </Typography>
      <Card>
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          {containers === null ? (
            <Box sx={{ p: 3 }}>
              <Skeleton height={40} />
              <Skeleton height={40} />
              <Skeleton height={40} />
            </Box>
          ) : containers.length === 0 ? (
            <Box sx={{ p: 4, textAlign: "center" }}>
              <Typography color="text.secondary">
                No containers yet. Pull an image from Discover and run it to see it here.
              </Typography>
            </Box>
          ) : (
            containers.slice(0, 6).map((c, idx) => (
              <Stack
                key={c.id}
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                  px: 3,
                  py: 1.75,
                  borderBottom: idx === Math.min(containers.length, 6) - 1 ? "none" : `1px solid ${tokens.color.steel}`,
                }}
              >
                <Stack>
                  <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: "0.85rem" }}>
                    {c.id}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {c.image}
                  </Typography>
                </Stack>
                <StateChip state={c.state} />
              </Stack>
            ))
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
