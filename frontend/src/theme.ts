import { createTheme } from "@mui/material/styles";

// Design tokens for the container dashboard. The palette borrows from the
// literal subject: dry-dock steel and shipping-container orange, set against
// a near-black hull. IDs, ports and image references use a monospace face,
// like a manifest or a serial plate; headings use a geometric display face.
export const tokens = {
  color: {
    hull: "#0F1319", // page background
    deck: "#171C24", // paper / surfaces
    deckRaised: "#1E2530", // elevated surfaces (cards, dialogs)
    steel: "#2A323F", // borders / dividers
    fog: "#8B93A1", // secondary text
    mist: "#C6CCD6", // primary text (slightly softened white)
    signal: "#4FA3F7", // primary accent - port-light blue
    cargo: "#FF8A3D", // secondary accent - container orange
    running: "#3DDC84",
    stopped: "#8B93A1",
    error: "#FF5C5C",
  },
};

const theme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: tokens.color.hull,
      paper: tokens.color.deck,
    },
    primary: { main: tokens.color.signal },
    secondary: { main: tokens.color.cargo },
    success: { main: tokens.color.running },
    error: { main: tokens.color.error },
    text: {
      primary: tokens.color.mist,
      secondary: tokens.color.fog,
    },
    divider: tokens.color.steel,
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter", "Helvetica Neue", Arial, sans-serif',
    h1: { fontFamily: '"Space Grotesk", "Inter", sans-serif', fontWeight: 600 },
    h2: { fontFamily: '"Space Grotesk", "Inter", sans-serif', fontWeight: 600 },
    h3: { fontFamily: '"Space Grotesk", "Inter", sans-serif', fontWeight: 600 },
    h4: { fontFamily: '"Space Grotesk", "Inter", sans-serif', fontWeight: 600 },
    h5: { fontFamily: '"Space Grotesk", "Inter", sans-serif', fontWeight: 600 },
    h6: { fontFamily: '"Space Grotesk", "Inter", sans-serif', fontWeight: 600, letterSpacing: 0.2 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.color.deck,
          backgroundImage: "none",
          borderBottom: `1px solid ${tokens.color.steel}`,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: tokens.color.deck,
          borderRight: `1px solid ${tokens.color.steel}`,
          backgroundImage:
            "repeating-linear-gradient(180deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 2px, transparent 2px, transparent 24px)",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.color.deck,
          border: `1px solid ${tokens.color.steel}`,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontFamily: '"JetBrains Mono", monospace', fontSize: "0.75rem" },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },
  },
});

export default theme;
