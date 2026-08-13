import { Box, Chip } from "@mui/material";
import { tokens } from "../theme";

export default function StateChip({ state }: { state: string }) {
  const running = state.toLowerCase() === "running";
  const color = running ? tokens.color.running : tokens.color.stopped;
  return (
    <Chip
      size="small"
      icon={
        <Box
          sx={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            bgcolor: color,
            ml: "8px !important",
            boxShadow: running ? `0 0 6px ${color}` : "none",
          }}
        />
      }
      label={state || "unknown"}
      sx={{
        bgcolor: "rgba(255,255,255,0.03)",
        border: `1px solid ${tokens.color.steel}`,
        color: tokens.color.mist,
        textTransform: "capitalize",
      }}
    />
  );
}
