import { type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  AppBar,
  Box,
  Button,
  Chip,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Snackbar,
  Toolbar,
  Typography,
  Stack,
} from "@mui/material";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import TravelExploreOutlinedIcon from "@mui/icons-material/TravelExploreOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import StopIcon from "@mui/icons-material/Stop";
import { tokens } from "../theme";
import { useRuntime } from "../context/RuntimeContext";

const DRAWER_WIDTH = 232;

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: <DashboardOutlinedIcon fontSize="small" /> },
  { to: "/containers", label: "Containers", icon: <LayersOutlinedIcon fontSize="small" /> },
  { to: "/images", label: "Images", icon: <Inventory2OutlinedIcon fontSize="small" /> },
  { to: "/discover", label: "Discover", icon: <TravelExploreOutlinedIcon fontSize="small" /> },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/containers": "Containers",
  "/images": "Images",
  "/discover": "Discover",
};

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { status, busy, error, start, stop, clearError } = useRuntime();

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: DRAWER_WIDTH, boxSizing: "border-box" },
        }}
      >
        <Toolbar sx={{ px: 3, py: 2.5 }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: "7px",
                background: `linear-gradient(135deg, ${tokens.color.signal}, ${tokens.color.cargo})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <LocalShippingOutlinedIcon sx={{ fontSize: 18, color: "#0F1319" }} />
            </Box>
            <Typography variant="h6" sx={{ letterSpacing: 0.5 }}>
              Dock
            </Typography>
          </Stack>
        </Toolbar>
        <List sx={{ px: 1.5, pt: 1 }}>
          {NAV_ITEMS.map((item) => (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              end={item.to === "/"}
              sx={{
                borderRadius: "8px",
                mb: 0.5,
                "&.active": {
                  bgcolor: "rgba(79, 163, 247, 0.12)",
                  color: tokens.color.signal,
                  "& .MuiListItemIcon-root": { color: tokens.color.signal },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 34 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: "0.9rem" }} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>

      <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
        <AppBar position="sticky" elevation={0}>
          <Toolbar sx={{ justifyContent: "space-between" }}>
            <Typography variant="h6" sx={{ fontSize: "1.05rem" }}>
              {PAGE_TITLES[location.pathname] ?? "Dock"}
            </Typography>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Chip
                size="small"
                label={
                  status === "checking"
                    ? "checking runtime\u2026"
                    : status === "online"
                      ? "runtime online"
                      : "runtime offline"
                }
                sx={{
                  fontFamily: '"JetBrains Mono", monospace',
                  bgcolor:
                    status === "checking"
                      ? "rgba(139,147,161,0.15)"
                      : status === "online"
                        ? "rgba(61,220,132,0.12)"
                        : "rgba(255,92,92,0.12)",
                  color:
                    status === "checking"
                      ? tokens.color.fog
                      : status === "online"
                        ? tokens.color.running
                        : tokens.color.error,
                  border: `1px solid ${
                    status === "checking" ? tokens.color.steel : status === "online" ? tokens.color.running : tokens.color.error
                  }33`,
                }}
              />
              {status === "offline" && (
                <Button
                  size="small"
                  variant="contained"
                  color="success"
                  startIcon={<PlayArrowIcon fontSize="small" />}
                  disabled={busy}
                  onClick={start}
                >
                  {busy ? "Starting\u2026" : "Start service"}
                </Button>
              )}
              {status === "online" && (
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  startIcon={<StopIcon fontSize="small" />}
                  disabled={busy}
                  onClick={stop}
                >
                  {busy ? "Stopping\u2026" : "Stop service"}
                </Button>
              )}
            </Stack>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ flexGrow: 1, p: 3.5 }}>
          {children}
        </Box>
      </Box>

      <Snackbar open={!!error} autoHideDuration={5000} onClose={clearError} message={error} />
    </Box>
  );
}
