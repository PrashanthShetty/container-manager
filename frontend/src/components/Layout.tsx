import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  AppBar,
  Box,
  Chip,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Stack,
} from "@mui/material";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import TravelExploreOutlinedIcon from "@mui/icons-material/TravelExploreOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import { api } from "../api/client";
import { tokens } from "../theme";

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
  const [runtimeUp, setRuntimeUp] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    const check = () =>
      api
        .systemStatus()
        .then(() => !cancelled && setRuntimeUp(true))
        .catch(() => !cancelled && setRuntimeUp(false));
    check();
    const interval = setInterval(check, 15000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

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
            <Chip
              size="small"
              label={
                runtimeUp === null
                  ? "checking runtime\u2026"
                  : runtimeUp
                    ? "runtime online"
                    : "runtime offline"
              }
              sx={{
                fontFamily: '"JetBrains Mono", monospace',
                bgcolor:
                  runtimeUp === null
                    ? "rgba(139,147,161,0.15)"
                    : runtimeUp
                      ? "rgba(61,220,132,0.12)"
                      : "rgba(255,92,92,0.12)",
                color:
                  runtimeUp === null
                    ? tokens.color.fog
                    : runtimeUp
                      ? tokens.color.running
                      : tokens.color.error,
                border: `1px solid ${
                  runtimeUp === null ? tokens.color.steel : runtimeUp ? tokens.color.running : tokens.color.error
                }33`,
              }}
            />
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ flexGrow: 1, p: 3.5 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
